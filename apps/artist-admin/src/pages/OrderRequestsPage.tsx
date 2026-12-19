import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  formatStudioDate,
  type OrderRequestAdminView,
  type OrderStatus,
} from '@atelier/shared-types';
import {
  EditorialEmptyState,
  FieldWrapper,
  RequestStatusBadge,
  StudioButton,
  StudioNotice,
  StudioSelect,
  StudioSpinner,
  StudioTextarea,
} from '@atelier/shared-ui';
import { updateOrderRequestAdmin } from '@atelier/supabase-client';
import { useAllOrderRequestsAdmin } from '../hooks/useAdminQueries';
import { getArtworkImageSrc, requireAdminClient } from '../lib/supabase';

const ORDER_STATUSES: OrderStatus[] = [
  'New',
  'Reviewing',
  'Accepted',
  'Declined',
  'Completed',
  'Cancelled',
];

const OrderRequestCard: React.FC<{
  order: OrderRequestAdminView;
  onUpdated: (msg: string) => void;
  onError: (msg: string) => void;
}> = ({ order, onUpdated, onError }) => {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [artistNote, setArtistNote] = useState<string>(order.artist_note ?? '');
  const [notifyCustomer, setNotifyCustomer] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const client = requireAdminClient();
      await updateOrderRequestAdmin(client, {
        orderId: order.id,
        status,
        artistNote: artistNote.trim() || null,
        notifyCustomer,
      });
      onUpdated(`Updated order request for "${order.artwork_title_snapshot}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update order request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="studio-glass-strong p-5 sm:p-6 rounded-2xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          {order.artwork && (
            <div className="studio-frame-thumb shrink-0">
              <img
                src={getArtworkImageSrc(
                  order.artwork.preview_image_path || order.artwork.original_image_path,
                )}
                alt={order.artwork_title_snapshot}
                className="h-20 w-20 object-contain block"
              />
            </div>
          )}
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#A85F48]">
              Received {formatStudioDate(order.created_at)}
            </p>
            <h2 className="font-serif text-2xl text-[#3A281F]">
              {order.artwork_title_snapshot}
            </h2>
            <p className="text-sm text-[#3A281F]">
              Collector: <strong>{order.customer_name_snapshot}</strong> ({order.customer_email_snapshot})
            </p>
            <p className="text-xs text-[#704638]">
              Format: <span className="capitalize">{order.requested_delivery_type}</span>
              {order.shipping_city_country ? ` · Destination: ${order.shipping_city_country}` : ''}
            </p>
          </div>
        </div>
        <RequestStatusBadge status={order.status} kind="order" />
      </div>

      {order.customer_note && (
        <div className="bg-[#F7F1E8] border border-[#704638]/15 px-4 py-3 text-sm text-[#3A281F] rounded-[2px]">
          <span className="block text-[11px] uppercase tracking-[0.12em] text-[#704638] mb-1">
            Collector Message
          </span>
          “{order.customer_note}”
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pt-2 border-t border-[#704638]/15">
        <div className="md:col-span-4">
          <FieldWrapper label="Request Status" htmlFor={`order-status-${order.id}`}>
            <StudioSelect
              id={`order-status-${order.id}`}
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </StudioSelect>
          </FieldWrapper>
        </div>

        <div className="md:col-span-8">
          <FieldWrapper
            label="Private Studio Note (Never visible to customer)"
            htmlFor={`order-note-${order.id}`}
          >
            <StudioTextarea
              id={`order-note-${order.id}`}
              value={artistNote}
              onChange={(e) => setArtistNote(e.target.value)}
              className="min-h-[64px]"
              placeholder="Internal notes on framing, shipping estimate, or confirmation..."
            />
          </FieldWrapper>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-xs text-[#704638] cursor-pointer">
          <input
            type="checkbox"
            checked={notifyCustomer}
            onChange={(e) => setNotifyCustomer(e.target.checked)}
            className="h-4 w-4 accent-[#A85F48]"
          />
          Send status update email to collector
        </label>

        <StudioButton loading={saving} onClick={() => void handleSave()}>
          Update Order Request
        </StudioButton>
      </div>
    </article>
  );
};

export const OrderRequestsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading } = useAllOrderRequestsAdmin();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  );

  const visibleOrders =
    filterStatus === 'all' ? orders : orders.filter((o) => o.status === filterStatus);

  return (
    <div className="space-y-6">
      <header className="border-b border-[#704638]/18 pb-6 space-y-1.5">
        <div className="flex items-center gap-3">
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
            Collector Acquisitions
          </p>
          <span className="h-[1.5px] w-8 bg-[#A85F48]/50" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14]">
          Order Requests
        </h1>
      </header>

      {notice && <StudioNotice tone={notice.tone} message={notice.message} />}

      <div className="flex flex-wrap gap-2">
        {(['all', ...ORDER_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterStatus(s)}
            className={`px-4 py-1.5 text-xs uppercase tracking-[0.12em] rounded-full border transition-all ${
              filterStatus === s
                ? 'bg-[#3A281F] text-[#F7F1E8] border-[#3A281F] shadow-sm'
                : 'studio-glass text-[#3A281F] hover:text-[#A85F48]'
            }`}
          >
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      {isLoading ? (
        <StudioSpinner label="Loading order requests" />
      ) : visibleOrders.length === 0 ? (
        <EditorialEmptyState
          title="No Order Requests"
          description="Incoming artwork acquisition requests from collectors will appear here."
        />
      ) : (
        <div className="space-y-5">
          {visibleOrders.map((order) => (
            <OrderRequestCard
              key={order.id}
              order={order}
              onUpdated={(msg) => {
                setNotice({ tone: 'success', message: msg });
                void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
              }}
              onError={(msg) => setNotice({ tone: 'error', message: msg })}
            />
          ))}
        </div>
      )}
    </div>
  );
};
