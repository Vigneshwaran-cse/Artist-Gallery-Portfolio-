import type { ArtworkWithDetails } from '@atelier/shared-types';

export function getMissingArtworkFields(art: ArtworkWithDetails): string[] {
  const missing: string[] = [];

  if (!art.title || art.title.toLowerCase().startsWith('draft —')) {
    missing.push('Confirmed artwork title');
  }
  if (!art.preview_image_path && !art.original_image_path) {
    missing.push('Artwork image');
  }
  if (art.artwork_type === 'needs_artist_confirmation') {
    missing.push('Physical or digital format');
  }
  if (art.availability === 'needs_confirmation') {
    missing.push('Availability status');
  }
  if (!art.medium || art.medium.trim().length < 2) {
    missing.push('Exact medium');
  }
  if (!art.dimensions || art.dimensions.trim().length < 2) {
    missing.push('Dimensions');
  }
  if (!art.price_on_request && (art.price === null || art.price === undefined)) {
    missing.push('Price or Price on Request');
  }
  if (!art.alt_text || art.alt_text.trim().length < 5) {
    missing.push('Accessibility alt text');
  }
  if (art.preview_image_path && art.restoration_approved === false) {
    missing.push('Artist approval of restored presentation image');
  }

  return missing;
}

export function getPublishBlockers(art: ArtworkWithDetails): string[] {
  const blockers: string[] = [];
  if (!art.title || art.title.toLowerCase().startsWith('draft —')) {
    blockers.push('title');
  }
  if (!art.preview_image_path && !art.original_image_path) {
    blockers.push('image');
  }
  if (art.artwork_type === 'needs_artist_confirmation') {
    blockers.push('format (physical/digital)');
  }
  if (art.availability === 'needs_confirmation') {
    blockers.push('availability');
  }
  if (!art.medium || art.medium.trim().length < 2) {
    blockers.push('medium');
  }
  if (!art.price_on_request && (art.price === null || art.price === undefined)) {
    blockers.push('price or Price on Request');
  }
  if (!art.alt_text || art.alt_text.trim().length < 5) {
    blockers.push('alt text');
  }
  return blockers;
}
