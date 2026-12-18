import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const WORKSPACE_ROOT = process.cwd();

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

async function provisionArtistAdmin() {
  loadDotEnvIfPresent();
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const targetEmail = (process.argv[2] || process.env.ARTIST_ADMIN_EMAIL || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
    process.exitCode = 1;
    return;
  }

  if (!targetEmail) {
    console.error(
      'Usage: npx tsx scripts/provision-artist-admin.ts <artist-email@example.com>',
    );
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await supabase.rpc('promote_user_to_artist_admin', {
    target_email: targetEmail,
  });

  if (error) {
    console.error(`Failed to provision artist admin: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Granted artist_admin role to ${targetEmail}.`);
}

void provisionArtistAdmin();
