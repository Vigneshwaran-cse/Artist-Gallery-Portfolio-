import type {
  Artwork,
  ArtworkAvailability,
  ArtworkImage,
  ArtworkImageRole,
  ArtworkMatchStatus,
  ArtworkType,
  ArtworkWithDetails,
  FrameStyle,
} from '@atelier/shared-types';
import type { StudioSupabaseClient } from './client.js';

export type ArtworkSortOption = 'curated' | 'newest' | 'price_asc' | 'price_desc';

export interface PublishedArtworksFilter {
  categoryId?: string | null;
  categorySlug?: string | null;
  search?: string;
  artworkType?: ArtworkType | 'all';
  availability?: ArtworkAvailability | 'all';
  sort?: ArtworkSortOption;
}

const ARTWORK_PUBLIC_SELECT = `
  id,
  artwork_number,
  title,
  slug,
  description,
  category_id,
  artwork_type,
  medium,
  dimensions,
  price,
  price_on_request,
  availability,
  original_image_path,
  preview_image_path,
  image_width,
  image_height,
  frame_style,
  artist_credit,
  alt_text,
  restoration_approved,
  metadata_complete,
  is_published,
  show_on_homepage,
  featured_order,
  homepage_order,
  gallery_order,
  created_at,
  updated_at,
  category:categories (
    id,
    name,
    slug,
    description,
    display_order,
    is_active,
    created_at
  ),
  additional_images:artwork_images (
    id,
    artwork_id,
    storage_path,
    alt_text,
    display_order,
    image_role,
    is_approved,
    created_at
  )
`;

function normalizeArtworkRow(row: Record<string, unknown>): ArtworkWithDetails {
  const categoryRaw = Array.isArray(row.category) ? row.category[0] : row.category;
  const imagesRaw = Array.isArray(row.additional_images)
    ? ([...row.additional_images] as ArtworkImage[]).sort(
        (a, b) => a.display_order - b.display_order,
      )
    : [];

  return {
    ...(row as unknown as ArtworkWithDetails),
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    featured_order:
      row.featured_order !== undefined && row.featured_order !== null
        ? Number(row.featured_order)
        : Number(row.homepage_order ?? 0),
    missing_information: Array.isArray(row.missing_information)
      ? (row.missing_information as string[])
      : [],
    category: (categoryRaw as ArtworkWithDetails['category']) ?? null,
    additional_images: imagesRaw,
  };
}

function getEffectiveFeaturedRank(artwork: Pick<Artwork, 'featured_order' | 'homepage_order'>): number {
  const rank =
    artwork.featured_order && artwork.featured_order > 0
      ? artwork.featured_order
      : artwork.homepage_order;
  return rank > 0 ? rank : Number.MAX_SAFE_INTEGER;
}

export async function fetchHomepageArtworks(
  supabase: StudioSupabaseClient,
): Promise<ArtworkWithDetails[]> {
  const { data, error } = await supabase
    .from('artworks')
    .select(ARTWORK_PUBLIC_SELECT)
    .eq('is_published', true)
    .eq('show_on_homepage', true)
    .order('featured_order', { ascending: true })
    .order('homepage_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? [])
    .map((row) => normalizeArtworkRow(row as Record<string, unknown>))
    .sort((a, b) => getEffectiveFeaturedRank(a) - getEffectiveFeaturedRank(b));
}

export async function fetchPublishedArtworks(
  supabase: StudioSupabaseClient,
  filters: PublishedArtworksFilter = {},
): Promise<ArtworkWithDetails[]> {
  let query = supabase
    .from('artworks')
    .select(ARTWORK_PUBLIC_SELECT)
    .eq('is_published', true);

  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  }
  if (filters.artworkType && filters.artworkType !== 'all') {
    query = query.eq('artwork_type', filters.artworkType);
  }
  if (filters.availability && filters.availability !== 'all') {
    query = query.eq('availability', filters.availability);
  }
  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim().replace(/[%_]/g, '\\$&');
    query = query.ilike('title', `%${term}%`);
  }

  switch (filters.sort) {
    case 'newest':
      query = query.order('created_at', { ascending: false });
      break;
    case 'price_asc':
      query = query
        .order('price_on_request', { ascending: true })
        .order('price', { ascending: true, nullsFirst: false });
      break;
    case 'price_desc':
      query = query
        .order('price_on_request', { ascending: true })
        .order('price', { ascending: false, nullsFirst: false });
      break;
    case 'curated':
    default:
      query = query
        .order('show_on_homepage', { ascending: false })
        .order('featured_order', { ascending: true })
        .order('gallery_order', { ascending: true })
        .order('created_at', { ascending: false });
      break;
  }

  query = query.limit(1000);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let results = (data ?? []).map((row) => normalizeArtworkRow(row as Record<string, unknown>));
  if (filters.categorySlug) {
    results = results.filter((item) => item.category?.slug === filters.categorySlug);
  }
  if (!filters.sort || filters.sort === 'curated') {
    results.sort((a, b) => {
      if (a.show_on_homepage !== b.show_on_homepage) {
        return a.show_on_homepage ? -1 : 1;
      }
      if (a.show_on_homepage && b.show_on_homepage) {
        const rankDiff = getEffectiveFeaturedRank(a) - getEffectiveFeaturedRank(b);
        if (rankDiff !== 0) return rankDiff;
      }
      const galleryDiff = (a.gallery_order ?? 9999) - (b.gallery_order ?? 9999);
      if (galleryDiff !== 0) return galleryDiff;
      return b.created_at.localeCompare(a.created_at);
    });
  }
  return results;
}

