-- ============================================================================
-- ATELIER NOIRE STUDIO — 0005 CATALOGUE METADATA, IMAGE ROLES & ADMIN PROTECTION
-- ============================================================================

-- 1. Drop legacy inline check constraints on artworks.artwork_type & availability safely
DO $$
DECLARE
  v_con RECORD;
BEGIN
  FOR v_con IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.artworks'::regclass
      AND contype = 'c'
      AND (
        pg_get_constraintdef(oid) ILIKE '%artwork_type%'
        OR pg_get_constraintdef(oid) ILIKE '%availability%'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.artworks DROP CONSTRAINT IF EXISTS %I', v_con.conname);
  END LOOP;
END $$;

-- 2. Extend artworks schema while preserving existing columns & data
ALTER TABLE public.artworks
  ALTER COLUMN original_image_path DROP NOT NULL,
  ALTER COLUMN artwork_type SET DEFAULT 'needs_artist_confirmation',
  ALTER COLUMN availability SET DEFAULT 'needs_confirmation',
  ADD COLUMN IF NOT EXISTS artwork_number INTEGER UNIQUE,
  ADD COLUMN IF NOT EXISTS restoration_notes TEXT,
  ADD COLUMN IF NOT EXISTS original_filename TEXT,
  ADD COLUMN IF NOT EXISTS restored_filename TEXT,
  ADD COLUMN IF NOT EXISTS missing_information JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS frame_recommendation TEXT,
  ADD COLUMN IF NOT EXISTS restoration_approved BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS homepage_recommended BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS homepage_recommended_order INTEGER,
  ADD COLUMN IF NOT EXISTS match_status TEXT NOT NULL DEFAULT 'manual_upload';

ALTER TABLE public.artworks
  DROP CONSTRAINT IF EXISTS chk_artworks_type,
  ADD CONSTRAINT chk_artworks_type
    CHECK (artwork_type IN ('physical', 'digital', 'both', 'needs_artist_confirmation')),
  DROP CONSTRAINT IF EXISTS chk_artworks_availability,
  ADD CONSTRAINT chk_artworks_availability
    CHECK (availability IN ('available', 'reserved', 'sold', 'commission_only', 'needs_confirmation')),
  DROP CONSTRAINT IF EXISTS chk_artworks_match_status,
  ADD CONSTRAINT chk_artworks_match_status
    CHECK (match_status IN ('matched_both', 'restored_only_missing_original', 'missing_images', 'manual_upload')),
  DROP CONSTRAINT IF EXISTS chk_published_artwork_ready,
  ADD CONSTRAINT chk_published_artwork_ready
    CHECK (
      NOT is_published
      OR (
        COALESCE(original_image_path, preview_image_path) IS NOT NULL
        AND availability <> 'needs_confirmation'
        AND artwork_type <> 'needs_artist_confirmation'
      )
    ),
  DROP CONSTRAINT IF EXISTS chk_homepage_requires_published,
  ADD CONSTRAINT chk_homepage_requires_published
    CHECK (NOT show_on_homepage OR is_published);

-- 3. Extend artwork_images to track image roles ('original', 'restored', 'detail')
ALTER TABLE public.artwork_images
  ADD COLUMN IF NOT EXISTS image_role TEXT NOT NULL DEFAULT 'detail',
  ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS source_filename TEXT,
  ADD COLUMN IF NOT EXISTS source_hash TEXT;

ALTER TABLE public.artwork_images
  DROP CONSTRAINT IF EXISTS chk_artwork_images_role,
  ADD CONSTRAINT chk_artwork_images_role
    CHECK (image_role IN ('original', 'restored', 'detail'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_artwork_images_role_hash
  ON public.artwork_images (artwork_id, image_role, source_hash)
  WHERE source_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_artworks_artwork_number
  ON public.artworks (artwork_number);

-- 4. Update order integrity trigger to block 'needs_confirmation' items as well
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

  IF v_artwork.availability IN ('sold', 'reserved', 'needs_confirmation') THEN
    RAISE EXCEPTION 'This artwork is currently % and cannot accept new order requests.', v_artwork.availability;
  END IF;

  NEW.artwork_title_snapshot := v_artwork.title;
  NEW.status := 'New';
  NEW.artist_note := NULL;
  RETURN NEW;
END;
$$;

-- 5. Column-level security: never expose internal filenames, restoration notes, or missing_information to visitors
REVOKE SELECT ON public.artworks FROM anon, authenticated;
GRANT SELECT (
  id,
  artwork_number,
  title,
  slug,
  description,
  category_id,
  artwork_type,
  medium,
  dimensions,
  price,
  price_on_request,
  availability,
  original_image_path,
  preview_image_path,
  image_width,
  image_height,
  frame_style,
  artist_credit,
  alt_text,
  metadata_complete,
  is_published,
  show_on_homepage,
  homepage_order,
  gallery_order,
  restoration_approved,
  created_by,
  created_at,
  updated_at
) ON public.artworks TO anon, authenticated;

REVOKE SELECT ON public.artwork_images FROM anon, authenticated;
GRANT SELECT (
  id,
  artwork_id,
  storage_path,
  alt_text,
  display_order,
  image_role,
  is_approved,
  created_at
) ON public.artwork_images TO anon, authenticated;

-- 6. Admin RPCs for reading & bulk-updating full artwork records (strictly guarded by is_artist_admin())
CREATE OR REPLACE FUNCTION public.admin_list_artworks()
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

  SELECT COALESCE(jsonb_agg(row_data ORDER BY gallery_order ASC, created_at DESC), '[]'::jsonb)
  INTO v_result
  FROM (
    SELECT
      a.id,
      a.artwork_number,
      a.title,
      a.slug,
      a.description,
      a.category_id,
      a.artwork_type,
      a.medium,
      a.dimensions,
      a.price,
      a.price_on_request,
      a.availability,
      a.original_image_path,
      a.preview_image_path,
      a.source_filename,
      a.source_hash,
      a.image_width,
      a.image_height,
      a.frame_style,
      a.frame_recommendation,
      a.artist_credit,
      a.alt_text,
      a.restoration_notes,
      a.original_filename,
      a.restored_filename,
      a.missing_information,
      a.restoration_approved,
      a.homepage_recommended,
      a.homepage_recommended_order,
      a.match_status,
      a.metadata_complete,
      a.is_published,
      a.show_on_homepage,
      a.homepage_order,
      a.gallery_order,
      a.created_by,
      a.created_at,
      a.updated_at,
      CASE
        WHEN c.id IS NOT NULL THEN jsonb_build_object(
          'id', c.id,
          'name', c.name,
          'slug', c.slug,
          'description', c.description,
          'display_order', c.display_order,
          'is_active', c.is_active,
          'created_at', c.created_at
        )
        ELSE NULL
      END AS category,
      COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', ai.id,
              'artwork_id', ai.artwork_id,
              'storage_path', ai.storage_path,
              'alt_text', ai.alt_text,
              'display_order', ai.display_order,
              'image_role', ai.image_role,
              'is_approved', ai.is_approved,
              'source_filename', ai.source_filename,
              'created_at', ai.created_at
            )
            ORDER BY ai.display_order ASC
          )
          FROM public.artwork_images ai
          WHERE ai.artwork_id = a.id
        ),
        '[]'::jsonb
      ) AS additional_images
    FROM public.artworks a
    LEFT JOIN public.categories c ON c.id = a.category_id
  ) row_data;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_artworks() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_artworks() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_artwork(p_id UUID)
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

  SELECT jsonb_build_object(
    'id', a.id,
    'artwork_number', a.artwork_number,
    'title', a.title,
    'slug', a.slug,
    'description', a.description,
    'category_id', a.category_id,
    'artwork_type', a.artwork_type,
    'medium', a.medium,
    'dimensions', a.dimensions,
    'price', a.price,
    'price_on_request', a.price_on_request,
    'availability', a.availability,
    'original_image_path', a.original_image_path,
    'preview_image_path', a.preview_image_path,
    'source_filename', a.source_filename,
    'source_hash', a.source_hash,
    'image_width', a.image_width,
    'image_height', a.image_height,
    'frame_style', a.frame_style,
    'frame_recommendation', a.frame_recommendation,
    'artist_credit', a.artist_credit,
    'alt_text', a.alt_text,
    'restoration_notes', a.restoration_notes,
    'original_filename', a.original_filename,
    'restored_filename', a.restored_filename,
    'missing_information', a.missing_information,
    'restoration_approved', a.restoration_approved,
    'homepage_recommended', a.homepage_recommended,
    'homepage_recommended_order', a.homepage_recommended_order,
    'match_status', a.match_status,
    'metadata_complete', a.metadata_complete,
    'is_published', a.is_published,
    'show_on_homepage', a.show_on_homepage,
    'homepage_order', a.homepage_order,
    'gallery_order', a.gallery_order,
    'created_by', a.created_by,
    'created_at', a.created_at,
    'updated_at', a.updated_at,
    'category',
      CASE
        WHEN c.id IS NOT NULL THEN jsonb_build_object(
          'id', c.id,
          'name', c.name,
          'slug', c.slug,
          'description', c.description,
          'display_order', c.display_order,
          'is_active', c.is_active,
          'created_at', c.created_at
        )
        ELSE NULL
      END,
    'additional_images',
      COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', ai.id,
              'artwork_id', ai.artwork_id,
              'storage_path', ai.storage_path,
              'alt_text', ai.alt_text,
              'display_order', ai.display_order,
              'image_role', ai.image_role,
              'is_approved', ai.is_approved,
              'source_filename', ai.source_filename,
              'created_at', ai.created_at
            )
            ORDER BY ai.display_order ASC
          )
          FROM public.artwork_images ai
          WHERE ai.artwork_id = a.id
        ),
        '[]'::jsonb
      )
  )
  INTO v_result
  FROM public.artworks a
  LEFT JOIN public.categories c ON c.id = a.category_id
  WHERE a.id = p_id;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_artwork(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_artwork(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_bulk_update_artworks(
  p_ids UUID[],
  p_updates JSONB
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF NOT public.is_artist_admin() THEN
    RAISE EXCEPTION 'Forbidden: artist administrator access required.';
  END IF;

  UPDATE public.artworks
  SET
    category_id = CASE WHEN p_updates ? 'category_id' THEN NULLIF(p_updates ->> 'category_id', '')::uuid ELSE category_id END,
    artwork_type = CASE WHEN p_updates ? 'artwork_type' THEN p_updates ->> 'artwork_type' ELSE artwork_type END,
    medium = CASE WHEN p_updates ? 'medium' THEN NULLIF(p_updates ->> 'medium', '') ELSE medium END,
    availability = CASE WHEN p_updates ? 'availability' THEN p_updates ->> 'availability' ELSE availability END,
    frame_style = CASE WHEN p_updates ? 'frame_style' THEN p_updates ->> 'frame_style' ELSE frame_style END,
    price_on_request = CASE WHEN p_updates ? 'price_on_request' THEN (p_updates ->> 'price_on_request')::boolean ELSE price_on_request END,
    restoration_approved = CASE WHEN p_updates ? 'restoration_approved' THEN (p_updates ->> 'restoration_approved')::boolean ELSE restoration_approved END,
    metadata_complete = CASE WHEN p_updates ? 'metadata_complete' THEN (p_updates ->> 'metadata_complete')::boolean ELSE metadata_complete END,
    is_published = CASE WHEN p_updates ? 'is_published' THEN (p_updates ->> 'is_published')::boolean ELSE is_published END,
    show_on_homepage = CASE
      WHEN p_updates ? 'is_published' AND NOT (p_updates ->> 'is_published')::boolean THEN false
      WHEN p_updates ? 'show_on_homepage' THEN (p_updates ->> 'show_on_homepage')::boolean
      ELSE show_on_homepage
    END,
    updated_at = NOW()
  WHERE id = ANY(p_ids);

  GET DIAGNOSTICS v_count = ROW_COUNT;

  IF p_updates ? 'restoration_approved' AND (p_updates ->> 'restoration_approved')::boolean THEN
    UPDATE public.artwork_images
    SET is_approved = true
    WHERE artwork_id = ANY(p_ids) AND image_role = 'restored';
  END IF;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_bulk_update_artworks(UUID[], JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_bulk_update_artworks(UUID[], JSONB) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_check_duplicate_hash(p_hash TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row JSONB;
BEGIN
  IF NOT public.is_artist_admin() THEN
    RAISE EXCEPTION 'Forbidden: artist administrator access required.';
  END IF;

  SELECT jsonb_build_object('id', id, 'title', title, 'slug', slug)
  INTO v_row
  FROM public.artworks
  WHERE source_hash = p_hash
  LIMIT 1;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_check_duplicate_hash(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_check_duplicate_hash(TEXT) TO authenticated;
