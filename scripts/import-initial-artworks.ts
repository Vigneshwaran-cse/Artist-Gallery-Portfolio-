import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { slugify, type ArtworkImportManifest } from '@atelier/shared-types';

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
        .select('id, title')
        .eq('source_hash', item.sourceHash)
        .maybeSingle();

      if (existing) {
        console.log(`SKIP  [${i + 1}/${manifest.items.length}] ${item.sourceFilename} -> already imported (${existing.title})`);
        skipped += 1;
        continue;
      }

      const storagePath = `originals/${item.sourceHash.slice(0, 12)}-${item.sourceFilename}`;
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