export async function fetchArtworkBySlug(
  supabase: StudioSupabaseClient,
  slug: string,
): Promise<ArtworkWithDetails | null> {
  const { data, error } = await supabase
    .from('artworks')
    .select(ARTWORK_PUBLIC_SELECT)
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return normalizeArtworkRow(data as Record<string, unknown>);
}

export async function fetchRelatedArtworks(
  supabase: StudioSupabaseClient,
  artwork: Pick<Artwork, 'id' | 'category_id'>,
  limit: number = 4,
): Promise<ArtworkWithDetails[]> {
  let query = supabase
    .from('artworks')
    .select(ARTWORK_PUBLIC_SELECT)
    .eq('is_published', true)
    .neq('id', artwork.id)
    .order('gallery_order', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (artwork.category_id) {
    query = query.eq('category_id', artwork.category_id);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const sameCategory = (data ?? []).map((row) =>
    normalizeArtworkRow(row as Record<string, unknown>),
  );

  if (sameCategory.length >= limit || !artwork.category_id) {
    return sameCategory;
  }

  const excludeIds = [artwork.id, ...sameCategory.map((a) => a.id)];
  const { data: fallbackData, error: fallbackError } = await supabase
    .from('artworks')
    .select(ARTWORK_PUBLIC_SELECT)
    .eq('is_published', true)
    .not('id', 'in', `(${excludeIds.join(',')})`)
    .order('gallery_order', { ascending: true })
    .limit(limit - sameCategory.length);

  if (fallbackError) return sameCategory;
  return [
    ...sameCategory,
    ...(fallbackData ?? []).map((row) => normalizeArtworkRow(row as Record<string, unknown>)),
  ];
}

// =============================================================================
// ADMIN FUNCTIONS (Server-enforced via Supabase RLS & SECURITY DEFINER RPCs)
// =============================================================================

export interface UpsertArtworkPayload {
  artwork_number?: number | null;
  title: string;
  slug: string;
  description?: string | null;
  category_id?: string | null;
  artwork_type: ArtworkType;
  medium?: string | null;
  dimensions?: string | null;
  price?: number | null;
  price_on_request: boolean;
  availability: ArtworkAvailability;
  original_image_path?: string | null;
  preview_image_path?: string | null;
  source_filename?: string | null;
  source_hash?: string | null;
  image_width?: number | null;
  image_height?: number | null;
  frame_style: FrameStyle;
  frame_recommendation?: string | null;
  artist_credit?: string | null;
  alt_text?: string | null;
  restoration_notes?: string | null;
  restoration_approved?: boolean;
  missing_information?: string[];
  match_status?: ArtworkMatchStatus;
  metadata_complete?: boolean;
  is_published: boolean;
  show_on_homepage: boolean;
  featured_order?: number;
  homepage_order: number;
  gallery_order: number;
}

export async function fetchAllArtworksAdmin(
  supabase: StudioSupabaseClient,
): Promise<ArtworkWithDetails[]> {
  const { data, error } = await supabase.rpc('admin_list_artworks');
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map(normalizeArtworkRow);
}

export async function fetchArtworkByIdAdmin(
  supabase: StudioSupabaseClient,
  id: string,
): Promise<ArtworkWithDetails | null> {
  const { data, error } = await supabase.rpc('admin_get_artwork', { p_id: id });
  if (error) throw new Error(error.message);
  if (!data) return null;
  return normalizeArtworkRow(data as Record<string, unknown>);
}

export async function checkDuplicateSourceHash(
  supabase: StudioSupabaseClient,
  sourceHash: string,
): Promise<Pick<Artwork, 'id' | 'title' | 'slug'> | null> {
  const { data, error } = await supabase.rpc('admin_check_duplicate_hash', {
    p_hash: sourceHash,
  });

  if (error || !data) return null;
  return data as Pick<Artwork, 'id' | 'title' | 'slug'>;
}

export async function createArtworkAdmin(
  supabase: StudioSupabaseClient,
  payload: UpsertArtworkPayload,
): Promise<ArtworkWithDetails> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const resolvedFeaturedOrder = payload.featured_order ?? payload.homepage_order ?? 0;

  const { data, error } = await supabase
    .from('artworks')
    .insert({
      ...payload,
      featured_order: resolvedFeaturedOrder,
      homepage_order: payload.homepage_order ?? resolvedFeaturedOrder,
      description: payload.description || null,
      category_id: payload.category_id || null,
      medium: payload.medium || null,
      dimensions: payload.dimensions || null,
      price: payload.price_on_request ? null : (payload.price ?? null),
      original_image_path: payload.original_image_path || null,
      preview_image_path: payload.preview_image_path || null,
      artist_credit: payload.artist_credit || null,
      alt_text: payload.alt_text || null,
      restoration_notes: payload.restoration_notes || null,
      created_by: user?.id ?? null,
    })
    .select(ARTWORK_PUBLIC_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return normalizeArtworkRow(data as Record<string, unknown>);
}

export async function updateArtworkAdmin(
  supabase: StudioSupabaseClient,
  id: string,
  payload: Partial<UpsertArtworkPayload>,
): Promise<ArtworkWithDetails> {
  const normalizedPayload: Record<string, unknown> = { ...payload };
  if ('price_on_request' in payload && payload.price_on_request) {
    normalizedPayload.price = null;
  }
  if ('category_id' in payload) {
    normalizedPayload.category_id = payload.category_id || null;
  }
  if ('featured_order' in payload && !('homepage_order' in payload)) {
    normalizedPayload.homepage_order = payload.featured_order;
  } else if ('homepage_order' in payload && !('featured_order' in payload)) {
    normalizedPayload.featured_order = payload.homepage_order;
  }

  const { data, error } = await supabase
    .from('artworks')
    .update(normalizedPayload)
    .eq('id', id)
    .select(ARTWORK_PUBLIC_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return normalizeArtworkRow(data as Record<string, unknown>);
}

export interface BulkArtworkUpdates {
  category_id?: string | null;
  artwork_type?: ArtworkType;
  medium?: string | null;
  availability?: ArtworkAvailability;
  frame_style?: FrameStyle;
  price_on_request?: boolean;
  restoration_approved?: boolean;
  metadata_complete?: boolean;
  is_published?: boolean;
  show_on_homepage?: boolean;
  featured_order?: number;
}

export async function bulkUpdateArtworksAdmin(
  supabase: StudioSupabaseClient,
  ids: string[],
  updates: BulkArtworkUpdates,
): Promise<number> {
  const { data, error } = await supabase.rpc('admin_bulk_update_artworks', {
    p_ids: ids,
    p_updates: updates,
  });

  if (error) throw new Error(error.message);
  return Number(data ?? 0);
}

export async function deleteArtworkAdmin(
  supabase: StudioSupabaseClient,
  id: string,
): Promise<void> {
  const { error } = await supabase.from('artworks').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function addArtworkGalleryImageAdmin(
  supabase: StudioSupabaseClient,
  artworkId: string,
  storagePath: string,
  altText: string | null,
  displayOrder: number,
  options?: {
    imageRole?: ArtworkImageRole;
    isApproved?: boolean;
    sourceFilename?: string | null;
    sourceHash?: string | null;
  },
): Promise<ArtworkImage> {
  const { data, error } = await supabase
    .from('artwork_images')
    .insert({
      artwork_id: artworkId,
      storage_path: storagePath,
      alt_text: altText,
      display_order: displayOrder,
      image_role: options?.imageRole ?? 'detail',
      is_approved: options?.isApproved ?? false,
      source_filename: options?.sourceFilename ?? null,
      source_hash: options?.sourceHash ?? null,
    })
    .select(
      'id, artwork_id, storage_path, alt_text, display_order, image_role, is_approved, created_at',
    )
    .single();

  if (error) throw new Error(error.message);
  return data as ArtworkImage;
}

export async function deleteArtworkGalleryImageAdmin(
  supabase: StudioSupabaseClient,
  imageId: string,
): Promise<void> {
  const { error } = await supabase.from('artwork_images').delete().eq('id', imageId);
  if (error) throw new Error(error.message);
}
