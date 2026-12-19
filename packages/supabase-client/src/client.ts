import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { StudioCopyContent } from '@atelier/shared-types';

export type StudioSupabaseClient = SupabaseClient;

export class StudioConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StudioConfigurationError';
  }
}

export const STUDIO_COPY_DEFAULTS: StudioCopyContent = {
  hero_eyebrow: 'Atelier Noire',
  hero_headline: "Art is more than what you see.\nIt's what you feel.",
  hero_subheadline:
    'Every piece has a story, every stroke holds an emotion. Discover a collection of handmade drawings, portraits and illustrations, created with passion and imagination.',
  about_heading: 'A creative mind behind every creation.',
  about_body:
    'From bringing imaginary characters to life to capturing the beauty of real moments, every artwork is a little piece of imagination turned into reality.\n\nWelcome to my creative world.',
  commission_heading: 'Have something special in mind?',
  commission_body:
    "A portrait of someone you love, a favourite character or an idea you've always wanted to see come to life. Let's turn your imagination into something beautiful.",
  commission_lead_time:
    'Every custom piece is drawn by hand and shaped around your idea.',
  contact_heading: 'Found something you love?',
  contact_subheading: 'Every artwork has a story. Maybe one of them is meant to be yours.',
  currency: 'INR',
};

export function isSupabaseConfigured(url?: string, anonKey?: string): boolean {
  if (!url || !anonKey) return false;
  if (url.includes('YOUR_PROJECT_REF') || anonKey.includes('YOUR_SUPABASE_ANON_KEY')) {
    return false;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createStudioSupabaseClient(
  url?: string,
  anonKey?: string,
  options?: { storageKey?: string; detectSessionInUrl?: boolean },
): StudioSupabaseClient {
  if (!isSupabaseConfigured(url, anonKey) || !url || !anonKey) {
    throw new StudioConfigurationError(
      'Studio connection settings are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    );
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: options?.detectSessionInUrl ?? true,
      flowType: 'pkce',
      storageKey: options?.storageKey,
    },
  });
}
