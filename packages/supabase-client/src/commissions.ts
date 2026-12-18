import type {
  ArtworkType,
  CommissionRequest,
  CommissionRequestAdminView,
  CommissionStatus,
} from '@atelier/shared-types';
import type { StudioSupabaseClient } from './client.js';
import { triggerStudioEmail } from './notifications.js';
import { uploadCommissionReferenceFile } from './storage.js';

const CUSTOMER_COMMISSION_COLUMNS =
  'id, customer_id, artwork_type, preferred_size, medium, budget, description, reference_image_paths, requested_date, quotation, status, created_at, updated_at';

export interface CreateCommissionInput {
  artworkType: ArtworkType;
  preferredSize: string;
  medium: string;
  budget?: number | null;
  description: string;
  requestedDate?: string | null;
  referenceFiles?: File[];
}

export async function createCommissionRequest(
  supabase: StudioSupabaseClient,
  input: CreateCommissionInput,
): Promise<{ commission: CommissionRequest; emailSent: boolean }> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to submit a custom commission request.');
  }

  const uploadedPaths: string[] = [];
  if (input.referenceFiles && input.referenceFiles.length > 0) {
    for (const file of input.referenceFiles) {
      const storagePath = await uploadCommissionReferenceFile(supabase, user.id, file);
      uploadedPaths.push(storagePath);
    }
  }

  const { data, error } = await supabase
    .from('commission_requests')
    .insert({
      customer_id: user.id,
      artwork_type: input.artworkType,
      preferred_size: input.preferredSize.trim(),
      medium: input.medium.trim(),
      budget: input.budget ?? null,
      description: input.description.trim(),
      reference_image_paths: uploadedPaths,
      requested_date: input.requestedDate || null,
      status: 'New',
    })
    .select(CUSTOMER_COMMISSION_COLUMNS)
    .single();

  if (error) throw new Error(error.message);

  const raw = data as Record<string, unknown>;
  const commission: CommissionRequest = {
    ...(raw as unknown as CommissionRequest),
    budget: raw.budget !== null && raw.budget !== undefined ? Number(raw.budget) : null,
    quotation: raw.quotation !== null && raw.quotation !== undefined ? Number(raw.quotation) : null,
    reference_image_paths: Array.isArray(raw.reference_image_paths)
      ? (raw.reference_image_paths as string[])
      : [],
  };

  const emailResult = await triggerStudioEmail(supabase, {
    type: 'commission_submitted',
    commissionId: commission.id,
  });

  return { commission, emailSent: emailResult.sent };
}

export async function fetchMyCommissionRequests(
  supabase: StudioSupabaseClient,
): Promise<CommissionRequest[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('commission_requests')
    .select(CUSTOMER_COMMISSION_COLUMNS)
    .eq('customer_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const raw = row as Record<string, unknown>;
    return {
      ...(raw as unknown as CommissionRequest),
      budget: raw.budget !== null && raw.budget !== undefined ? Number(raw.budget) : null,
      quotation: raw.quotation !== null && raw.quotation !== undefined ? Number(raw.quotation) : null,
      reference_image_paths: Array.isArray(raw.reference_image_paths)
        ? (raw.reference_image_paths as string[])
        : [],
    };
  });
}

export async function fetchAllCommissionRequestsAdmin(
  supabase: StudioSupabaseClient,
): Promise<CommissionRequestAdminView[]> {
  const { data, error } = await supabase.rpc('admin_list_commission_requests');
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map((raw) => ({
    ...(raw as unknown as CommissionRequestAdminView),
    budget: raw.budget !== null && raw.budget !== undefined ? Number(raw.budget) : null,
    quotation: raw.quotation !== null && raw.quotation !== undefined ? Number(raw.quotation) : null,
    reference_image_paths: Array.isArray(raw.reference_image_paths)
      ? (raw.reference_image_paths as string[])
      : [],
  }));
}

export async function updateCommissionRequestAdmin(
  supabase: StudioSupabaseClient,
  payload: {
    commissionId: string;
    status: CommissionStatus;
    quotation?: number | null;
    artistNote?: string | null;
    notifyCustomer?: boolean;
  },
): Promise<CommissionRequestAdminView> {
  const { data, error } = await supabase.rpc('admin_update_commission_request', {
    p_commission_id: payload.commissionId,
    p_status: payload.status,
    p_quotation: payload.quotation ?? null,
    p_artist_note: payload.artistNote ?? null,
  });

  if (error) throw new Error(error.message);

  if (payload.notifyCustomer) {
    await triggerStudioEmail(supabase, {
      type: 'status_updated',
      entityType: 'commission',
      entityId: payload.commissionId,
      newStatus: payload.status,
    });
  }

  return data as CommissionRequestAdminView;
}
