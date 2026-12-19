import { describe, expect, it } from 'vitest';
import {
  ARTIST_ADMIN_EMAIL_ALLOWLIST,
  artworkPublishValidationSchema,
  commissionRequestSchema,
  contactEnquirySchema,
  formatArtworkPrice,
  isAllowedArtistAdminEmail,
  orderRequestSchema,
  slugify,
} from '@atelier/shared-types';

describe('shared-types validation schemas & formatters', () => {
  it('requires shipping city & country only for physical order requests', () => {
    const validDigital = orderRequestSchema.safeParse({
      artworkId: '11111111-1111-4111-8111-111111111111',
      customerName: 'Aanya Rao',
      requestedDeliveryType: 'digital',
      shippingCityCountry: '',
      customerNote: 'Please share high-res print specifications.',
    });
    expect(validDigital.success).toBe(true);

    const missingCityPhysical = orderRequestSchema.safeParse({
      artworkId: '11111111-1111-4111-8111-111111111111',
      customerName: 'Aanya Rao',
      requestedDeliveryType: 'physical',
      shippingCityCountry: '',
    });
    expect(missingCityPhysical.success).toBe(false);

    const validPhysical = orderRequestSchema.safeParse({
      artworkId: '11111111-1111-4111-8111-111111111111',
      customerName: 'Aanya Rao',
      requestedDeliveryType: 'physical',
      shippingCityCountry: 'Chennai, India',
    });
    expect(validPhysical.success).toBe(true);
  });

  it('rejects contact enquiries when honeypot field is populated', () => {
    const botAttempt = contactEnquirySchema.safeParse({
      customerName: 'Spam Bot',
      customerEmail: 'bot@example.com',
      subject: 'Buy links',
      message: 'Automated unsolicited spam message content.',
      companyWebsite: 'https://spam.example',
    });
    expect(botAttempt.success).toBe(false);

    const humanEnquiry = contactEnquirySchema.safeParse({
      customerName: 'Meera Iyer',
      customerEmail: 'meera@example.com',
      subject: 'Framing guidance',
      message: 'Could you confirm whether the lotus study ships framed?',
      companyWebsite: '',
    });
    expect(humanEnquiry.success).toBe(true);
  });

  it('allows incomplete metadata for drafts while enforcing full metadata before publishing', () => {
    const draftOk = artworkPublishValidationSchema.safeParse({
      title: 'Draft — 01 (bfcd6dea)',
      slug: 'draft-01-bfcd6dea',
      description: '',
      category_id: null,
      artwork_type: 'needs_artist_confirmation',
      medium: '',
      dimensions: '',
      price: null,
      price_on_request: false,
      availability: 'needs_confirmation',
      frame_style: 'classic_espresso',
      artist_credit: '',
      alt_text: '',
      is_published: false,
      show_on_homepage: false,
      homepage_order: 1,
      gallery_order: 1,
    });
    expect(draftOk.success).toBe(true);

    const unconfirmedFormatPublish = artworkPublishValidationSchema.safeParse({
      title: 'The Wild Stallion',
      slug: 'wild-stallion',
      description: 'Graphite horse.',
      category_id: null,
      artwork_type: 'needs_artist_confirmation',
      medium: 'Graphite',
      dimensions: '11 × 14 in',
      price: 9000,
      price_on_request: false,
      availability: 'available',
      frame_style: 'classic_espresso',
      artist_credit: '',
      alt_text: 'The Wild Stallion graphite drawing.',
      is_published: true,
      show_on_homepage: false,
      homepage_order: 1,
      gallery_order: 1,
    });
    expect(unconfirmedFormatPublish.success).toBe(false);

    const prematurePublish = artworkPublishValidationSchema.safeParse({
      title: 'Draft — 01 (bfcd6dea)',
      slug: 'draft-01-bfcd6dea',
      description: '',
      category_id: null,
      artwork_type: 'physical',
      medium: '',
      dimensions: '',
      price: null,
      price_on_request: false,
      availability: 'available',
      frame_style: 'classic_espresso',
      artist_credit: '',
      alt_text: '',
      is_published: true,
      show_on_homepage: false,
      homepage_order: 1,
      gallery_order: 1,
    });
    expect(prematurePublish.success).toBe(false);

    const validPublish = artworkPublishValidationSchema.safeParse({
      title: 'Crimson Lotus Trio',
      slug: 'crimson-lotus-trio',
      description: 'Fine-line ink on archival paper.',
      category_id: null,
      artwork_type: 'physical',
      medium: 'Ink on archival paper',
      dimensions: '11 × 14 in',
      price: 12000,
      price_on_request: false,
      availability: 'available',
      frame_style: 'classic_espresso',
      artist_credit: 'Atelier Noire Studio',
      alt_text: 'Three crimson lotus blooms drawn in fine ink on dark ground.',
      is_published: true,
      show_on_homepage: true,
      homepage_order: 1,
      gallery_order: 1,
    });
    expect(validPublish.success).toBe(true);
  });

  it('validates commission requests and formats prices/slugs properly', () => {
    const validCommission = commissionRequestSchema.safeParse({
      artworkType: 'physical',
      preferredSize: '12 × 16 in',
      medium: 'Graphite & fine ink',
      budget: 15000,
      description: 'A pair of wild botanical lilies framed on warm cotton paper.',
      requestedDate: '',
    });
    expect(validCommission.success).toBe(true);

    expect(formatArtworkPrice(null, true, 'INR')).toBe('Price on Request');
    expect(formatArtworkPrice(8500, false, 'INR')).toContain('8,500');
    expect(slugify('Crimson Lotus — Study #1!')).toBe('crimson-lotus-study-1');
  });

  it('enforces strict two-email allowlist for studio administrators', () => {
    expect(ARTIST_ADMIN_EMAIL_ALLOWLIST).toEqual([
      'saihaswitha913@gmail.com',
      'vick1976kkvv@gmail.com',
    ]);
    expect(isAllowedArtistAdminEmail('saihaswitha913@gmail.com')).toBe(true);
    expect(isAllowedArtistAdminEmail('  VICK1976KKVV@GMAIL.COM ')).toBe(true);
    expect(isAllowedArtistAdminEmail('artist@ateliernoire.studio')).toBe(false);
    expect(isAllowedArtistAdminEmail('customer@gmail.com')).toBe(false);
    expect(isAllowedArtistAdminEmail(null)).toBe(false);
    expect(isAllowedArtistAdminEmail('')).toBe(false);
  });
});
