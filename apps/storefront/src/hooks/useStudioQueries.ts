import { useQuery, type QueryClient } from '@tanstack/react-query';
import type { Artwork } from '@atelier/shared-types';
import {
  STUDIO_COPY_DEFAULTS,
  fetchActiveCategories,
  fetchArtworkBySlug,
  fetchHomepageArtworks,
  fetchMyCommissionRequests,
  fetchMyOrderRequests,
  fetchPublishedArtworks,
  fetchRelatedArtworks,
  fetchStudioCopy,
  type PublishedArtworksFilter,
} from '@atelier/supabase-client';
import { studioSupabase } from '../lib/supabase';
import {
  PUBLIC_CATEGORIES_SNAPSHOT,
  PUBLIC_HOMEPAGE_ARTWORKS_SNAPSHOT,
  PUBLIC_PUBLISHED_ARTWORKS_SNAPSHOT,
  PUBLIC_STUDIO_COPY_SNAPSHOT,
  SNAPSHOT_SUPABASE_HOST,
} from '../lib/generatedPublicCatalogSnapshot';
import { useStudioAuth } from '../context/StudioAuthContext';

function isLiveSnapshotSupabaseTarget(): boolean {
  try {
    const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    if (!rawUrl) return false;
    return new URL(rawUrl).hostname === SNAPSHOT_SUPABASE_HOST;
  } catch {
    return false;
  }
}

function readPublicLocalCache<T>(cacheKey: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`atelier-public-v1:${cacheKey}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writePublicLocalCache(cacheKey: string, value: unknown): void {
  if (typeof window === 'undefined' || !isLiveSnapshotSupabaseTarget()) return;
  try {
    window.localStorage.setItem(`atelier-public-v1:${cacheKey}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode failures cleanly
  }
}

async function queryStudioCopy() {
  if (!studioSupabase) return STUDIO_COPY_DEFAULTS;
  const data = await fetchStudioCopy(studioSupabase);
  writePublicLocalCache('studio-copy', data);
  return data;
}

async function queryActiveCategories() {
  if (!studioSupabase) return [];
  const data = await fetchActiveCategories(studioSupabase);
  writePublicLocalCache('active-categories', data);
  return data;
}

async function queryHomepageArtworks() {
  if (!studioSupabase) return [];
  const data = await fetchHomepageArtworks(studioSupabase);
  writePublicLocalCache('homepage-artworks', data);
  return data;
}

async function queryPublishedArtworks(filters: PublishedArtworksFilter = {}) {
  if (!studioSupabase) return [];
  const data = await fetchPublishedArtworks(studioSupabase, filters);
  const isDefaultCurated =
    (!filters.sort || filters.sort === 'curated') &&
    !filters.categoryId &&
    !filters.categorySlug &&
    !filters.search &&
    (!filters.artworkType || filters.artworkType === 'all') &&
    (!filters.availability || filters.availability === 'all');
  if (isDefaultCurated) {
    writePublicLocalCache('published-artworks:curated', data);
  }
  return data;
}

export function hydrateAndPrefetchStorefrontCatalog(queryClient: QueryClient): void {
  if (!studioSupabase) return;

  if (isLiveSnapshotSupabaseTarget()) {
    // Seed initial exhibition state immediately on frame 1 using verified public data,
    // marked updatedAt: 0 so live Supabase background revalidation runs immediately.
    queryClient.setQueryData(
      ['studio-copy'],
      readPublicLocalCache('studio-copy', PUBLIC_STUDIO_COPY_SNAPSHOT),
      { updatedAt: 0 },
    );
    queryClient.setQueryData(
      ['active-categories'],
      readPublicLocalCache('active-categories', PUBLIC_CATEGORIES_SNAPSHOT),
      { updatedAt: 0 },
    );
    queryClient.setQueryData(
      ['homepage-artworks'],
      readPublicLocalCache('homepage-artworks', PUBLIC_HOMEPAGE_ARTWORKS_SNAPSHOT),
      { updatedAt: 0 },
    );
    queryClient.setQueryData(
      ['published-artworks', { sort: 'curated' }],
      readPublicLocalCache('published-artworks:curated', PUBLIC_PUBLISHED_ARTWORKS_SNAPSHOT),
      { updatedAt: 0 },
    );
  }

  void queryClient.prefetchQuery({
    queryKey: ['studio-copy'],
    queryFn: queryStudioCopy,
    staleTime: 60_000,
  });
  void queryClient.prefetchQuery({
    queryKey: ['active-categories'],
    queryFn: queryActiveCategories,
    staleTime: 30_000,
  });
  void queryClient.prefetchQuery({
    queryKey: ['homepage-artworks'],
    queryFn: queryHomepageArtworks,
    staleTime: 20_000,
  });
  void queryClient.prefetchQuery({
    queryKey: ['published-artworks', { sort: 'curated' }],
    queryFn: () => queryPublishedArtworks({ sort: 'curated' }),
    staleTime: 20_000,
  });
}

export function useStudioCopy() {
  return useQuery({
    queryKey: ['studio-copy'],
    queryFn: queryStudioCopy,
    staleTime: 60_000,
  });
}

export function useActiveCategories() {
  return useQuery({
    queryKey: ['active-categories'],
    queryFn: queryActiveCategories,
    staleTime: 30_000,
  });
}

export function useHomepageArtworks() {
  return useQuery({
    queryKey: ['homepage-artworks'],
    queryFn: queryHomepageArtworks,
    staleTime: 20_000,
  });
}

export function usePublishedArtworks(filters: PublishedArtworksFilter = {}) {
  return useQuery({
    queryKey: ['published-artworks', filters],
    queryFn: () => queryPublishedArtworks(filters),
    staleTime: 20_000,
  });
}

export function useArtworkBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ['artwork-detail', slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      if (!studioSupabase || !slug) return null;
      return fetchArtworkBySlug(studioSupabase, slug);
    },
    staleTime: 20_000,
  });
}

export function useRelatedArtworks(artwork: Pick<Artwork, 'id' | 'category_id'> | null | undefined) {
  return useQuery({
    queryKey: ['related-artworks', artwork?.id, artwork?.category_id],
    enabled: Boolean(artwork?.id),
    queryFn: async () => {
      if (!studioSupabase || !artwork) return [];
      return fetchRelatedArtworks(studioSupabase, artwork, 4);
    },
    staleTime: 30_000,
  });
}

export function useMyOrderRequests() {
  const { userId } = useStudioAuth();
  return useQuery({
    queryKey: ['my-order-requests', userId],
    enabled: Boolean(userId && studioSupabase),
    queryFn: async () => {
      if (!studioSupabase) return [];
      return fetchMyOrderRequests(studioSupabase);
    },
  });
}

export function useMyCommissionRequests() {
  const { userId } = useStudioAuth();
  return useQuery({
    queryKey: ['my-commission-requests', userId],
    enabled: Boolean(userId && studioSupabase),
    queryFn: async () => {
      if (!studioSupabase) return [];
      return fetchMyCommissionRequests(studioSupabase);
    },
  });
}
