import {
  createStudioSupabaseClient,
  isSupabaseConfigured,
  resolveArtworkImageUrl,
  type StudioSupabaseClient,
} from '@atelier/supabase-client';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isStorefrontConfigured = isSupabaseConfigured(supabaseUrl, supabaseAnonKey);

let clientInstance: StudioSupabaseClient | null = null;

if (isStorefrontConfigured) {
  clientInstance = createStudioSupabaseClient(supabaseUrl, supabaseAnonKey, {
    storageKey: 'atelier-noire-storefront-auth',
  });
}

export const studioSupabase = clientInstance;

export function requireStudioClient(): StudioSupabaseClient {
  if (!studioSupabase) {
    throw new Error(
      'Atelier Noire Studio is awaiting backend configuration. Please check environment settings.',
    );
  }
  return studioSupabase;
}

export function getArtworkImageSrc(storagePath: string | null | undefined): string {
  return resolveArtworkImageUrl(studioSupabase, storagePath);
}
