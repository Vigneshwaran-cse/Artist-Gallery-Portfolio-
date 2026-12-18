import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  STUDIO_COPY_DEFAULTS,
  broadcastCatalogSync,
  fetchAllArtworksAdmin,
  fetchAllCategoriesAdmin,
  fetchAllCommissionRequestsAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllOrderRequestsAdmin,
  fetchArtworkByIdAdmin,
  fetchStudioCopy,
} from '@atelier/supabase-client';
import { adminSupabase } from '../lib/supabase';
import { useAdminAuth } from '../context/AdminAuthContext';

export function useAllArtworksAdmin() {
  const { isAuthorizedArtist } = useAdminAuth();
  return useQuery({
    queryKey: ['admin-artworks'],
    enabled: Boolean(adminSupabase && isAuthorizedArtist),
    queryFn: () => fetchAllArtworksAdmin(adminSupabase!),
  });
}

export function useArtworkByIdAdmin(id: string | undefined) {
  const { isAuthorizedArtist } = useAdminAuth();
  return useQuery({
    queryKey: ['admin-artwork', id],
    enabled: Boolean(adminSupabase && isAuthorizedArtist && id),
    queryFn: () => fetchArtworkByIdAdmin(adminSupabase!, id!),
  });
}

export function useAllCategoriesAdmin() {
  const { isAuthorizedArtist } = useAdminAuth();
  return useQuery({
    queryKey: ['admin-categories'],
    enabled: Boolean(adminSupabase && isAuthorizedArtist),
    queryFn: () => fetchAllCategoriesAdmin(adminSupabase!),
  });
}

export function useAllOrderRequestsAdmin() {
  const { isAuthorizedArtist } = useAdminAuth();
  return useQuery({
    queryKey: ['admin-orders'],
    enabled: Boolean(adminSupabase && isAuthorizedArtist),
    queryFn: () => fetchAllOrderRequestsAdmin(adminSupabase!),
  });
}

export function useAllCommissionRequestsAdmin() {
  const { isAuthorizedArtist } = useAdminAuth();
  return useQuery({
    queryKey: ['admin-commissions'],
    enabled: Boolean(adminSupabase && isAuthorizedArtist),
    queryFn: () => fetchAllCommissionRequestsAdmin(adminSupabase!),
  });
}

export function useAllEnquiriesAdmin() {
  const { isAuthorizedArtist } = useAdminAuth();
  return useQuery({
    queryKey: ['admin-enquiries'],
    enabled: Boolean(adminSupabase && isAuthorizedArtist),
    queryFn: () => fetchAllEnquiriesAdmin(adminSupabase!),
  });
}

export function useStudioCopyAdmin() {
  const { isAuthorizedArtist } = useAdminAuth();
  return useQuery({
    queryKey: ['admin-studio-copy'],
    enabled: Boolean(adminSupabase && isAuthorizedArtist),
    queryFn: async () => {
      if (!adminSupabase) return STUDIO_COPY_DEFAULTS;
      return fetchStudioCopy(adminSupabase);
    },
  });
}

export function useAdminCatalogSync() {
  const queryClient = useQueryClient();
  return (reason: 'artworks' | 'categories' | 'site_content') => {
    void queryClient.invalidateQueries({ queryKey: ['admin-artworks'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-artwork'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-studio-copy'] });
    broadcastCatalogSync(reason);
  };
}
