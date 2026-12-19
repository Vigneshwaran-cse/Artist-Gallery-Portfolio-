import type { SupportedCurrency } from './theme.js';

export type UserRoleType = 'customer' | 'artist_admin';

export type ArtworkType = 'physical' | 'digital' | 'both' | 'needs_artist_confirmation';

export type ArtworkAvailability =
  | 'available'
  | 'reserved'
  | 'sold'
  | 'commission_only'
  | 'needs_confirmation';

export type ArtworkImageRole = 'original' | 'restored' | 'detail';

export type ArtworkMatchStatus =
  | 'matched_both'
  | 'restored_only_missing_original'
  | 'missing_images'
  | 'manual_upload';

export type FrameStyle = 'classic_espresso' | 'soft_terracotta' | 'botanical_sage';

export type DeliveryType = 'physical' | 'digital';

export type OrderStatus =
  | 'New'
  | 'Reviewing'
  | 'Accepted'
  | 'Declined'
  | 'Completed'
  | 'Cancelled';

export type CommissionStatus =
  | 'New'
  | 'Reviewing'
  | 'Quoted'
  | 'Accepted'
  | 'In Progress'
  | 'Completed'
  | 'Declined'
  | 'Cancelled';

export type EnquiryStatus = 'New' | 'Read' | 'Replied' | 'Archived';

export interface Profile {
  id: string;
  display_name: string | null;
  email: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRecord {
  id: string;
  user_id: string;
  role: UserRoleType;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Artwork {
  id: string;
  artwork_number?: number | null;
  title: string;
  slug: string;
  description: string | null;
  category_id: string | null;
  artwork_type: ArtworkType;
  medium: string | null;
  dimensions: string | null;
  price: number | null;
  price_on_request: boolean;
  availability: ArtworkAvailability;
  original_image_path: string | null;
  preview_image_path: string | null;
  source_filename?: string | null;
  source_hash?: string | null;
  image_width: number | null;
  image_height: number | null;
  frame_style: FrameStyle;
  artist_credit: string | null;
  alt_text: string | null;
  restoration_approved?: boolean;
  metadata_complete: boolean;
  is_published: boolean;
  show_on_homepage: boolean;
  featured_order?: number;
  homepage_order: number;
  gallery_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArtworkAdminFields {
  restoration_notes?: string | null;
  original_filename?: string | null;
  restored_filename?: string | null;
  missing_information?: string[];
  frame_recommendation?: string | null;
  homepage_recommended?: boolean;
  homepage_recommended_order?: number | null;
  match_status?: ArtworkMatchStatus;
}

export interface ArtworkImage {
  id: string;
  artwork_id: string;
  storage_path: string;
  alt_text: string | null;
  display_order: number;
  image_role?: ArtworkImageRole;
  is_approved?: boolean;
  source_filename?: string | null;
  created_at: string;
}

export interface ArtworkWithDetails extends Artwork, ArtworkAdminFields {
  category?: Category | null;
  additional_images?: ArtworkImage[];
}

export interface OrderRequest {
  id: string;
  customer_id: string;
  artwork_id: string;
  artwork_title_snapshot: string;
  customer_name_snapshot: string;
  customer_email_snapshot: string;
  shipping_city_country: string | null;
  requested_delivery_type: DeliveryType;
  customer_note: string | null;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface OrderRequestAdminView extends OrderRequest {
  artist_note: string | null;
  artwork?: Pick<Artwork, 'id' | 'slug' | 'original_image_path' | 'preview_image_path' | 'availability' | 'price' | 'price_on_request'> | null;
}

export interface CommissionRequest {
  id: string;
  customer_id: string;
  artwork_type: ArtworkType;
  preferred_size: string;
  medium: string;
  budget: number | null;
  description: string;
  reference_image_paths: string[];
  requested_date: string | null;
  quotation: number | null;
  status: CommissionStatus;
  created_at: string;
  updated_at: string;
}

export interface CommissionRequestAdminView extends CommissionRequest {
  artist_note: string | null;
  customer?: Pick<Profile, 'id' | 'display_name' | 'email'> | null;
}

export interface ContactEnquiry {
  id: string;
  customer_name: string;
  customer_email: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  created_at: string;
}

export interface StudioCopyContent {
  hero_eyebrow: string;
  hero_headline: string;
  hero_subheadline: string;
  about_heading: string;
  about_body: string;
  commission_heading: string;
  commission_body: string;
  commission_lead_time: string;
  contact_heading: string;
  contact_subheading: string;
  currency: SupportedCurrency;
}

export interface SiteContentRecord {
  key: string;
  value: StudioCopyContent;
  updated_at: string;
}

export interface ArtworkManifestItem {
  sourceFilename: string;
  sourcePath: string;
  sourceHash: string;
  width: number;
  height: number;
  title: string | null;
  slug: string | null;
  description: string | null;
  categorySlug: string | null;
  artworkType: ArtworkType;
  medium: string | null;
  dimensions: string | null;
  price: number | null;
  priceOnRequest: boolean;
  availability: ArtworkAvailability;
  frameStyle: FrameStyle;
  artistCredit: string | null;
  altText: string | null;
  isPublished: boolean;
  showOnHomepage: boolean;
  homepageOrder: number;
  galleryOrder: number;
}

export interface ArtworkImportManifest {
  version: number;
  generatedAt: string;
  sourceDirectory: string;
  items: ArtworkManifestItem[];
}

export const ARTIST_INSTAGRAM_URL =
  'https://www.instagram.com/atelier_noire.studio?lqvp=MXdpOGcyMnloaWIzMg==' as const;

export const ARTIST_ADMIN_EMAIL_ALLOWLIST = [
  'saihaswitha913@gmail.com',
  'vick1976kkvv@gmail.com',
] as const;

export function isAllowedArtistAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (ARTIST_ADMIN_EMAIL_ALLOWLIST as readonly string[]).includes(normalized);
}
