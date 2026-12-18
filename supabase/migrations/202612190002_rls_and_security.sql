-- ============================================================================
-- ATELIER NOIRE STUDIO — 0002 RLS, ROLE SECURITY & ADMIN RPCs
-- ============================================================================

-- Helper: Server-verified artist administrator check
CREATE OR REPLACE FUNCTION public.is_artist_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'artist_admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_artist_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_artist_admin() TO anon, authenticated;

-- Explicit secure admin provisioning function (service_role / postgres SQL editor only)
CREATE OR REPLACE FUNCTION public.promote_user_to_artist_admin(target_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE LOWER(email) = LOWER(TRIM(target_email))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No authenticated account found with email %', target_email;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'artist_admin')
  ON CONFLICT (user_id) DO UPDATE SET role = 'artist_admin';
END;
$$;

REVOKE ALL ON FUNCTION public.promote_user_to_artist_admin(TEXT) FROM PUBLIC, anon, authenticated;

-- Enable Row Level Security on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artworks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artwork_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- PROFILES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Customers read own profile" ON public.profiles;
CREATE POLICY "Customers read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_artist_admin());

DROP POLICY IF EXISTS "Customers update own profile" ON public.profiles;
CREATE POLICY "Customers update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Prevent users from tampering with their email or id in profiles
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, avatar_url, updated_at) ON public.profiles TO authenticated;

-- ----------------------------------------------------------------------------
-- USER ROLES POLICIES (Strict anti-privilege-escalation)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users read own role" ON public.user_roles;
CREATE POLICY "Users read own role"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
-- Intentionally NO INSERT/UPDATE/DELETE policies for anon or authenticated users.

-- ----------------------------------------------------------------------------
-- CATEGORIES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_artist_admin());

DROP POLICY IF EXISTS "Artist manages categories" ON public.categories;
CREATE POLICY "Artist manages categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_artist_admin())
  WITH CHECK (public.is_artist_admin());

-- ----------------------------------------------------------------------------
-- ARTWORKS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published artworks" ON public.artworks;
CREATE POLICY "Public read published artworks"
  ON public.artworks FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_artist_admin());

DROP POLICY IF EXISTS "Artist manages artworks" ON public.artworks;
CREATE POLICY "Artist manages artworks"
  ON public.artworks FOR ALL
  TO authenticated
  USING (public.is_artist_admin())
  WITH CHECK (public.is_artist_admin());

-- ----------------------------------------------------------------------------
-- ARTWORK IMAGES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published artwork images" ON public.artwork_images;
CREATE POLICY "Public read published artwork images"
  ON public.artwork_images FOR SELECT
  TO anon, authenticated
  USING (
    public.is_artist_admin()
    OR EXISTS (
      SELECT 1 FROM public.artworks a
      WHERE a.id = artwork_images.artwork_id AND a.is_published = true
    )
  );

DROP POLICY IF EXISTS "Artist manages artwork images" ON public.artwork_images;
CREATE POLICY "Artist manages artwork images"
  ON public.artwork_images FOR ALL
  TO authenticated
  USING (public.is_artist_admin())
  WITH CHECK (public.is_artist_admin());

-- ----------------------------------------------------------------------------
-- ORDER REQUESTS POLICIES & COLUMN-LEVEL PROTECTION
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Customers read own order requests" ON public.order_requests;
CREATE POLICY "Customers read own order requests"
  ON public.order_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = customer_id OR public.is_artist_admin());

DROP POLICY IF EXISTS "Customers create own order requests" ON public.order_requests;
CREATE POLICY "Customers create own order requests"
  ON public.order_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = customer_id
    AND status = 'New'
    AND artist_note IS NULL
  );

DROP POLICY IF EXISTS "Artist updates order requests" ON public.order_requests;
CREATE POLICY "Artist updates order requests"
  ON public.order_requests FOR UPDATE
  TO authenticated
  USING (public.is_artist_admin())
  WITH CHECK (public.is_artist_admin());

-- Protect private artist_note column from direct customer PostgREST queries
REVOKE SELECT ON public.order_requests FROM anon, authenticated;
GRANT SELECT (
  id,
  customer_id,
  artwork_id,
  artwork_title_snapshot,
  customer_name_snapshot,
  customer_email_snapshot,
  shipping_city_country,
  requested_delivery_type,
  customer_note,
  status,
  created_at,
  updated_at
) ON public.order_requests TO authenticated;

-- ----------------------------------------------------------------------------
-- COMMISSION REQUESTS POLICIES & COLUMN-LEVEL PROTECTION
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Customers read own commission requests" ON public.commission_requests;
CREATE POLICY "Customers read own commission requests"
  ON public.commission_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = customer_id OR public.is_artist_admin());

DROP POLICY IF EXISTS "Customers create own commission requests" ON public.commission_requests;
CREATE POLICY "Customers create own commission requests"
  ON public.commission_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = customer_id
    AND status = 'New'
    AND quotation IS NULL
    AND artist_note IS NULL
  );

DROP POLICY IF EXISTS "Artist updates commission requests" ON public.commission_requests;
CREATE POLICY "Artist updates commission requests"
  ON public.commission_requests FOR UPDATE
  TO authenticated
  USING (public.is_artist_admin())
  WITH CHECK (public.is_artist_admin());

REVOKE SELECT ON public.commission_requests FROM anon, authenticated;
GRANT SELECT (
  id,
  customer_id,
  artwork_type,
  preferred_size,
  medium,
  budget,
  description,
  reference_image_paths,
  requested_date,
  quotation,
  status,
  created_at,
  updated_at
) ON public.commission_requests TO authenticated;

