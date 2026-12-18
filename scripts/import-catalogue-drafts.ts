import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { slugify } from '@atelier/shared-types';
import {
  buildMatchingAuditReport,
  type CatalogueEntry,
  type MatchingAuditReport,
} from './audit-catalogue-matching.js';

const WORKSPACE_ROOT = process.cwd();
const CATALOGUE_PATH = path.join(
  WORKSPACE_ROOT,
  'data',
  'atelier_noire_studio_artwork_catalogue.json',
);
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

function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  return 'image/png';
}

function cleanCategoryName(raw: string): { name: string; slug: string } {
  const name = raw.trim();
  return {
    name,
    slug: slugify(name.replace(/\//g, ' ')),
  };
}

async function storageObjectExists(
  supabase: ReturnType<typeof createClient>,
  objectPath: string,
): Promise<boolean> {
  const dir = path.posix.dirname(objectPath);
  const file = path.posix.basename(objectPath);
  const { data, error } = await supabase.storage.from(ARTWORKS_BUCKET).list(dir, {
    search: file,
    limit: 20,
  });
  if (error || !data) return false;
  return data.some((item) => item.name === file);
}

async function runCatalogueImporter() {
  loadDotEnvIfPresent();
  const isExecute = process.argv.includes('--execute');
  const isDryRun = !isExecute;

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.');
    process.exitCode = 1;
    return;
  }

  const report: MatchingAuditReport = buildMatchingAuditReport(WORKSPACE_ROOT);
  const catalogue = JSON.parse(fs.readFileSync(CATALOGUE_PATH, 'utf8')) as CatalogueEntry[];
  const matchByNumber = new Map(report.matches.map((m) => [m.artwork_number, m]));

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Read existing categories & artworks (safe read-only even in dry-run)
  const [{ data: existingCategories }, { data: existingArtworks }] = await Promise.all([
    supabase.from('categories').select('id, name, slug'),
    supabase
      .from('artworks')
      .select('id, artwork_number, slug, source_hash, title'),
  ]);

  const categoryMap = new Map<string, string>(
    (existingCategories ?? []).map((c: { id: string; slug: string }) => [c.slug, c.id]),
  );
  const existingNumbers = new Set<number>(
    (existingArtworks ?? [])
      .map((a: { artwork_number: number | null }) => a.artwork_number)
      .filter((n): n is number => typeof n === 'number'),
  );
  const existingHashes = new Set<string>(
    (existingArtworks ?? [])
      .map((a: { source_hash: string | null }) => a.source_hash)
      .filter((h): h is string => typeof h === 'string'),
  );

  console.log(
    `\n=== Atelier Noire Studio — Catalogue Bulk Draft Importer (${isDryRun ? 'DRY RUN' : 'LIVE EXECUTION'}) ===`,
  );
  console.log(`Catalogue Entries : ${catalogue.length}`);
  console.log(`Arts/ Files Found : ${report.total_image_files_in_arts}`);
  console.log(`Matched Subjects  : ${report.matched_artwork_entries}`);
  console.log(`Missing Subjects  : ${report.missing_artwork_entries}`);
  console.log(`Unmatched Images  : ${report.unmatched_images_in_arts.length}`);
  console.log(`Duplicate Images  : ${report.duplicate_files_in_arts.length}\n`);

  let createdDrafts = 0;
  let skippedExisting = 0;
  let skippedMissingImages = 0;
  let storageUploaded = 0;
  let storageSkipped = 0;
  let failed = 0;

  for (const entry of catalogue) {
    const match = matchByNumber.get(entry.artwork_number);
    const numLabel = `#${String(entry.artwork_number).padStart(2, '0')}`;

    if (!match || (!match.matched_original_image && !match.matched_restored_image)) {
      console.log(
        `REVIEW ${numLabel} "${entry.title}" — SKIPPED (no matching image files in Arts/; missing: ${entry.original_filename}, ${entry.restored_filename})`,
      );
      skippedMissingImages += 1;
      continue;
    }

    if (
      existingNumbers.has(entry.artwork_number) ||
      (match.matched_restored_sha256 && existingHashes.has(match.matched_restored_sha256))
    ) {
      console.log(
        `SKIP   ${numLabel} "${entry.title}" — already cataloged in Supabase (no overwrite).`,
      );
      skippedExisting += 1;
      continue;
    }

    const catInfo = cleanCategoryName(entry.category);
    const restoredPathLocal = match.matched_restored_image
      ? path.join(WORKSPACE_ROOT, match.matched_restored_image)
      : null;
    const originalPathLocal = match.matched_original_image
      ? path.join(WORKSPACE_ROOT, match.matched_original_image)
      : null;

    const restoredStoragePath =
      match.matched_restored_image && match.matched_restored_sha256
        ? `restored/${String(entry.artwork_number).padStart(2, '0')}-${match.matched_restored_sha256.slice(0, 12)}-${path.basename(match.matched_restored_image)}`
        : null;

    const originalStoragePath =
      match.matched_original_image && match.matched_original_sha256
        ? `originals/${String(entry.artwork_number).padStart(2, '0')}-${match.matched_original_sha256.slice(0, 12)}-${path.basename(match.matched_original_image)}`
        : null;

    if (isDryRun) {
      console.log(
        `PLAN   ${numLabel} "${entry.title}" [${catInfo.name}] -> draft (is_published=false, show_on_homepage=false, availability=needs_confirmation, format=needs_artist_confirmation) | restored=${restoredStoragePath ?? 'none'} | original=${originalStoragePath ?? 'MISSING'}`,
      );
      createdDrafts += 1;
      continue;
    }

    try {
      // 1. Ensure category exists cleanly
      let categoryId = categoryMap.get(catInfo.slug) ?? null;
      if (!categoryId) {
        const { data: insertedCat, error: catErr } = await supabase
          .from('categories')
          .insert({
            name: catInfo.name,
            slug: catInfo.slug,
            display_order: categoryMap.size + 1,
            is_active: true,
          })
          .select('id')
          .single();

        if (catErr) throw new Error(`Category insert failed (${catInfo.name}): ${catErr.message}`);
        categoryId = (insertedCat as { id: string }).id;
        categoryMap.set(catInfo.slug, categoryId);
      }

      // 2. Upload restored presentation candidate separately without overwriting existing files
      if (restoredPathLocal && restoredStoragePath) {
        const exists = await storageObjectExists(supabase, restoredStoragePath);
        if (exists) {
          storageSkipped += 1;
        } else {
          const buffer = fs.readFileSync(restoredPathLocal);
          const { error: upErr } = await supabase.storage
            .from(ARTWORKS_BUCKET)
            .upload(restoredStoragePath, buffer, {
              contentType: getContentType(restoredPathLocal),
              cacheControl: '31536000',
              upsert: false,
            });
          if (upErr) throw new Error(`Restored upload failed: ${upErr.message}`);
          storageUploaded += 1;
        }
      }

      // 3. Upload original image separately if present (never mislabel restored as original)
      if (originalPathLocal && originalStoragePath) {
        const exists = await storageObjectExists(supabase, originalStoragePath);
        if (exists) {
          storageSkipped += 1;
        } else {
          const buffer = fs.readFileSync(originalPathLocal);
          const { error: upErr } = await supabase.storage
            .from(ARTWORKS_BUCKET)
            .upload(originalStoragePath, buffer, {
              contentType: getContentType(originalPathLocal),
              cacheControl: '31536000',
              upsert: false,
            });
          if (upErr) throw new Error(`Original upload failed: ${upErr.message}`);
          storageUploaded += 1;
        }
      }

      // 4. Insert draft artwork record enforcing strict Phase 4 defaults
      const matchStatus =
        originalStoragePath && restoredStoragePath
          ? 'matched_both'
          : restoredStoragePath
            ? 'restored_only_missing_original'
            : 'missing_images';

      const { data: insertedArtwork, error: artErr } = await supabase
        .from('artworks')
        .insert({
          artwork_number: entry.artwork_number,
          title: entry.title,
          slug: entry.slug,
          description: entry.description,
          category_id: categoryId,
          artwork_type: 'needs_artist_confirmation',
          medium: entry.medium ?? null,
          dimensions: entry.dimensions ?? null,
          price: null,
          price_on_request: false,
          availability: 'needs_confirmation',
          original_image_path: originalStoragePath,
          preview_image_path: restoredStoragePath,
          source_filename: match.matched_restored_image
            ? path.basename(match.matched_restored_image)
            : null,
          source_hash: match.matched_restored_sha256,
          image_width: match.matched_restored_width,
          image_height: match.matched_restored_height,
          frame_style: 'classic_espresso',
          frame_recommendation: entry.frame_style,
          artist_credit: entry.artist_credit,
          alt_text: entry.alt_text,
          restoration_notes: entry.restoration_notes,
          original_filename: entry.original_filename,
          restored_filename: entry.restored_filename,
          missing_information: entry.missing_information,
          restoration_approved: false,
          homepage_recommended: entry.homepage_eligible,
          homepage_recommended_order: entry.homepage_order,
          match_status: matchStatus,
          metadata_complete: false,
          is_published: false,
          show_on_homepage: false,
          homepage_order: 0,
          gallery_order: entry.gallery_order,
        })
        .select('id')
        .single();

      if (artErr) throw new Error(`Artwork insert failed: ${artErr.message}`);
      const artworkId = (insertedArtwork as { id: string }).id;

      // 5. Link image role records in artwork_images
      if (originalStoragePath) {
        const { error: imgOrigErr } = await supabase.from('artwork_images').insert({
          artwork_id: artworkId,
          storage_path: originalStoragePath,
          alt_text: `${entry.title} (Original source)`,
          display_order: 0,
          image_role: 'original',
          is_approved: true,
          source_filename: entry.original_filename,
          source_hash: match.matched_original_sha256,
        });
        if (imgOrigErr) throw new Error(`Original artwork_images insert failed: ${imgOrigErr.message}`);
      }

      if (restoredStoragePath) {
        const { error: imgRestErr } = await supabase.from('artwork_images').insert({
          artwork_id: artworkId,
          storage_path: restoredStoragePath,
          alt_text: entry.alt_text,
          display_order: 1,
          image_role: 'restored',
          is_approved: false,
          source_filename: match.matched_restored_image
            ? path.basename(match.matched_restored_image)
            : entry.restored_filename,
          source_hash: match.matched_restored_sha256,
        });
        if (imgRestErr) throw new Error(`Restored artwork_images insert failed: ${imgRestErr.message}`);
      }

      console.log(`OK     ${numLabel} "${entry.title}" -> imported as unpublished draft.`);
      createdDrafts += 1;
    } catch (err) {
      console.error(
        `FAIL   ${numLabel} "${entry.title}": ${err instanceof Error ? err.message : String(err)}`,
      );
      failed += 1;
    }
  }

  console.log('\n--- Import Summary ---');
  console.log(`Mode                      : ${isDryRun ? 'DRY RUN (No DB/Storage writes)' : 'EXECUTED'}`);
  console.log(`Catalogue Entries         : ${catalogue.length}`);
  console.log(`Drafts ${isDryRun ? 'Planned' : 'Created'}           : ${createdDrafts}`);
  console.log(`Skipped (Already Exists)  : ${skippedExisting}`);
  console.log(`Skipped (Missing Images)  : ${skippedMissingImages}`);
  console.log(`Storage Uploaded          : ${storageUploaded}`);
  console.log(`Storage Skipped (Exists)  : ${storageSkipped}`);
  console.log(`Failed                    : ${failed}`);

  if (failed > 0) process.exitCode = 1;
}

void runCatalogueImporter();
