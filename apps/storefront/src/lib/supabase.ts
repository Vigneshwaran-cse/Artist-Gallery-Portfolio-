import {
  createStudioSupabaseClient,
  isSupabaseConfigured,
  resolveArtworkImageUrl,
  resolveArtworkThumbnailUrl,
  type StudioSupabaseClient,
} from '@atelier/supabase-client';
import { GENERATED_ARTWORK_THUMBNAIL_MAP } from './generatedArtworkThumbnailMap';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isStorefrontConfigured = isSupabaseConfigured(supabaseUrl, supabaseAnonKey);

let clientInstance: StudioSupabaseClient | null = null;

if (isStorefrontConfigured) {
  clientInstance = createStudioSupabaseClient(supabaseUrl, supabaseAnonKey, {
    storageKey: 'atelier-noire-storefront-auth',
    // The storefront callback performs the PKCE exchange once, after routing loads.
    detectSessionInUrl: false,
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
  if (!studioSupabase) return getArtworkThumbnailSrc(storagePath); // preview mode: local thumbnails
  return resolveArtworkImageUrl(studioSupabase, storagePath);
}

const THUMBNAIL_BY_FILE_ID = new Map<string, string>();
for (const [key, localUrl] of Object.entries(GENERATED_ARTWORK_THUMBNAIL_MAP)) {
  const match = key.match(/(file_[a-f0-9]+(?:\.[a-z0-9]+)?)$/i);
  if (match?.[1]) {
    THUMBNAIL_BY_FILE_ID.set(match[1].toLowerCase(), localUrl);
  }
}

export function getArtworkThumbnailSrc(storagePath: string | null | undefined): string {
  if (!storagePath) return '';
  const directMatch = GENERATED_ARTWORK_THUMBNAIL_MAP[storagePath];
  if (directMatch) return directMatch;

  const fileMatch = storagePath.match(/(file_[a-f0-9]+(?:\.[a-z0-9]+)?)$/i);
  if (fileMatch?.[1]) {
    const stemMatch = THUMBNAIL_BY_FILE_ID.get(fileMatch[1].toLowerCase());
    if (stemMatch) return stemMatch;
  }

  return resolveArtworkThumbnailUrl(studioSupabase, storagePath);
}
