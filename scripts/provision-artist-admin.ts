import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import {
  ARTIST_ADMIN_EMAIL_ALLOWLIST,
  isAllowedArtistAdminEmail,
} from '../packages/shared-types/src/domain.js';

const WORKSPACE_ROOT = process.cwd();

interface AdminCredentialInput {
  email: string;
  password?: string;
  displayName?: string;
}

function loadDotEnvIfPresent(): void {
  const envPath = path.join(WORKSPACE_ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function parseCredentialInputs(): AdminCredentialInput[] {
  const rawJson = process.env.ADMIN_ACCOUNTS_JSON;
  if (rawJson) {
    const parsed = JSON.parse(rawJson) as AdminCredentialInput[];
    return parsed.map((entry) => ({
      email: entry.email.trim().toLowerCase(),
      password: entry.password,
      displayName: entry.displayName,
    }));
  }

  const cliEmails = process.argv.slice(2).filter((arg) => arg.includes('@'));
  if (cliEmails.length > 0) {
    return cliEmails.map((email) => ({ email: email.trim().toLowerCase() }));
  }

  return ARTIST_ADMIN_EMAIL_ALLOWLIST.map((email) => ({ email }));
}

async function listAllAuthUsers(
  supabase: ReturnType<typeof createClient>,
) {
  const users = [];
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`Unable to list Supabase auth users: ${error.message}`);
    }
    const batch = data?.users ?? [];
    users.push(...batch);
    if (batch.length < perPage) break;
    page += 1;
  }

  return users;
}

async function provisionArtistAdmins() {
  loadDotEnvIfPresent();
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
    process.exitCode = 1;
    return;
  }

  const inputs = parseCredentialInputs();
  for (const item of inputs) {
    if (!isAllowedArtistAdminEmail(item.email)) {
      console.error(
        `Refusing to provision ${item.email}: only allowlisted emails (${ARTIST_ADMIN_EMAIL_ALLOWLIST.join(', ')}) may hold artist_admin.`,
      );
      process.exitCode = 1;
      return;
    }
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const existingUsers = await listAllAuthUsers(supabase);
  const byEmail = new Map(
    existingUsers
      .filter((u) => Boolean(u.email))
      .map((u) => [u.email!.trim().toLowerCase(), u]),
  );

  for (const entry of inputs) {
    const normalizedEmail = entry.email.trim().toLowerCase();
    const existing = byEmail.get(normalizedEmail);
    const displayName =
      entry.displayName?.trim() ||
      (existing?.user_metadata?.display_name as string | undefined) ||
      'Atelier Noire Admin';

    let userId: string;

    if (existing) {
      if (entry.password) {
        const { data: updated, error: updateErr } = await supabase.auth.admin.updateUserById(
          existing.id,
          {
            password: entry.password,
            email_confirm: true,
            user_metadata: {
              ...(existing.user_metadata ?? {}),
              display_name: displayName,
            },
          },
        );
        if (updateErr || !updated.user) {
          throw new Error(`Failed updating auth user ${normalizedEmail}: ${updateErr?.message}`);
        }
      } else if (!existing.email_confirmed_at) {
        await supabase.auth.admin.updateUserById(existing.id, { email_confirm: true });
      }
      userId = existing.id;
      console.log(`Updated & confirmed auth account for ${normalizedEmail} (${userId}).`);
    } else {
      if (!entry.password) {
        throw new Error(
          `Auth account for ${normalizedEmail} does not exist yet and no password was provided in ADMIN_ACCOUNTS_JSON.`,
        );
      }
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: normalizedEmail,
        password: entry.password,
        email_confirm: true,
        user_metadata: { display_name: displayName },
      });
      if (createErr || !created.user) {
        throw new Error(`Failed creating auth user ${normalizedEmail}: ${createErr?.message}`);
      }
      userId = created.user.id;
      byEmail.set(normalizedEmail, created.user);
      console.log(`Created & confirmed auth account for ${normalizedEmail} (${userId}).`);
    }

    const { error: profileErr } = await supabase.from('profiles').upsert(
      {
        id: userId,
        email: normalizedEmail,
        display_name: displayName,
      },
      { onConflict: 'id' },
    );
    if (profileErr) {
      throw new Error(`Failed upserting profile for ${normalizedEmail}: ${profileErr.message}`);
    }

    const { error: roleErr } = await supabase
      .from('user_roles')
      .upsert({ user_id: userId, role: 'artist_admin' }, { onConflict: 'user_id' });
    if (roleErr) {
      throw new Error(`Failed assigning artist_admin to ${normalizedEmail}: ${roleErr.message}`);
    }
  }

  // Demote any existing artist_admin accounts NOT in the strict 2-email allowlist
  const { data: currentAdmins, error: listAdminErr } = await supabase
    .from('user_roles')
    .select('user_id, role')
    .eq('role', 'artist_admin');

  if (listAdminErr) {
    throw new Error(`Failed checking current admin roles: ${listAdminErr.message}`);
  }

  const byId = new Map(existingUsers.map((u) => [u.id, u]));
  for (const row of currentAdmins ?? []) {
    let authUser = byId.get(row.user_id);
    if (!authUser) {
      const { data } = await supabase.auth.admin.getUserById(row.user_id);
      authUser = data?.user ?? undefined;
    }
    const email = authUser?.email?.trim().toLowerCase() ?? null;
    if (!isAllowedArtistAdminEmail(email)) {
      const { error: demoteErr } = await supabase
        .from('user_roles')
        .update({ role: 'customer' })
        .eq('user_id', row.user_id);
      if (demoteErr) {
        throw new Error(`Failed demoting non-allowlisted admin ${email ?? row.user_id}: ${demoteErr.message}`);
      }
      console.log(`Demoted non-allowlisted admin ${email ?? row.user_id} back to customer.`);
    }
  }

  const { data: finalAdmins, error: verifyErr } = await supabase
    .from('user_roles')
    .select('user_id, role')
    .eq('role', 'artist_admin');

  if (verifyErr) {
    throw new Error(`Failed verifying final admin roles: ${verifyErr.message}`);
  }

  const summaryEmails: string[] = [];
  for (const row of finalAdmins ?? []) {
    const u = byId.get(row.user_id) ?? (await supabase.auth.admin.getUserById(row.user_id)).data.user;
    summaryEmails.push(u?.email ?? row.user_id);
  }

  console.log(`Verified artist_admin allowlist (${summaryEmails.length}): ${summaryEmails.join(', ')}`);
}

void provisionArtistAdmins().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
