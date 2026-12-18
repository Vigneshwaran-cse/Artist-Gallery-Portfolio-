import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface CatalogueEntry {
  artwork_number: number;
  title: string;
  slug: string;
  description: string;
  category: string;
  artwork_format: string;
  medium: string | null;
  dimensions: string | null;
  availability: string;
  frame_style: string;
  artist_credit: string;
  alt_text: string;
  restoration_notes: string;
  original_filename: string;
  restored_filename: string;
  homepage_eligible: boolean;
  homepage_order: number | null;
  gallery_order: number;
  missing_information: string[];
}

export interface LocalImageFileInfo {
  filename: string;
  relativePath: string;
  sha256: string;
  bytes: number;
  width: number;
  height: number;
}

export type MatchConfidence =
  | 'high_exact_pair'
  | 'high_visual_restored_missing_original'
  | 'missing_all_images'
  | 'needs_manual_verification';

export interface ArtworkMatchRecord {
  artwork_number: number;
  title: string;
  slug: string;
  expected_original_filename: string;
  expected_restored_filename: string;
  matched_original_image: string | null;
  matched_original_sha256: string | null;
  matched_restored_image: string | null;
  matched_restored_sha256: string | null;
  matched_restored_width: number | null;
  matched_restored_height: number | null;
  match_confidence: MatchConfidence;
  requires_manual_verification: boolean;
  verification_notes: string;
  missing_files: string[];
}

export interface MatchingAuditReport {
  generated_at: string;
  catalogue_path: string;
  arts_directory: string;
  total_catalogue_entries: number;
  total_image_files_in_arts: number;
  matched_artwork_entries: number;
  missing_artwork_entries: number;
  duplicate_files_in_arts: Array<{ sha256: string; files: string[] }>;
  unmatched_images_in_arts: LocalImageFileInfo[];
  entries_requiring_manual_verification: number;
  discrepancy_explanation: string;
  matches: ArtworkMatchRecord[];
}

/**
 * Explicit visual + contact-sheet verified mapping of the 25 PNG files currently
 * present in `Arts/` to their corresponding catalogue `artwork_number`.
 * None of the raw `1000121*` camera originals exist inside `Arts/`; all 25 PNGs
 * are high-resolution cleaned/restored presentation images exported as `file_00000000*.png`.
 */
const VERIFIED_VISUAL_RESTORED_MAP: Record<
  number,
  { filename: string; sha256Prefix: string; note: string }
