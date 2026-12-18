export const BRAND_NAME = 'Atelier Noire Studio' as const;

export const BRAND_PALETTE = {
  ivory: '#F7F1E8',
  cream: '#F3EBDD',
  dustyRose: '#D8B6A5',
  terracotta: '#A85F48',
  burntBrown: '#704638',
  espresso: '#3A281F',
  sage: '#89917A',
  forest: '#28382D',
  blush: '#E9DCCE',
} as const;

export const MAX_ARTWORK_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_COMMISSION_REF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_COMMISSION_REF_FILES = 5;

export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const FRAME_STYLE_META = {
  classic_espresso: {
    label: 'Classic Espresso',
    description: 'Deep espresso timber moulding with warm ivory archival mat.',
  },
  soft_terracotta: {
    label: 'Soft Terracotta',
    description: 'Warm burnt clay accent moulding with dusty rose fillet.',
  },
  botanical_sage: {
    label: 'Botanical Sage',
    description: 'Muted forest patina frame with botanical sage bevel.',
  },
} as const;

export const AVAILABILITY_LABELS = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Collected',
  commission_only: 'By Commission',
  needs_confirmation: 'Pending Confirmation',
} as const;

export const ARTWORK_TYPE_LABELS = {
  physical: 'Original Physical Work',
  digital: 'Fine Art Digital Edition',
  both: 'Physical & Digital Edition',
  needs_artist_confirmation: 'Format Pending Confirmation',
} as const;

export const ORDER_STATUS_LABELS = {
  New: 'Request Received',
  Reviewing: 'Under Studio Review',
  Accepted: 'Confirmed by Studio',
  Declined: 'Unavailable',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
} as const;

export const COMMISSION_STATUS_LABELS = {
  New: 'Request Received',
  Reviewing: 'Under Studio Review',
  Quoted: 'Quotation Sent',
  Accepted: 'Approved',
  'In Progress': 'In Creation',
  Completed: 'Completed',
  Declined: 'Declined',
  Cancelled: 'Cancelled',
} as const;

export const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR (₹)', locale: 'en-IN' },
  { code: 'USD', label: 'USD ($)', locale: 'en-US' },
  { code: 'EUR', label: 'EUR (€)', locale: 'de-DE' },
  { code: 'GBP', label: 'GBP (£)', locale: 'en-GB' },
] as const;

export type SupportedCurrency = (typeof CURRENCY_OPTIONS)[number]['code'];
