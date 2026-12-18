import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkImportManifest, ArtworkManifestItem } from '@atelier/shared-types';

const WORKSPACE_ROOT = process.cwd();
const SOURCE_DIR = path.join(WORKSPACE_ROOT, 'Arts');
const MANIFEST_PATH = path.join(WORKSPACE_ROOT, 'assets', 'initial-artworks', 'manifest.json');
const SUPPORTED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function readPngDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 24) return null;
  const pngSignature = '89504e470d0a1a0a';
  if (buffer.subarray(0, 8).toString('hex') !== pngSignature) return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function readJpegDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1]!;
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2) break;
    offset += 2 + segmentLength;
  }
  return null;
}

function readImageDimensions(buffer: Buffer, ext: string): { width: number; height: number } {
  if (ext === '.png') {
    return readPngDimensions(buffer) ?? { width: 0, height: 0 };
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return readJpegDimensions(buffer) ?? { width: 0, height: 0 };
  }
  return { width: 0, height: 0 };
}

export function generateManifest(): ArtworkImportManifest {
  if (!fs.existsSync(SOURCE_DIR)) {
    throw new Error(`Artwork source directory not found: ${SOURCE_DIR}`);
  }

  let existingByFilename = new Map<string, ArtworkManifestItem>();
  if (fs.existsSync(MANIFEST_PATH)) {
    const raw = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as ArtworkImportManifest;
    for (const item of raw.items ?? []) {
      existingByFilename.set(item.sourceFilename, item);
    }
  }

  const entries = fs
    .readdirSync(SOURCE_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .filter((entry) => SUPPORTED_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  const items: ArtworkManifestItem[] = entries.map((entry, idx) => {
    const fullPath = path.join(SOURCE_DIR, entry.name);
    const buffer = fs.readFileSync(fullPath);
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const ext = path.extname(entry.name).toLowerCase();
    const dims = readImageDimensions(buffer, ext);
    const prev = existingByFilename.get(entry.name);

    return {
      sourceFilename: entry.name,
      sourcePath: `Arts/${entry.name}`,
      sourceHash: sha256,
      width: dims.width,
      height: dims.height,
      // Do not invent titles, prices, descriptions, or categories if metadata is missing
      title: prev?.title ?? null,
      slug: prev?.slug ?? null,
      description: prev?.description ?? null,
      categorySlug: prev?.categorySlug ?? null,
      artworkType: prev?.artworkType ?? 'physical',
      medium: prev?.medium ?? null,
      dimensions: prev?.dimensions ?? null,
      price: prev?.price ?? null,
      priceOnRequest: prev?.priceOnRequest ?? false,
      availability: prev?.availability ?? 'available',
      frameStyle: prev?.frameStyle ?? 'classic_espresso',
      artistCredit: prev?.artistCredit ?? null,
      altText: prev?.altText ?? null,
      isPublished: prev?.isPublished ?? false,
      showOnHomepage: prev?.showOnHomepage ?? false,
      homepageOrder: prev?.homepageOrder ?? idx + 1,
      galleryOrder: prev?.galleryOrder ?? idx + 1,
    };
  });

  const manifest: ArtworkImportManifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    sourceDirectory: 'Arts',
    items,
  };

  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifest;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('sync-artwork-manifest.ts')) {
  const manifest = generateManifest();
  console.log(
    `Synchronized ${manifest.items.length} original artwork file(s) into ${path.relative(WORKSPACE_ROOT, MANIFEST_PATH)}.`,
  );
}
