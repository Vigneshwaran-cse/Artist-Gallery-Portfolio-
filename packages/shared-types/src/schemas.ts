import { z } from 'zod';

export const signInSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Please enter your name (at least 2 characters).')
      .max(80, 'Name must be 80 characters or fewer.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be 128 characters or fewer.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be 128 characters or fewer.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const profileUpdateSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(80, 'Display name must be 80 characters or fewer.'),
});

export const orderRequestSchema = z
  .object({
    artworkId: z.string().uuid('Invalid artwork selection.'),
    customerName: z
      .string()
      .trim()
      .min(2, 'Please confirm your full name.')
      .max(100, 'Name must be 100 characters or fewer.'),
    requestedDeliveryType: z.enum(['physical', 'digital']),
    shippingCityCountry: z
      .string()
      .trim()
      .max(160, 'Destination must be 160 characters or fewer.')
      .optional()
      .or(z.literal('')),
    customerNote: z
      .string()
      .trim()
      .max(1200, 'Message must be 1200 characters or fewer.')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((val, ctx) => {
    if (
      val.requestedDeliveryType === 'physical' &&
      (!val.shippingCityCountry || val.shippingCityCountry.trim().length < 2)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please provide your city and country for physical artwork dispatch.',
        path: ['shippingCityCountry'],
      });
    }
  });

export const commissionRequestSchema = z.object({
  artworkType: z.enum(['physical', 'digital', 'both']),
  preferredSize: z
    .string()
    .trim()
    .min(2, 'Please specify your preferred size (for example, 12 x 16 in).')
    .max(80),
  medium: z
    .string()
    .trim()
    .min(2, 'Please specify your preferred medium.')
    .max(80),
  budget: z
    .union([z.number().nonnegative().max(10000000), z.nan(), z.null()])
    .optional()
    .transform((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : null)),
  description: z
    .string()
    .trim()
    .min(15, 'Please share a brief vision for your custom piece (at least 15 characters).')
    .max(2500, 'Description must be 2500 characters or fewer.'),
  requestedDate: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
});

export const contactEnquirySchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Please enter your name.')
    .max(100, 'Name is too long.'),
  customerEmail: z.string().trim().email('Please enter a valid email address.'),
  subject: z
    .string()
    .trim()
    .min(3, 'Please include a brief subject.')
    .max(140, 'Subject must be 140 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please enter a message of at least 10 characters.')
    .max(2500, 'Message must be 2500 characters or fewer.'),
  // Honeypot spam protection field — legitimate visitors never fill this
  companyWebsite: z.string().max(0).optional().default(''),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters.').max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens only.'),
  description: z.string().trim().max(300).optional().or(z.literal('')),
  display_order: z.number().int().min(0).max(9999),
  is_active: z.boolean(),
});

export const artworkBaseSchema = z.object({
  title: z.string().trim().min(1, 'Please enter an artwork title.').max(140),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug must be at least 2 characters.')
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must use lowercase letters, numbers, and hyphens.'),
  description: z.string().trim().max(3000).optional().or(z.literal('')),
  category_id: z.string().uuid().nullable().optional(),
  artwork_type: z.enum(['physical', 'digital', 'both', 'needs_artist_confirmation']),
  medium: z.string().trim().max(120).optional().or(z.literal('')),
  dimensions: z.string().trim().max(120).optional().or(z.literal('')),
  price: z
    .union([z.number().nonnegative().max(10000000), z.nan(), z.null()])
    .optional()
    .transform((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : null)),
  price_on_request: z.boolean(),
  availability: z.enum([
    'available',
    'reserved',
    'sold',
    'commission_only',
    'needs_confirmation',
  ]),
  frame_style: z.enum(['classic_espresso', 'soft_terracotta', 'botanical_sage']),
  artist_credit: z.string().trim().max(120).optional().or(z.literal('')),
  alt_text: z.string().trim().max(300).optional().or(z.literal('')),
  restoration_notes: z.string().trim().max(4000).optional().or(z.literal('')),
  restoration_approved: z.boolean().optional(),
  is_published: z.boolean(),
  show_on_homepage: z.boolean(),
  featured_order: z.number().int().min(0).max(9999).optional(),
  homepage_order: z.number().int().min(0).max(9999),
  gallery_order: z.number().int().min(0).max(9999),
});

export const artworkPublishValidationSchema = artworkBaseSchema.superRefine((val, ctx) => {
  if (!val.is_published) return;
  if (val.title.toLowerCase().startsWith('draft —') || val.title.trim().length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Please provide an authentic title before publishing this artwork.',
      path: ['title'],
    });
  }
  if (val.artwork_type === 'needs_artist_confirmation') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Confirm physical or digital artwork format before publishing.',
      path: ['artwork_type'],
    });
  }
  if (val.availability === 'needs_confirmation') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Confirm artwork availability before publishing.',
      path: ['availability'],
    });
  }
  if (!val.alt_text || val.alt_text.trim().length < 5) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Please provide descriptive alt text before publishing.',
      path: ['alt_text'],
    });
  }
  if (!val.medium || val.medium.trim().length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Please specify the artistic medium before publishing.',
      path: ['medium'],
    });
  }
  if (!val.price_on_request && (val.price === null || val.price === undefined)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Provide a price or enable "Price on request" before publishing.',
      path: ['price'],
    });
  }
});

export const studioCopySchema = z.object({
  hero_eyebrow: z.string().trim().min(2).max(80),
  hero_headline: z.string().trim().min(4).max(160),
  hero_subheadline: z.string().trim().min(10).max(360),
  about_heading: z.string().trim().min(4).max(140),
  about_body: z.string().trim().min(20).max(4000),
  commission_heading: z.string().trim().min(4).max(140),
  commission_body: z.string().trim().min(20).max(2000),
  commission_lead_time: z.string().trim().min(2).max(160),
  contact_heading: z.string().trim().min(4).max(140),
  contact_subheading: z.string().trim().min(10).max(360),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
});
