import type { Profile, UserRoleType } from '@atelier/shared-types';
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

  const roleValue = (roleRes.data as { role?: UserRoleType } | null)?.role ?? 'customer';

  return {
    userId: user.id,
    email: user.email ?? '',
    profile: (profileRes.data as Profile | null) ?? null,
    role: roleValue,
  };
}

export async function verifyServerArtistAdmin(
  supabase: StudioSupabaseClient,
): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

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
