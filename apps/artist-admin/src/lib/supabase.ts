import {
  createStudioSupabaseClient,
  isSupabaseConfigured,
  resolveArtworkImageUrl,
  type StudioSupabaseClient,
} from '@atelier/supabase-client';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isAdminConfigured = isSupabaseConfigured(supabaseUrl, supabaseAnonKey);

let clientInstance: StudioSupabaseClient | null = null;

if (isAdminConfigured) {
  clientInstance = createStudioSupabaseClient(supabaseUrl, supabaseAnonKey, {
    storageKey: 'atelier-noire-artist-admin-auth',
  });
}

export const adminSupabase = clientInstance;

export function requireAdminClient(): StudioSupabaseClient {
  if (!adminSupabase) {
    throw new Error(
      'Artist Studio connection settings are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    );
  }
  return adminSupabase;
}

export function getArtworkImageSrc(storagePath: string | null | undefined): string {
  return resolveArtworkImageUrl(adminSupabase, storagePath);
}

export const storefrontPublicUrl =
  (import.meta.env.VITE_STOREFRONT_URL as string | undefined) || 'http://localhost:5173';
