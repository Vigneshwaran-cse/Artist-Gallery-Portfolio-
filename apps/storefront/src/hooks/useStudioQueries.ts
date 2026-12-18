import { useQuery } from '@tanstack/react-query';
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
import { useStudioAuth } from '../context/StudioAuthContext';

export function useStudioCopy() {
  return useQuery({
    queryKey: ['studio-copy'],
    queryFn: async () => {
      if (!studioSupabase) return STUDIO_COPY_DEFAULTS;
      return fetchStudioCopy(studioSupabase);
    },
    staleTime: 60_000,
  });
}

export function useActiveCategories() {
  return useQuery({
    queryKey: ['active-categories'],
    queryFn: async () => {
      if (!studioSupabase) return [];
      return fetchActiveCategories(studioSupabase);
    },
    staleTime: 30_000,
  });
}

export function useHomepageArtworks() {
  return useQuery({
    queryKey: ['homepage-artworks'],
    queryFn: async () => {
      if (!studioSupabase) return [];
      return fetchHomepageArtworks(studioSupabase);
    },
    staleTime: 20_000,
  });
}

export function usePublishedArtworks(filters: PublishedArtworksFilter = {}) {
  return useQuery({
    queryKey: ['published-artworks', filters],
    queryFn: async () => {
      if (!studioSupabase) return [];
      return fetchPublishedArtworks(studioSupabase, filters);
    },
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
