import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { slugify, type ArtworkImportManifest } from '@atelier/shared-types';
import { getArtworkThumbnailStoragePath } from '@atelier/supabase-client';

const WORKSPACE_ROOT = process.cwd();
const MANIFEST_PATH = path.join(WORKSPACE_ROOT, 'assets', 'initial-artworks', 'manifest.json');
const ARTWORKS_BUCKET = 'artworks';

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

function getContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  return 'image/png';
}

function getLocalThumbnailPath(sourceHash: string, sourceFilename: string): string {
  const stem = path.parse(sourceFilename).name;
  return path.join(
    WORKSPACE_ROOT,
    'apps',
    'storefront',
    'public',
    'images',
    'artwork-thumbnails',
    `${sourceHash.slice(0, 12)}-${stem}.webp`,
  );
}

async function uploadThumbnail(
  supabase: ReturnType<typeof createClient>,
  sourceStoragePath: string,
  localThumbnailPath: string,
): Promise<void> {
  if (!fs.existsSync(localThumbnailPath)) {
    throw new Error(
      `WebP thumbnail missing at ${path.relative(WORKSPACE_ROOT, localThumbnailPath)}. Run "py scripts/generate-artwork-thumbnails.py" first.`,
    );
  }
  const thumbnailStoragePath = getArtworkThumbnailStoragePath(sourceStoragePath);
  if (!thumbnailStoragePath) throw new Error('Could not derive a thumbnail storage path.');

  const { error } = await supabase.storage.from(ARTWORKS_BUCKET).upload(
    thumbnailStoragePath,
    fs.readFileSync(localThumbnailPath),
    { contentType: 'image/webp', cacheControl: '31536000', upsert: true },
  );
  if (error) throw new Error(`Thumbnail upload failed: ${error.message}`);
}

async function runImport() {
  loadDotEnvIfPresent();

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Configure them in .env or environment variables before importing.',
    );
    process.exitCode = 1;
    return;
  }

  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error(`Import manifest not found at ${MANIFEST_PATH}. Run "npm run manifest:sync" first.`);
    process.exitCode = 1;
    return;
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as ArtworkImportManifest;
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: categories } = await supabase.from('categories').select('id, slug');
  const categoryBySlug = new Map<string, string>(
    (categories ?? []).map((c: { id: string; slug: string }) => [c.slug, c.id]),
  );

  let imported = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < manifest.items.length; i += 1) {
    const item = manifest.items[i]!;
    const absoluteFilePath = path.join(WORKSPACE_ROOT, item.sourcePath);

    try {
      if (!fs.existsSync(absoluteFilePath)) {
        throw new Error(`Original file missing at ${item.sourcePath}`);
      }

      // Duplicate protection by SHA-256 source hash
      const { data: existing } = await supabase
        .from('artworks')
        .select('id, title, original_image_path')
        .eq('source_hash', item.sourceHash)
        .maybeSingle();

      const expectedStoragePath = `originals/${item.sourceHash.slice(0, 12)}-${item.sourceFilename}`;
      const thumbnailSourcePath = existing?.original_image_path || expectedStoragePath;
      await uploadThumbnail(
        supabase,
        thumbnailSourcePath,
        getLocalThumbnailPath(item.sourceHash, item.sourceFilename),
      );

      if (existing) {
        console.log(`THUMB [${i + 1}/${manifest.items.length}] ${item.sourceFilename} -> optimized preview refreshed (${existing.title})`);
        skipped += 1;
        continue;
      }

      const storagePath = expectedStoragePath;
      const fileBuffer = fs.readFileSync(absoluteFilePath);

      const { error: uploadError } = await supabase.storage
        .from(ARTWORKS_BUCKET)
        .upload(storagePath, fileBuffer, {
          contentType: getContentType(item.sourceFilename),
          cacheControl: '31536000',
          upsert: false,
        });

      if (
        uploadError &&
        !uploadError.message.toLowerCase().includes('already exists') &&
        !uploadError.message.toLowerCase().includes('duplicate')
      ) {
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      const hasCompleteMetadata =
        Boolean(item.title?.trim()) &&
        Boolean(item.medium?.trim()) &&
        Boolean(item.altText?.trim()) &&
        (item.priceOnRequest || item.price !== null);

      const indexLabel = String(i + 1).padStart(2, '0');
      const draftTitle =
        item.title?.trim() || `Draft — ${indexLabel} (${item.sourceHash.slice(0, 8)})`;
      const recordSlug =
        item.slug?.trim() ||
        slugify(`${draftTitle}-${item.sourceHash.slice(0, 6)}`) ||
        `draft-${indexLabel}-${item.sourceHash.slice(0, 8)}`;

      const categoryId = item.categorySlug ? categoryBySlug.get(item.categorySlug) ?? null : null;

      const { error: insertError } = await supabase.from('artworks').insert({
        title: draftTitle,
        slug: recordSlug,
        description: item.description,
        category_id: categoryId,
        artwork_type: item.artworkType,
        medium: item.medium,
        dimensions: item.dimensions,
        price: item.priceOnRequest ? null : item.price,
        price_on_request: item.priceOnRequest,
        availability: item.availability,
        original_image_path: storagePath,
        preview_image_path: storagePath,
        source_filename: item.sourceFilename,
        source_hash: item.sourceHash,
        image_width: item.width > 0 ? item.width : null,
        image_height: item.height > 0 ? item.height : null,
        frame_style: item.frameStyle,
        artist_credit: item.artistCredit,
        alt_text: item.altText,
        metadata_complete: hasCompleteMetadata,
        // Incomplete metadata MUST stay unpublished draft until artist completes it in Admin
        is_published: hasCompleteMetadata ? item.isPublished : false,
        show_on_homepage: hasCompleteMetadata && item.isPublished ? item.showOnHomepage : false,
        homepage_order: item.homepageOrder,
        gallery_order: item.galleryOrder,
      });

      if (insertError) {
        throw new Error(`Database insert failed: ${insertError.message}`);
      }

      console.log(
        `OK    [${i + 1}/${manifest.items.length}] ${item.sourceFilename} -> ${hasCompleteMetadata && item.isPublished ? 'Published' : 'Draft'} (${draftTitle})`,
      );
      imported += 1;
    } catch (err) {
      console.error(
        `FAIL  [${i + 1}/${manifest.items.length}] ${item.sourceFilename}: ${err instanceof Error ? err.message : String(err)}`,
      );
      failed += 1;
    }
  }

  console.log('\n--- Import Summary ---');
  console.log(`Total Manifest Items : ${manifest.items.length}`);
  console.log(`Imported             : ${imported}`);
  console.log(`Skipped (Duplicates) : ${skipped}`);
  console.log(`Failed               : ${failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

void runImport();
