import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ARTWORK_TYPE_LABELS,
  formatStudioDate,
  type CommissionRequestAdminView,
  type CommissionStatus,
} from '@atelier/shared-types';
import {
  EditorialEmptyState,
  FieldWrapper,
  RequestStatusBadge,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSelect,
  StudioSpinner,
  StudioTextarea,
} from '@atelier/shared-ui';
import {
  getPrivateReferenceSignedUrl,
  updateCommissionRequestAdmin,
} from '@atelier/supabase-client';
import { useAllCommissionRequestsAdmin } from '../hooks/useAdminQueries';
import { adminSupabase, requireAdminClient } from '../lib/supabase';

const COMMISSION_STATUSES: CommissionStatus[] = [
  'New',
  'Reviewing',
  'Quoted',
  'Accepted',
  'In Progress',
  'Completed',
  'Declined',
  'Cancelled',
];

const AdminSignedRefThumb: React.FC<{ path: string; index: number }> = ({ path, index }) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!adminSupabase) return;
    void getPrivateReferenceSignedUrl(adminSupabase, path, 600)
      .then((signed) => {
        if (active) setUrl(signed);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [path]);

  if (!url) {
    return (
      <div className="h-20 w-20 bg-[#F7F1E8] border border-[#704638]/25 flex items-center justify-center text-xs text-[#704638]">
        Ref {index + 1}
      </div>
    );
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" title="Open full reference image">
      <img
        src={url}
        alt={`Customer reference ${index + 1}`}
        className="h-20 w-20 object-contain bg-white border border-[#704638]/25 p-1 rounded-[2px] hover:border-[#A85F48]"
      />
    </a>
  );
};

const CommissionRequestCard: React.FC<{
  commission: CommissionRequestAdminView;
  onUpdated: (msg: string) => void;
  onError: (msg: string) => void;
}> = ({ commission, onUpdated, onError }) => {
  const [status, setStatus] = useState<CommissionStatus>(commission.status);
  const [quotation, setQuotation] = useState<string>(
    commission.quotation !== null && commission.quotation !== undefined
      ? String(commission.quotation)
      : '',
  );
  const [artistNote, setArtistNote] = useState<string>(commission.artist_note ?? '');
  const [notifyCustomer, setNotifyCustomer] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const client = requireAdminClient();
      const parsedQuote = quotation.trim() ? Number(quotation) : null;
      await updateCommissionRequestAdmin(client, {
        commissionId: commission.id,
        status,
        quotation: parsedQuote !== null && !Number.isNaN(parsedQuote) ? parsedQuote : null,
        artistNote: artistNote.trim() || null,
        notifyCustomer,
      });
      onUpdated('Commission request updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update commission.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="studio-glass-strong p-5 sm:p-6 rounded-2xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#A85F48]">
            Submitted {formatStudioDate(commission.created_at)}
          </p>
          <h2 className="font-serif text-2xl text-[#3A281F]">
            {commission.medium} — {commission.preferred_size}
          </h2>
          <p className="text-sm text-[#3A281F]">
            Collector:{' '}
            <strong>
              {commission.customer?.display_name || commission.customer?.email || 'Collector'}
            </strong>{' '}
            {commission.customer?.email ? `(${commission.customer.email})` : ''}
          </p>
          <p className="text-xs text-[#704638]">
            {ARTWORK_TYPE_LABELS[commission.artwork_type]}
            {commission.budget !== null ? ` · Budget: ${commission.budget}` : ''}
            {commission.requested_date ? ` · Desired Date: ${commission.requested_date}` : ''}
          </p>
        </div>
        <RequestStatusBadge status={commission.status} kind="commission" />
      </div>

      <p className="bg-[#F7F1E8] border border-[#704638]/15 px-4 py-3 text-sm text-[#3A281F] leading-relaxed rounded-[2px]">
        {commission.description}
      </p>

      {commission.reference_image_paths.length > 0 && (
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#704638] mb-2">
            Private Customer References (Signed Access)
          </p>
          <div className="flex flex-wrap gap-3">
            {commission.reference_image_paths.map((path, idx) => (
              <AdminSignedRefThumb key={path} path={path} index={idx} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pt-3 border-t border-[#704638]/15">
        <div className="md:col-span-3">
          <FieldWrapper label="Status" htmlFor={`comm-status-${commission.id}`}>
            <StudioSelect
              id={`comm-status-${commission.id}`}
              value={status}
              onChange={(e) => setStatus(e.target.value as CommissionStatus)}
            >
              {COMMISSION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </StudioSelect>
          </FieldWrapper>
        </div>

        <div className="md:col-span-3">
          <FieldWrapper label="Quotation Amount" htmlFor={`comm-quote-${commission.id}`}>
            <StudioInput
              id={`comm-quote-${commission.id}`}
              type="number"
              min={0}
              value={quotation}
              onChange={(e) => setQuotation(e.target.value)}
              placeholder="e.g., 8500"
            />
          </FieldWrapper>
        </div>

        <div className="md:col-span-6">
          <FieldWrapper
            label="Private Artist Note"
            htmlFor={`comm-note-${commission.id}`}
          >
            <StudioTextarea
              id={`comm-note-${commission.id}`}
              value={artistNote}
              onChange={(e) => setArtistNote(e.target.value)}
              className="min-h-[60px]"
              placeholder="Internal notes on paper size, composition, or schedule..."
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
          Email status &amp; quotation update to customer
        </label>

        <StudioButton loading={saving} onClick={() => void handleSave()}>
          Save Commission Update
        </StudioButton>
      </div>
    </article>
  );
};

export const CommissionsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: commissions = [], isLoading } = useAllCommissionRequestsAdmin();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  );

  const visible =
    filterStatus === 'all'
      ? commissions
      : commissions.filter((c) => c.status === filterStatus);

  return (
    <div className="space-y-6">
      <header className="border-b border-[#704638]/18 pb-6 space-y-1.5">
        <div className="flex items-center gap-3">
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
            Bespoke Requests
          </p>
          <span className="h-[1.5px] w-8 bg-[#A85F48]/50" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14]">
          Commission Management
        </h1>
      </header>

      {notice && <StudioNotice tone={notice.tone} message={notice.message} />}

      <div className="flex flex-wrap gap-2">
        {(['all', ...COMMISSION_STATUSES] as const).map((s) => (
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
        <StudioSpinner label="Loading commissions" />
      ) : visible.length === 0 ? (
        <EditorialEmptyState
          title="No Commission Requests"
          description="Bespoke commission enquiries and private reference sketches will appear here."
        />
      ) : (
        <div className="space-y-5">
          {visible.map((comm) => (
            <CommissionRequestCard
              key={comm.id}
              commission={comm}
              onUpdated={(msg) => {
                setNotice({ tone: 'success', message: msg });
                void queryClient.invalidateQueries({ queryKey: ['admin-commissions'] });
              }}
              onError={(msg) => setNotice({ tone: 'error', message: msg })}
            />
          ))}
        </div>
      )}
    </div>
  );
};
