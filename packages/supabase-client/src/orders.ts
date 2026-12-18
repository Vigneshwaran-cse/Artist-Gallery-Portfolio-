import type {
  DeliveryType,
  OrderRequest,
  OrderRequestAdminView,
  OrderStatus,
} from '@atelier/shared-types';
import type { StudioSupabaseClient } from './client.js';
import { triggerStudioEmail } from './notifications.js';

const CUSTOMER_ORDER_COLUMNS =
  'id, customer_id, artwork_id, artwork_title_snapshot, customer_name_snapshot, customer_email_snapshot, shipping_city_country, requested_delivery_type, customer_note, status, created_at, updated_at';

export interface CreateOrderRequestInput {
  artworkId: string;
  artworkTitleSnapshot: string;
  customerName: string;
  requestedDeliveryType: DeliveryType;
  shippingCityCountry?: string | null;
  customerNote?: string | null;
}

export async function createOrderRequest(
  supabase: StudioSupabaseClient,
  input: CreateOrderRequestInput,
): Promise<{ order: OrderRequest; emailSent: boolean }> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to submit an artwork acquisition request.');
  }

  const { data, error } = await supabase
    .from('order_requests')
    .insert({
      customer_id: user.id,
      artwork_id: input.artworkId,
      artwork_title_snapshot: input.artworkTitleSnapshot,
      customer_name_snapshot: input.customerName.trim(),
      customer_email_snapshot: user.email ?? '',
      shipping_city_country: input.shippingCityCountry?.trim() || null,
      requested_delivery_type: input.requestedDeliveryType,
      customer_note: input.customerNote?.trim() || null,
      status: 'New',
    })
    .select(CUSTOMER_ORDER_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  const order = data as OrderRequest;

  const emailResult = await triggerStudioEmail(supabase, {
    type: 'order_submitted',
    orderId: order.id,
  });

  return { order, emailSent: emailResult.sent };
}

export async function fetchMyOrderRequests(
  supabase: StudioSupabaseClient,
): Promise<OrderRequest[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('order_requests')
    .select(CUSTOMER_ORDER_COLUMNS)
    .eq('customer_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as OrderRequest[];
}

export async function fetchAllOrderRequestsAdmin(
  supabase: StudioSupabaseClient,
): Promise<OrderRequestAdminView[]> {
  const { data, error } = await supabase.rpc('admin_list_order_requests');
  if (error) throw new Error(error.message);
  return (data ?? []) as OrderRequestAdminView[];
}

export async function updateOrderRequestAdmin(
  supabase: StudioSupabaseClient,
  payload: {
    orderId: string;
    status: OrderStatus;
    artistNote?: string | null;
    notifyCustomer?: boolean;
  },
): Promise<OrderRequestAdminView> {
  const { data, error } = await supabase.rpc('admin_update_order_request', {
    p_order_id: payload.orderId,
    p_status: payload.status,
    p_artist_note: payload.artistNote ?? null,
  });

  if (error) throw new Error(error.message);

  if (payload.notifyCustomer) {
    await triggerStudioEmail(supabase, {
      type: 'status_updated',
      entityType: 'order',
      entityId: payload.orderId,
      newStatus: payload.status,
    });
  }

  return data as OrderRequestAdminView;
}
