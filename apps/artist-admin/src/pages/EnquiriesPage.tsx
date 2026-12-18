import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { formatStudioDate, type EnquiryStatus } from '@atelier/shared-types';
import {
  EditorialEmptyState,
  RequestStatusBadge,
  StudioNotice,
  StudioSelect,
  StudioSpinner,
} from '@atelier/shared-ui';
import { updateEnquiryStatusAdmin } from '@atelier/supabase-client';
import { useAllEnquiriesAdmin } from '../hooks/useAdminQueries';
import { requireAdminClient } from '../lib/supabase';

const ENQUIRY_STATUSES: EnquiryStatus[] = ['New', 'Read', 'Replied', 'Archived'];

export const EnquiriesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: enquiries = [], isLoading } = useAllEnquiriesAdmin();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  );

  const handleStatusChange = async (id: string, nextStatus: EnquiryStatus) => {
    setNotice(null);
    try {
      const client = requireAdminClient();
      await updateEnquiryStatusAdmin(client, id, nextStatus);
      void queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
      setNotice({ tone: 'success', message: `Enquiry marked as ${nextStatus}.` });
    } catch (err) {
      setNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to update enquiry status.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#704638]/18 pb-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
          Studio Correspondence
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#3A281F]">
          Contact Enquiries
        </h1>
      </header>

      {notice && <StudioNotice tone={notice.tone} message={notice.message} />}

      {isLoading ? (
        <StudioSpinner label="Loading enquiries" />
      ) : enquiries.length === 0 ? (
        <EditorialEmptyState
          title="No Enquiries Yet"
          description="General studio correspondence submitted on the public website will appear here."
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((item) => (
            <article
              key={item.id}
              className="bg-[#F3EBDD]/75 border border-[#704638]/20 p-5 rounded-[2px] space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#A85F48]">
                    {formatStudioDate(item.created_at)}
                  </p>
                  <h2 className="font-serif text-2xl text-[#3A281F]">{item.subject}</h2>
                  <p className="text-xs text-[#704638]">
                    From {item.customer_name} ({item.customer_email})
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <RequestStatusBadge status={item.status} kind="enquiry" />
                  <StudioSelect
                    aria-label={`Status for ${item.subject}`}
                    value={item.status}
                    onChange={(e) =>
                      void handleStatusChange(item.id, e.target.value as EnquiryStatus)
                    }
                    className="w-32 min-h-[38px]"
                  >
                    {ENQUIRY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </StudioSelect>
                </div>
              </div>

              <p className="text-sm text-[#3A281F]/90 bg-[#F7F1E8] border border-[#704638]/15 p-4 rounded-[2px] whitespace-pre-line">
                {item.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
