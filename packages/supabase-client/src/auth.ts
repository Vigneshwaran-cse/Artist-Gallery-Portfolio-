import { isAllowedArtistAdminEmail, type Profile, type UserRoleType } from '@atelier/shared-types';
import type { StudioSupabaseClient } from './client.js';

export interface AuthUserContext {
  userId: string;
  email: string;
  profile: Profile | null;
  role: UserRoleType;
}

export async function signInWithEmailPassword(
  supabase: StudioSupabaseClient,
  email: string,
  password: string,
) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signUpCustomerAccount(
  supabase: StudioSupabaseClient,
  payload: {
    email: string;
    password: string;
    displayName: string;
    emailRedirectTo?: string;
  },
) {
  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      emailRedirectTo: payload.emailRedirectTo,
      data: {
        display_name: payload.displayName.trim(),
      },
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOutAccount(supabase: StudioSupabaseClient): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function requestPasswordResetEmail(
  supabase: StudioSupabaseClient,
  email: string,
  redirectTo: string,
): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) throw new Error(error.message);
}

export async function updateAccountPassword(
  supabase: StudioSupabaseClient,
  newPassword: string,
): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export async function signInWithGoogleOAuth(
  supabase: StudioSupabaseClient,
  redirectTo: string,
): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      scopes: 'openid email profile',
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  if (error) throw new Error(error.message);
}

function extractMetadataString(
  metadata: Record<string, unknown> | undefined | null,
  keys: string[],
): string | null {
  if (!metadata) return null;
  for (const key of keys) {
    const val = metadata[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return null;
}

export async function ensureUserProfileFromSession(
  supabase: StudioSupabaseClient,
  explicitUser?: {
    id: string;
    email?: string | null;
    user_metadata?: Record<string, unknown> | null;
  } | null,
): Promise<Profile | null> {
  let user = explicitUser ?? null;
  if (!user) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    user = session?.user ?? null;
  }
  if (!user) return null;

  const metadata = user.user_metadata ?? {};
  const candidateName = extractMetadataString(metadata, [
    'display_name',
    'full_name',
    'name',
  ]);
  const candidateAvatar = extractMetadataString(metadata, [
    'avatar_url',
    'picture',
  ]);

  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (selectError) return null;

  const existingProfile = (existing as Profile | null) ?? null;
  if (!existingProfile) {
    const { data: inserted } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: user.email ?? '',
          display_name: candidateName,
          avatar_url: candidateAvatar,
        },
        { onConflict: 'id' },
      )
      .select('*')
      .maybeSingle();
    return (inserted as Profile | null) ?? null;
  }

  const patch: {
    email?: string;
    display_name?: string;
    avatar_url?: string;
    updated_at?: string;
  } = {};

  if ((!existingProfile.display_name || !existingProfile.display_name.trim()) && candidateName) {
    patch.display_name = candidateName;
  }
  if ((!existingProfile.avatar_url || !existingProfile.avatar_url.trim()) && candidateAvatar) {
    patch.avatar_url = candidateAvatar;
  }
  if (!existingProfile.email && user.email) {
    patch.email = user.email;
  }

  if (Object.keys(patch).length > 0) {
    patch.updated_at = new Date().toISOString();
    const { data: updated } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', user.id)
      .select('*')
      .maybeSingle();
    return (updated as Profile | null) ?? existingProfile;
  }

  return existingProfile;
}

export async function fetchCurrentUserContext(
  supabase: StudioSupabaseClient,
): Promise<AuthUserContext | null> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    return null;
  }

  const user = session.user;

  const [profileRes, roleRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('user_roles').select('role').eq('user_id', user.id).maybeSingle(),
  ]);

  let profile = (profileRes.data as Profile | null) ?? null;
  const metaName = extractMetadataString(user.user_metadata, [
    'display_name',
    'full_name',
    'name',
  ]);
  const metaAvatar = extractMetadataString(user.user_metadata, [
    'avatar_url',
    'picture',
  ]);

  if (
    !profile ||
    (!profile.display_name && metaName) ||
    (!profile.avatar_url && metaAvatar)
  ) {
    const hydrated = await ensureUserProfileFromSession(supabase, user);
    if (hydrated) {
      profile = hydrated;
    }
  }

  const roleValue = (roleRes.data as { role?: UserRoleType } | null)?.role ?? 'customer';

  return {
    userId: user.id,
    email: user.email ?? '',
    profile,
    role: roleValue,
  };
}

export async function verifyServerArtistAdmin(
  supabase: StudioSupabaseClient,
): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAllowedArtistAdminEmail(user.email)) return false;

  const { data, error } = await supabase.rpc('is_artist_admin');
  if (error) return false;
  return data === true;
}

export async function updateMyProfile(
  supabase: StudioSupabaseClient,
  displayName: string,
): Promise<Profile> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Authentication required.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: displayName.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Profile;
}
