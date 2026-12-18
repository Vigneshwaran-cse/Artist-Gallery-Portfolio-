import type { StudioCopyContent } from '@atelier/shared-types';
import { STUDIO_COPY_DEFAULTS, type StudioSupabaseClient } from './client.js';

const STUDIO_COPY_KEY = 'studio_copy';

export async function fetchStudioCopy(
  supabase: StudioSupabaseClient,
): Promise<StudioCopyContent> {
  const { data, error } = await supabase
    .from('site_content')
    .select('value')
    .eq('key', STUDIO_COPY_KEY)
    .maybeSingle();

  if (error || !data?.value) {
    return STUDIO_COPY_DEFAULTS;
  }

  return {
    ...STUDIO_COPY_DEFAULTS,
    ...(data.value as Partial<StudioCopyContent>),
  };
}

export async function updateStudioCopyAdmin(
  supabase: StudioSupabaseClient,
  value: StudioCopyContent,
): Promise<StudioCopyContent> {
  const { data, error } = await supabase
    .from('site_content')
    .upsert(
      {
        key: STUDIO_COPY_KEY,
        value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' },
    )
    .select('value')
    .single();

  if (error) throw new Error(error.message);
  return {
    ...STUDIO_COPY_DEFAULTS,
    ...(data.value as Partial<StudioCopyContent>),
  };
}
