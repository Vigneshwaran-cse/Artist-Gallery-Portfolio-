-- ============================================================================
-- ATELIER NOIRE STUDIO — 0009 FIX admin_list_artworks() ORDER BY ON RECORD
-- Fixes SQLSTATE 42883 ("operator does not exist: record ->> unknown") introduced
-- in 202612190006 where ORDER BY used JSONB `->>` on SQL record alias row_data.
-- ============================================================================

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

  SELECT COALESCE(
    jsonb_agg(
      row_data
      ORDER BY
        CASE WHEN row_data.show_on_homepage AND row_data.featured_order > 0 THEN 0 ELSE 1 END ASC,
        NULLIF(row_data.featured_order, 0) ASC NULLS LAST,
        row_data.gallery_order ASC,
        row_data.created_at DESC
    ),
    '[]'::jsonb
  )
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
      a.featured_order,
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
