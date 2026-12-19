import {
  ACCEPTED_IMAGE_MIME_TYPES,
  MAX_ARTWORK_IMAGE_BYTES,
  MAX_COMMISSION_REF_BYTES,
} from '@atelier/shared-types';
import type { StudioSupabaseClient } from './client.js';

export const ARTWORKS_BUCKET = 'artworks';
export const COMMISSION_REFERENCES_BUCKET = 'commission-references';

/** Thumbnail object paths mirror the selected presentation image inside a thumbnails prefix. */
export function getArtworkThumbnailStoragePath(storagePath: string | null | undefined): string | null {
  if (
    !storagePath ||
    storagePath.startsWith('http://') ||
    storagePath.startsWith('https://') ||
    storagePath.startsWith('data:') ||
    storagePath.startsWith('/')
  ) {
    return null;
  }

  const cleanPath = storagePath.replace(/^\/+/, '');
  const slashIndex = cleanPath.lastIndexOf('/');
  const dotIndex = cleanPath.lastIndexOf('.');
  const withoutExtension = dotIndex > slashIndex ? cleanPath.slice(0, dotIndex) : cleanPath;
  return `thumbnails/${withoutExtension}.webp`;
}

export function resolveArtworkImageUrl(
  supabase: StudioSupabaseClient | null,
  storagePath: string | null | undefined,
): string {
  if (!storagePath) return '';
  if (
    storagePath.startsWith('http://') ||
    storagePath.startsWith('https://') ||
    storagePath.startsWith('data:') ||
    storagePath.startsWith('/')
  ) {
    return storagePath;
  }
  if (!supabase) return storagePath;
  const { data } = supabase.storage.from(ARTWORKS_BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export function resolveArtworkThumbnailUrl(
  supabase: StudioSupabaseClient | null,
  storagePath: string | null | undefined,
): string {
  const thumbnailPath = getArtworkThumbnailStoragePath(storagePath);
  return resolveArtworkImageUrl(supabase, thumbnailPath ?? storagePath);
}

export function validateImageFile(
  file: File,
  maxBytes: number = MAX_ARTWORK_IMAGE_BYTES,
): { valid: true } | { valid: false; reason: string } {
  if (!ACCEPTED_IMAGE_MIME_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_MIME_TYPES)[number])) {
    return {
      valid: false,
      reason: `Unsupported file type (${file.type || 'unknown'}). Please upload a PNG, JPEG, or WebP image.`,
    };
  }
  if (file.size <= 0) {
    return { valid: false, reason: 'The selected image file appears to be empty.' };
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      reason: `Image exceeds the ${maxMb} MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
    };
  }
  return { valid: true };
}

export function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function readImageDimensions(
  file: File,
): Promise<{ width: number; height: number } | null> {
  if (typeof Image === 'undefined' || typeof URL === 'undefined') return null;
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(objectUrl);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

export interface UploadArtworkResult {
  storagePath: string;
  thumbnailStoragePath: string | null;
  sha256: string;
  dimensions: { width: number; height: number } | null;
}

async function createWebpThumbnail(file: File, maxEdge = 700): Promise<Blob | null> {
  if (typeof createImageBitmap === 'undefined' || typeof document === 'undefined') return null;

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve) =>
      canvas.toBlob((blob) => resolve(blob?.type === 'image/webp' ? blob : null), 'image/webp', 0.84),
    );
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}

export async function uploadArtworkImage(
  supabase: StudioSupabaseClient,
  file: File,
  onProgress?: (percent: number) => void,
  folder: 'originals' | 'restored' | 'details' = 'originals',
): Promise<UploadArtworkResult> {
  const validation = validateImageFile(file, MAX_ARTWORK_IMAGE_BYTES);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  onProgress?.(15);
  const [sha256, dimensions] = await Promise.all([
    computeFileSha256(file),
    readImageDimensions(file),
  ]);

  onProgress?.(40);
  const cleanName = sanitizeFilename(file.name) || 'artwork.png';
  const storagePath = `${folder}/${sha256.slice(0, 12)}-${cleanName}`;

  const { error } = await supabase.storage.from(ARTWORKS_BUCKET).upload(storagePath, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    const isDuplicate =
      error.message.toLowerCase().includes('already exists') ||
      error.message.toLowerCase().includes('duplicate');
    if (!isDuplicate) {
      throw new Error(`Upload failed: ${error.message}`);
    }
  }

  let thumbnailStoragePath: string | null = null;
  if (folder !== 'details') {
    const thumbnail = await createWebpThumbnail(file);
    const candidateThumbnailPath = getArtworkThumbnailStoragePath(storagePath);
    if (thumbnail && candidateThumbnailPath) {
      const { error: thumbnailError } = await supabase.storage
        .from(ARTWORKS_BUCKET)
        .upload(candidateThumbnailPath, thumbnail, {
          cacheControl: '31536000',
          contentType: 'image/webp',
          upsert: true,
        });
      if (!thumbnailError) thumbnailStoragePath = candidateThumbnailPath;
    }
  }

  onProgress?.(100);
  return { storagePath, thumbnailStoragePath, sha256, dimensions };
}

export async function uploadCommissionReferenceFile(
  supabase: StudioSupabaseClient,
  userId: string,
  file: File,
): Promise<string> {
  const validation = validateImageFile(file, MAX_COMMISSION_REF_BYTES);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  const cleanName = sanitizeFilename(file.name) || 'reference.png';
  const uniquePrefix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Date.now().toString(36);
  const storagePath = `${userId}/${uniquePrefix}-${cleanName}`;

  const { error } = await supabase.storage
    .from(COMMISSION_REFERENCES_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(`Reference upload failed: ${error.message}`);
  }

  return storagePath;
}

export async function getPrivateReferenceSignedUrl(
  supabase: StudioSupabaseClient,
  storagePath: string,
  expiresInSeconds: number = 300,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(COMMISSION_REFERENCES_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Unable to generate secure image access link.');
  }
  return data.signedUrl;
}