-- ----------------------------------------------------------------------------
-- CONTACT ENQUIRIES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can submit contact enquiry" ON public.contact_enquiries;
CREATE POLICY "Anyone can submit contact enquiry"
  ON public.contact_enquiries FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'New');

DROP POLICY IF EXISTS "Artist reads and updates contact enquiries" ON public.contact_enquiries;
CREATE POLICY "Artist reads and updates contact enquiries"
  ON public.contact_enquiries FOR SELECT
  TO authenticated
  USING (public.is_artist_admin());

DROP POLICY IF EXISTS "Artist updates contact enquiries" ON public.contact_enquiries;
CREATE POLICY "Artist updates contact enquiries"
  ON public.contact_enquiries FOR UPDATE
  TO authenticated
  USING (public.is_artist_admin())
  WITH CHECK (public.is_artist_admin());

-- ----------------------------------------------------------------------------
-- SITE CONTENT POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public reads site content" ON public.site_content;
CREATE POLICY "Public reads site content"
  ON public.site_content FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Artist manages site content" ON public.site_content;
CREATE POLICY "Artist manages site content"
  ON public.site_content FOR ALL
  TO authenticated
  USING (public.is_artist_admin())
  WITH CHECK (public.is_artist_admin());

-- ----------------------------------------------------------------------------
-- ADMIN RPCs (Including private artist_note, strictly verified by is_artist_admin())
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_list_order_requests()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.is_artist_admin() THEN
    RAISE EXCEPTION 'Forbidden: artist administrator access required.';
  END IF;

  SELECT COALESCE(jsonb_agg(row_data ORDER BY created_at DESC), '[]'::jsonb)
  INTO v_result
  FROM (
    SELECT
      o.id,
      o.customer_id,
      o.artwork_id,
      o.artwork_title_snapshot,
      o.customer_name_snapshot,
      o.customer_email_snapshot,
      o.shipping_city_country,
      o.requested_delivery_type,
      o.customer_note,
      o.status,
      o.artist_note,
      o.created_at,
      o.updated_at,
      jsonb_build_object(
        'id', a.id,
        'slug', a.slug,
        'original_image_path', a.original_image_path,
        'preview_image_path', a.preview_image_path,
        'availability', a.availability,
        'price', a.price,
        'price_on_request', a.price_on_request
      ) AS artwork
    FROM public.order_requests o
    LEFT JOIN public.artworks a ON a.id = o.artwork_id
  ) row_data;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_order_requests() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_order_requests() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_order_request(
  p_order_id UUID,
  p_status TEXT,
  p_artist_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated JSONB;
BEGIN
  IF NOT public.is_artist_admin() THEN
    RAISE EXCEPTION 'Forbidden: artist administrator access required.';
  END IF;

  UPDATE public.order_requests
  SET status = p_status,
      artist_note = p_artist_note,
      updated_at = NOW()
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order request not found.';
  END IF;

  SELECT jsonb_build_object(
    'id', o.id,
    'customer_id', o.customer_id,
    'artwork_id', o.artwork_id,
    'artwork_title_snapshot', o.artwork_title_snapshot,
    'customer_name_snapshot', o.customer_name_snapshot,
    'customer_email_snapshot', o.customer_email_snapshot,
    'shipping_city_country', o.shipping_city_country,
    'requested_delivery_type', o.requested_delivery_type,
    'customer_note', o.customer_note,
    'status', o.status,
    'artist_note', o.artist_note,
    'created_at', o.created_at,
    'updated_at', o.updated_at
  )
  INTO v_updated
  FROM public.order_requests o
  WHERE o.id = p_order_id;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order_request(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_order_request(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_commission_requests()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.is_artist_admin() THEN
    RAISE EXCEPTION 'Forbidden: artist administrator access required.';
  END IF;

  SELECT COALESCE(jsonb_agg(row_data ORDER BY created_at DESC), '[]'::jsonb)
  INTO v_result
  FROM (
    SELECT
      c.id,
      c.customer_id,
      c.artwork_type,
      c.preferred_size,
      c.medium,
      c.budget,
      c.description,
      c.reference_image_paths,
      c.requested_date,
      c.quotation,
      c.artist_note,
      c.status,
      c.created_at,
      c.updated_at,
      jsonb_build_object(
        'id', p.id,
        'display_name', p.display_name,
        'email', p.email
      ) AS customer
    FROM public.commission_requests c
    LEFT JOIN public.profiles p ON p.id = c.customer_id
  ) row_data;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_commission_requests() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_commission_requests() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_commission_request(
  p_commission_id UUID,
  p_status TEXT,
  p_quotation NUMERIC DEFAULT NULL,
  p_artist_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated JSONB;
BEGIN
  IF NOT public.is_artist_admin() THEN
    RAISE EXCEPTION 'Forbidden: artist administrator access required.';
  END IF;

  UPDATE public.commission_requests
  SET status = p_status,
      quotation = p_quotation,
      artist_note = p_artist_note,
      updated_at = NOW()
  WHERE id = p_commission_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Commission request not found.';
  END IF;

  SELECT jsonb_build_object(
    'id', c.id,
    'customer_id', c.customer_id,
    'artwork_type', c.artwork_type,
    'preferred_size', c.preferred_size,
    'medium', c.medium,
    'budget', c.budget,
    'description', c.description,
    'reference_image_paths', c.reference_image_paths,
    'requested_date', c.requested_date,
    'quotation', c.quotation,
    'artist_note', c.artist_note,
    'status', c.status,
    'created_at', c.created_at,
    'updated_at', c.updated_at
  )
  INTO v_updated
  FROM public.commission_requests c
  WHERE c.id = p_commission_id;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_commission_request(UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_commission_request(UUID, TEXT, NUMERIC, TEXT) TO authenticated;
