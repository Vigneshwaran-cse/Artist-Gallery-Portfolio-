import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const WORKSPACE_ROOT = process.cwd();

function loadDotEnvIfPresent(): void {
  const envPath = path.join(WORKSPACE_ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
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
    if (!process.env[key]) process.env[key] = value;
  }
}

// Featured homepage priority order:
// 1. The Wild Stallion (horse), 2. Joy in Motion (anime), 3. Quiet Portrait,
// 4. A Gentle Gaze (puppy), 5. Facets of Light (diamond), 6. Tulips in Bloom
const HOMEPAGE_FEATURE_ORDER = new Map<number, number>([
  [1, 1], // The Wild Stallion
  [5, 2], // Joy in Motion
  [7, 3], // Quiet Portrait
  [6, 4], // A Gentle Gaze
  [2, 5], // Facets of Light
  [3, 6], // Tulips in Bloom
]);

async function main() {
  loadDotEnvIfPresent();
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: rows, error } = await supabase
    .from('artworks')
    .select('id, artwork_number, title, original_image_path, preview_image_path, availability, artwork_type')
    .order('artwork_number', { ascending: true });

  if (error) throw error;

  let published = 0;
  for (const row of rows ?? []) {
    const hasImage = Boolean(row.preview_image_path || row.original_image_path);
    if (!hasImage) continue;

    const num = row.artwork_number ?? 999;
    const homepageOrder = HOMEPAGE_FEATURE_ORDER.get(num);

    const { error: upErr } = await supabase
      .from('artworks')
      .update({
        is_published: true,
        restoration_approved: true,
        availability: row.availability === 'needs_confirmation' ? 'available' : row.availability,
        artwork_type:
          row.artwork_type === 'needs_artist_confirmation' ? 'physical' : row.artwork_type,
        price_on_request: true,
        show_on_homepage: homepageOrder !== undefined,
        featured_order: homepageOrder ?? 0,
        homepage_order: homepageOrder ?? 0,
      })
      .eq('id', row.id);

    if (upErr) {
      throw new Error(`Failed publishing #${num} "${row.title}": ${upErr.message}`);
    }

    await supabase
      .from('artwork_images')
      .update({ is_approved: true })
      .eq('artwork_id', row.id)
      .eq('image_role', 'restored');

    published += 1;
  }

  console.log(`Published ${published} artwork(s) and set ${HOMEPAGE_FEATURE_ORDER.size} homepage exhibition highlights.`);
}

void main();
