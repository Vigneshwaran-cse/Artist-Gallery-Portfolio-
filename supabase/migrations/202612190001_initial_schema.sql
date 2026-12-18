-- ============================================================================
-- ATELIER NOIRE STUDIO — 0001 INITIAL SCHEMA
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Profiles (Customer & Artist basic identity)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. User Roles (Protected role assignment — never editable by end users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'artist_admin')) DEFAULT 'customer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. Categories (Dynamic, artist-managed gallery categories)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. Artworks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.artworks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  artwork_type TEXT NOT NULL CHECK (artwork_type IN ('physical', 'digital', 'both')) DEFAULT 'physical',
  medium TEXT,
  dimensions TEXT,
  price NUMERIC(12, 2) CHECK (price IS NULL OR price >= 0),
  price_on_request BOOLEAN NOT NULL DEFAULT false,
  availability TEXT NOT NULL CHECK (availability IN ('available', 'reserved', 'sold', 'commission_only')) DEFAULT 'available',
  original_image_path TEXT NOT NULL,
  preview_image_path TEXT,
  source_filename TEXT,
  source_hash TEXT UNIQUE,
  image_width INTEGER CHECK (image_width IS NULL OR image_width > 0),
  image_height INTEGER CHECK (image_height IS NULL OR image_height > 0),
  frame_style TEXT NOT NULL CHECK (frame_style IN ('classic_espresso', 'soft_terracotta', 'botanical_sage')) DEFAULT 'classic_espresso',
  artist_credit TEXT,
  alt_text TEXT,
  metadata_complete BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  show_on_homepage BOOLEAN NOT NULL DEFAULT false,
  homepage_order INTEGER NOT NULL DEFAULT 0,
  gallery_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. Artwork Additional Images
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.artwork_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id UUID NOT NULL REFERENCES public.artworks(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. Order Requests (Version 1 ends at request & artist confirmation; no payment)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artwork_id UUID NOT NULL REFERENCES public.artworks(id) ON DELETE RESTRICT,
  artwork_title_snapshot TEXT NOT NULL,
  customer_name_snapshot TEXT NOT NULL,
  customer_email_snapshot TEXT NOT NULL,
  shipping_city_country TEXT,
  requested_delivery_type TEXT NOT NULL CHECK (requested_delivery_type IN ('physical', 'digital')),
  customer_note TEXT,
  status TEXT NOT NULL CHECK (status IN ('New', 'Reviewing', 'Accepted', 'Declined', 'Completed', 'Cancelled')) DEFAULT 'New',
  artist_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. Commission Requests
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.commission_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artwork_type TEXT NOT NULL CHECK (artwork_type IN ('physical', 'digital', 'both')),
  preferred_size TEXT NOT NULL,
  medium TEXT NOT NULL,
  budget NUMERIC(12, 2) CHECK (budget IS NULL OR budget >= 0),
  description TEXT NOT NULL,
  reference_image_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  requested_date DATE,
  quotation NUMERIC(12, 2) CHECK (quotation IS NULL OR quotation >= 0),
  artist_note TEXT,
  status TEXT NOT NULL CHECK (status IN ('New', 'Reviewing', 'Quoted', 'Accepted', 'In Progress', 'Completed', 'Declined', 'Cancelled')) DEFAULT 'New',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. General Contact Enquiries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('New', 'Read', 'Replied', 'Archived')) DEFAULT 'New',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. Editable Website Content (Admin-managed studio copy)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_content (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_categories_active_order ON public.categories (is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_artworks_published_homepage ON public.artworks (is_published, show_on_homepage, homepage_order);
CREATE INDEX IF NOT EXISTS idx_artworks_published_gallery ON public.artworks (is_published, gallery_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_artworks_category ON public.artworks (category_id);
CREATE INDEX IF NOT EXISTS idx_artwork_images_artwork ON public.artwork_images (artwork_id, display_order);
CREATE INDEX IF NOT EXISTS idx_order_requests_customer ON public.order_requests (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_requests_status ON public.order_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_commission_requests_customer ON public.commission_requests (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_commission_requests_status ON public.commission_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_enquiries_status ON public.contact_enquiries (status, created_at DESC);

-- ----------------------------------------------------------------------------
-- Triggers
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_artworks_updated_at ON public.artworks;
CREATE TRIGGER trg_artworks_updated_at
  BEFORE UPDATE ON public.artworks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_order_requests_updated_at ON public.order_requests;
CREATE TRIGGER trg_order_requests_updated_at
  BEFORE UPDATE ON public.order_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_commission_requests_updated_at ON public.commission_requests;
CREATE TRIGGER trg_commission_requests_updated_at
  BEFORE UPDATE ON public.commission_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision customer profile & customer role on user signup.
-- Customer registration NEVER assigns artist_admin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, email)
  VALUES (
    NEW.id,
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), ''),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        display_name = COALESCE(EXCLUDED.display_name, public.profiles.display_name);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Ensure order requests can only target published, available/commissionable artworks
CREATE OR REPLACE FUNCTION public.enforce_order_request_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_artwork RECORD;
BEGIN
  SELECT id, title, is_published, availability
  INTO v_artwork
  FROM public.artworks
  WHERE id = NEW.artwork_id;

  IF NOT FOUND OR v_artwork.is_published IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'The selected artwork is not publicly available for order requests.';
  END IF;

  IF v_artwork.availability IN ('sold', 'reserved') THEN
    RAISE EXCEPTION 'This artwork is currently % and cannot accept new order requests.', v_artwork.availability;
  END IF;

  NEW.artwork_title_snapshot := v_artwork.title;
  NEW.status := 'New';
  NEW.artist_note := NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_request_integrity ON public.order_requests;
CREATE TRIGGER trg_order_request_integrity
  BEFORE INSERT ON public.order_requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_order_request_integrity();
