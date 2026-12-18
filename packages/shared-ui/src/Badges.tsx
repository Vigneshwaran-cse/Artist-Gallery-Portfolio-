import React from 'react';
import {
  AVAILABILITY_LABELS,
  COMMISSION_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  type ArtworkAvailability,
  type CommissionStatus,
  type EnquiryStatus,
  type OrderStatus,
} from '@atelier/shared-types';

const AVAILABILITY_STYLES: Record<ArtworkAvailability, string> = {
  available: 'bg-[#89917A]/18 text-[#28382D] border-[#89917A]/45',
  reserved: 'bg-[#D8B6A5]/30 text-[#704638] border-[#A85F48]/40',
  sold: 'bg-[#E9DCCE] text-[#704638] border-[#704638]/25',
  commission_only: 'bg-[#F3EBDD] text-[#3A281F] border-[#3A281F]/25',
  needs_confirmation: 'bg-[#E9DCCE]/70 text-[#A85F48] border-[#A85F48]/35',
};

export const AvailabilityBadge: React.FC<{
  availability: ArtworkAvailability;
  className?: string;
}> = ({ availability, className = '' }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium tracking-[0.08em] uppercase border rounded-[2px] ${AVAILABILITY_STYLES[availability]} ${className}`}
  >
    {AVAILABILITY_LABELS[availability]}
  </span>
);

const STATUS_STYLE_MAP: Record<string, string> = {
  New: 'bg-[#A85F48]/14 text-[#A85F48] border-[#A85F48]/35',
  Read: 'bg-[#F3EBDD] text-[#704638] border-[#704638]/30',
  Reviewing: 'bg-[#D8B6A5]/28 text-[#704638] border-[#704638]/30',
  Quoted: 'bg-[#D8B6A5]/35 text-[#3A281F] border-[#A85F48]/45',
  Accepted: 'bg-[#89917A]/20 text-[#28382D] border-[#89917A]/50',
  'In Progress': 'bg-[#89917A]/20 text-[#28382D] border-[#89917A]/50',
  Replied: 'bg-[#89917A]/20 text-[#28382D] border-[#89917A]/50',
  Completed: 'bg-[#28382D] text-[#F7F1E8] border-[#28382D]',
  Declined: 'bg-[#E9DCCE] text-[#704638] border-[#704638]/30',
  Cancelled: 'bg-[#E9DCCE]/70 text-[#704638] border-[#704638]/25',
  Archived: 'bg-[#E9DCCE]/60 text-[#704638] border-[#704638]/20',
};

export const RequestStatusBadge: React.FC<{
  status: OrderStatus | CommissionStatus | EnquiryStatus;
  kind?: 'order' | 'commission' | 'enquiry';
  className?: string;
}> = ({ status, kind = 'order', className = '' }) => {
  let label: string = status;
  if (kind === 'order' && status in ORDER_STATUS_LABELS) {
    label = ORDER_STATUS_LABELS[status as OrderStatus];
  } else if (kind === 'commission' && status in COMMISSION_STATUS_LABELS) {
    label = COMMISSION_STATUS_LABELS[status as CommissionStatus];
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium tracking-[0.06em] uppercase border rounded-[2px] ${
        STATUS_STYLE_MAP[status] ?? 'bg-[#F3EBDD] text-[#3A281F] border-[#704638]/30'
      } ${className}`}
    >
      {label}
    </span>
  );
};
