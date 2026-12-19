import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import {
  fetchActiveCategories,
  fetchHomepageArtworks,
  fetchPublishedArtworks,
  fetchStudioCopy,
} from '../packages/supabase-client/src/index.js';

function loadEnv(filePath: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '');
  }
  return out;
}

async function main() {
  const root = process.cwd();
  const env = loadEnv(path.join(root, 'apps', 'storefront', '.env.local'));
  const url = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
  }

  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [studioCopy, categories, homepageArtworks, publishedArtworks] = await Promise.all([
    fetchStudioCopy(client),
    fetchActiveCategories(client),
    fetchHomepageArtworks(client),
    fetchPublishedArtworks(client, { sort: 'curated' }),
  ]);

  const targetUrlHost = new URL(url).hostname;
  const targetFile = path.join(
    root,
    'apps',
    'storefront',
    'src',
    'lib',
    'generatedPublicCatalogSnapshot.ts',
  );

  const fileContents = `// Generated from public published catalog API by scripts/sync-public-snapshot.ts; do not edit by hand.
import type { ArtworkWithDetails, Category, StudioCopyContent } from '@atelier/shared-types';

export const SNAPSHOT_SUPABASE_HOST = ${JSON.stringify(targetUrlHost)};

export const PUBLIC_STUDIO_COPY_SNAPSHOT: StudioCopyContent = ${JSON.stringify(studioCopy, null, 2)};

export const PUBLIC_CATEGORIES_SNAPSHOT: Category[] = ${JSON.stringify(categories, null, 2)} as unknown as Category[];

export const PUBLIC_HOMEPAGE_ARTWORKS_SNAPSHOT: ArtworkWithDetails[] = ${JSON.stringify(homepageArtworks, null, 2)} as unknown as ArtworkWithDetails[];

export const PUBLIC_PUBLISHED_ARTWORKS_SNAPSHOT: ArtworkWithDetails[] = ${JSON.stringify(publishedArtworks, null, 2)} as unknown as ArtworkWithDetails[];
`;

  fs.writeFileSync(targetFile, fileContents, 'utf8');
  console.log(
    `Wrote public snapshot (${homepageArtworks.length} homepage, ${publishedArtworks.length} published, ${categories.length} categories) to ${path.relative(root, targetFile)}.`,
  );
}

void main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