> = {
  1: {
    filename: 'file_00000000a2f481fabe47f1d5fdad9968.png',
    sha256Prefix: '798663d7fe9c',
    note: 'Visually verified rearing black horse in smoky clouds (contact sheet row 4 col 1). Original 1000121593.webp absent from Arts/.',
  },
  2: {
    filename: 'file_00000000391c81fab15b10e133b7e46b.png',
    sha256Prefix: '94886264eb47',
    note: 'Visually verified faceted graphite diamond study (with dated signature). Original 1000121595.webp absent from Arts/.',
  },
  3: {
    filename: 'file_000000006c5481fa85c600ef5768854b.png',
    sha256Prefix: '24d74df65a0b',
    note: 'Visually verified five red tulips with green leaves (contact sheet row 3 col 2). Original 1000121596.webp absent from Arts/.',
  },
  5: {
    filename: 'file_000000008fbc81fa8fc20130b470fabf.png',
    sha256Prefix: 'e3e81bb01f42',
    note: 'Visually verified smiling straw-hat character against blue sky (contact sheet row 2 col 3). Original 1000121599.webp absent from Arts/.',
  },
  6: {
    filename: 'file_00000000b93081fa9921266c85192989.png',
    sha256Prefix: 'edfe9658bcd0',
    note: 'Visually verified graphite puppy portrait (contact sheet row 4 col 2). Original 1000121600.webp absent from Arts/.',
  },
  7: {
    filename: 'file_00000000432881faa5ddf747b283818c.png',
    sha256Prefix: 'c7790bdffc1a',
    note: 'Visually verified front-facing female pencil portrait (contact sheet row 4 col 5). Original 1000121601.webp absent from Arts/.',
  },
  8: {
    filename: 'file_000000006f2881fa917d2ec3c56a60c1.png',
    sha256Prefix: '82f84f51128d',
    note: 'Visually verified starry night landscape (500x755, contact sheet row 7 col 4). Original 1000121602.webp absent from Arts/.',
  },
  9: {
    filename: 'file_00000000dfb882078a4929eb07ce11d5.png',
    sha256Prefix: 'c6396910f19a',
    note: 'Visually verified blue peacock ornate mandala (contact sheet row 3 col 6). Original 1000121603.jpg absent from Arts/.',
  },
  10: {
    filename: 'file_0000000099b481faa56a5600eaf6308a.png',
    sha256Prefix: '24def9917ff2',
    note: 'Visually verified half-sunflower geometric botanical study (contact sheet row 1 col 2). Original 1000121604.jpg absent from Arts/.',
  },
  11: {
    filename: 'file_000000008a288211bdee72ced336f872.png',
    sha256Prefix: 'ef84bada948f',
    note: 'Visually verified red botanical wreath circle (contact sheet row 3 col 1). Original 1000121605.jpg absent from Arts/.',
  },
  12: {
    filename: 'file_00000000c388821181c4e1b320881622.png',
    sha256Prefix: '10ac97c41c07',
    note: 'Visually verified ornate blue-ink street lantern (contact sheet row 2 col 6). Original 1000121606.jpg absent from Arts/.',
  },
  13: {
    filename: 'file_000000003b9c8211b715b497c6541ace.png',
    sha256Prefix: '3612ba624301',
    note: 'Visually verified red lotus blossoms over charcoal rectangle (contact sheet row 1 col 3). Original 1000121607.jpg absent from Arts/.',
  },
  14: {
    filename: 'file_000000000c108207afc804969b827b8b.png',
    sha256Prefix: 'bfcd6dea4d4c',
    note: 'Visually verified monochrome blue ballpoint eye (contact sheet row 2 col 4). Original 1000121608.jpg absent from Arts/.',
  },
  15: {
    filename: 'file_00000000ed248211924422800d1cec76.png',
    sha256Prefix: '9aed5df6b0a4',
    note: 'Visually verified single blue-violet lotus bloom (contact sheet row 2 col 2). Original 1000121609.jpg absent from Arts/.',
  },
  16: {
    filename: 'file_0000000063f08211a20d37a58edcb6c9.png',
    sha256Prefix: '6951c244cd2a',
    note: 'Visually verified blue ink lily with curled petals (contact sheet row 2 col 1). Original 1000121610.jpg absent from Arts/.',
  },
  17: {
    filename: 'file_000000005bb88211942a84746c7a914a.png',
    sha256Prefix: '028022208eea',
    note: 'Visually verified delicate graphite floral bouquet with swirls (contact sheet row 2 col 5). Original 1000121611.jpg absent from Arts/.',
  },
  18: {
    filename: 'file_000000004fa88211a55a91f2c0278fda.png',
    sha256Prefix: 'c4332de62727',
    note: 'Visually verified single graphite cupped tulip/lotus with sprigs (contact sheet row 1 col 4). Original 1000121612.jpg absent from Arts/.',
  },
  19: {
    filename: 'file_00000000cbb48211bec35473fd06ef51.png',
    sha256Prefix: '9fde62860eab',
    note: 'Visually verified Happy New Year 2026 watercolor & mandala artwork (contact sheet row 3 col 3). Original 1000121613.jpg absent from Arts/.',
  },
  20: {
    filename: 'file_0000000064bc82079dfda8214ba9359d.png',
    sha256Prefix: '41ee33ed547e',
    note: 'Visually verified two graphite roses on branching stem (contact sheet row 1 col 5). Original 1000121614.jpg absent from Arts/.',
  },
  23: {
    filename: 'file_0000000051408211b6913bf0c924a72b.png',
    sha256Prefix: '1c5097ecf856',
    note: 'Visually verified pink-violet lilies cluster (contact sheet row 3 col 5). Original 1000121618.jpg absent from Arts/.',
  },
  24: {
    filename: 'file_000000001ef08211ae74a7a69adddd33.png',
    sha256Prefix: 'da91f5a9e3a7',
    note: 'Visually verified blue mandala filling spiral notebook page (contact sheet row 3 col 4). Original 1000121619.jpg absent from Arts/.',
  },
  25: {
    filename: 'file_000000005aa08211ac6b2b12ffd51b98.png',
    sha256Prefix: 'ac4b77959fbb',
    note: 'Visually verified elephant head charcoal/graphite study with black side borders (contact sheet row 4 col 4). Original 1000121620.jpg absent from Arts/.',
  },
  26: {
    filename: 'file_0000000053f88211b2585555a0055fa0.png',
    sha256Prefix: 'b2025432081f',
    note: 'Visually verified graphite grapes bunch with dark frame & caption (contact sheet row 1 col 6). Original 1000121621.jpg absent from Arts/.',
  },
  27: {
    filename: 'file_00000000e6808211898848a4597cf76a.png',
    sha256Prefix: '1a4642062839',
    note: 'Visually verified sideways graphite sports car study (contact sheet row 4 col 3). Original 1000121622.jpg absent from Arts/.',
  },
  28: {
    filename: 'file_00000000f6e88211903a5bd089ac334c.png',
    sha256Prefix: '0ab63b1aa28f',
    note: 'Visually verified cubist Krishna portrait playing flute (contact sheet row 4 col 6). Original 1000121623.jpg absent from Arts/.',
  },
};

function readPngDimensions(buffer: Buffer): { width: number; height: number } {
  if (buffer.length >= 24 && buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  return { width: 0, height: 0 };
}

export function buildMatchingAuditReport(workspaceRoot: string = process.cwd()): MatchingAuditReport {
  const cataloguePath = path.join(
    workspaceRoot,
    'data',
    'atelier_noire_studio_artwork_catalogue.json',
  );
  const artsDir = path.join(workspaceRoot, 'Arts');

  const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf8')) as CatalogueEntry[];

  const supportedExts = new Set(['.png', '.jpg', '.jpeg', '.webp']);
  const localFiles: LocalImageFileInfo[] = fs
    .readdirSync(artsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .filter((entry) => supportedExts.has(path.extname(entry.name).toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => {
      const fullPath = path.join(artsDir, entry.name);
      const buffer = fs.readFileSync(fullPath);
      const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
      const dims = readPngDimensions(buffer);
      return {
        filename: entry.name,
        relativePath: `Arts/${entry.name}`,
        sha256,
        bytes: buffer.length,
        width: dims.width,
        height: dims.height,
      };
    });

  const fileByName = new Map<string, LocalImageFileInfo>(
    localFiles.map((f) => [f.filename, f]),
  );

  // Detect any SHA-256 duplicates in Arts/
  const byHash = new Map<string, string[]>();
  for (const f of localFiles) {
    const arr = byHash.get(f.sha256) ?? [];
    arr.push(f.filename);
    byHash.set(f.sha256, arr);
  }
  const duplicateFilesInArts = Array.from(byHash.entries())
    .filter(([, files]) => files.length > 1)
    .map(([sha256, files]) => ({ sha256, files }));

  const usedFilenames = new Set<string>();
  const matches: ArtworkMatchRecord[] = [];

  for (const entry of catalogue) {
    // Check if an exact original_filename exists in Arts/
    const cleanOrigName = entry.original_filename.split(' ')[0]!.trim();
    const directOrig = fileByName.get(cleanOrigName) ?? null;
    if (directOrig) usedFilenames.add(directOrig.filename);

    const visualMatchMeta = VERIFIED_VISUAL_RESTORED_MAP[entry.artwork_number];
    const matchedRestoredFile = visualMatchMeta
      ? fileByName.get(visualMatchMeta.filename) ?? null
      : null;

    if (matchedRestoredFile && visualMatchMeta) {
      if (!matchedRestoredFile.sha256.startsWith(visualMatchMeta.sha256Prefix)) {
        throw new Error(
          `Checksum mismatch for ${matchedRestoredFile.filename} (expected prefix ${visualMatchMeta.sha256Prefix}, got ${matchedRestoredFile.sha256.slice(0, 12)})`,
        );
      }
      usedFilenames.add(matchedRestoredFile.filename);
    }

    const missingFiles: string[] = [];
    if (!directOrig) missingFiles.push(entry.original_filename);
    if (!matchedRestoredFile) missingFiles.push(entry.restored_filename);

    const confidence: MatchConfidence =
      directOrig && matchedRestoredFile
        ? 'high_exact_pair'
        : matchedRestoredFile
          ? 'high_visual_restored_missing_original'
          : 'missing_all_images';

    const verificationNotes = matchedRestoredFile
      ? visualMatchMeta!.note
      : `No matching original or restored file found inside Arts/. Contact sheet shows this subject externally, but local files (${entry.original_filename} / ${entry.restored_filename}) are missing.`;

    matches.push({
      artwork_number: entry.artwork_number,
      title: entry.title,
      slug: entry.slug,
      expected_original_filename: entry.original_filename,
      expected_restored_filename: entry.restored_filename,
      matched_original_image: directOrig ? directOrig.relativePath : null,
      matched_original_sha256: directOrig ? directOrig.sha256 : null,
      matched_restored_image: matchedRestoredFile ? matchedRestoredFile.relativePath : null,
      matched_restored_sha256: matchedRestoredFile ? matchedRestoredFile.sha256 : null,
      matched_restored_width: matchedRestoredFile ? matchedRestoredFile.width : null,
      matched_restored_height: matchedRestoredFile ? matchedRestoredFile.height : null,
      match_confidence: confidence,
      requires_manual_verification: true,
      verification_notes: verificationNotes,
      missing_files: missingFiles,
    });
  }

  const unmatchedImages = localFiles.filter((f) => !usedFilenames.has(f.filename));
  const matchedEntriesCount = matches.filter((m) => m.matched_restored_image !== null || m.matched_original_image !== null).length;
  const missingEntriesCount = matches.length - matchedEntriesCount;

  return {
    generated_at: new Date().toISOString(),
    catalogue_path: 'data/atelier_noire_studio_artwork_catalogue.json',
    arts_directory: 'Arts',
    total_catalogue_entries: catalogue.length,
    total_image_files_in_arts: localFiles.length,
    matched_artwork_entries: matchedEntriesCount,
    missing_artwork_entries: missingEntriesCount,
    duplicate_files_in_arts: duplicateFilesInArts,
    unmatched_images_in_arts: unmatchedImages,
    entries_requiring_manual_verification: matches.filter((m) => m.requires_manual_verification).length,
    discrepancy_explanation:
      'Catalogue contains 28 subjects. Arts/ contains 25 UUID-named PNGs (file_00000000*.png) that visually match the cleaned/restored presentation versions of 25 catalogue subjects. Three catalogue subjects (#4 Indigo Mandala, #21 The Monday Rose, #22 Blue Blossoms, Repeated) have no image file in Arts/ (28 - 3 = 25). All 28 raw camera originals (1000121593.webp–1000121623.jpg) are also absent from Arts/.',
    matches,
  };
}

function writeReports(report: MatchingAuditReport, workspaceRoot: string) {
  const jsonOutPath = path.join(workspaceRoot, 'data', 'artwork_matching_report.json');
  const mdOutPath = path.join(workspaceRoot, 'data', 'ARTWORK_MATCHING_REPORT.md');

  fs.writeFileSync(jsonOutPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

  const lines: string[] = [
    '# Atelier Noire Studio — Artwork Image Matching & Audit Report',
    '',
    `Generated: ${report.generated_at}`,
    '',
    '## Summary',
    '',
    `- **Total Catalogue Entries**: ${report.total_catalogue_entries}`,
    `- **Total Artwork Image Files in \`Arts/\`**: ${report.total_image_files_in_arts}`,
    `- **Matched Catalogue Entries (Restored Presentation Found)**: ${report.matched_artwork_entries}`,
    `- **Missing Catalogue Entries (No Image in \`Arts/\`)**: ${report.missing_artwork_entries}`,
    `- **Duplicate Files in \`Arts/\`**: ${report.duplicate_files_in_arts.length}`,
    `- **Unmatched Images in \`Arts/\`**: ${report.unmatched_images_in_arts.length}`,
    `- **Entries Requiring Manual Verification**: ${report.entries_requiring_manual_verification}`,
    '',
    '## Discrepancy Investigation (28 Catalogue Entries vs 25 `Arts/` PNGs)',
    '',
    report.discrepancy_explanation,
    '',
    '## Per-Artwork Matching Table',
    '',
    '| # | Catalogue Title | Matched Original (`Arts/`) | Matched Restored (`Arts/`) | Confidence | Manual Review | Notes |',
    '|---|---|---|---|---|---|---|',
  ];

  for (const m of report.matches) {
    lines.push(
      `| ${m.artwork_number} | ${m.title} | ${m.matched_original_image ?? `MISSING (\`${m.expected_original_filename}\`)`} | ${m.matched_restored_image ? `\`${m.matched_restored_image}\` (${m.matched_restored_width}×${m.matched_restored_height})` : `MISSING (\`${m.expected_restored_filename}\`)`} | ${m.match_confidence} | ${m.requires_manual_verification ? 'Yes' : 'No'} | ${m.verification_notes} |`,
    );
  }

  fs.writeFileSync(mdOutPath, lines.join('\n') + '\n', 'utf8');
}

const isDirectRun =
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('audit-catalogue-matching.ts');

if (isDirectRun) {
  const report = buildMatchingAuditReport();
  writeReports(report, process.cwd());
  console.log(`Generated matching audit for ${report.total_catalogue_entries} catalogue entries.`);
  console.log(`Matched restored files : ${report.matched_artwork_entries}`);
  console.log(`Missing artwork entries: ${report.missing_artwork_entries} (#4, #21, #22)`);
  console.log(`Unmatched Arts/ files  : ${report.unmatched_images_in_arts.length}`);
  console.log(`Duplicate Arts/ files  : ${report.duplicate_files_in_arts.length}`);
}
