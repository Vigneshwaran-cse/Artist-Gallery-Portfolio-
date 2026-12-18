-- ============================================================================
-- ATELIER NOIRE — 0006 ARTWORK PRIORITY, FEATURED_ORDER, NATURAL CATEGORIES & COPY
-- Preserves all artwork records, images, RLS, auth, and request workflows.
-- ============================================================================

-- 1. Add explicit featured_order column and expose it on public & admin artwork queries
ALTER TABLE public.artworks
  ADD COLUMN IF NOT EXISTS featured_order INTEGER NOT NULL DEFAULT 0;

GRANT SELECT (featured_order) ON public.artworks TO anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_artworks_featured_order
  ON public.artworks (is_published, show_on_homepage, featured_order, homepage_order);

-- Update admin RPCs to include & update featured_order cleanly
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
        CASE WHEN (row_data ->> 'show_on_homepage')::boolean AND (row_data ->> 'featured_order')::integer > 0 THEN 0 ELSE 1 END ASC,
        NULLIF((row_data ->> 'featured_order')::integer, 0) ASC NULLS LAST,
        (row_data ->> 'gallery_order')::integer ASC,
        (row_data ->> 'created_at') DESC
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
    'featured_order', a.featured_order,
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
    featured_order = CASE
      WHEN p_updates ? 'featured_order' THEN (p_updates ->> 'featured_order')::integer
      WHEN p_updates ? 'homepage_order' THEN (p_updates ->> 'homepage_order')::integer
      ELSE featured_order
    END,
    homepage_order = CASE
      WHEN p_updates ? 'featured_order' THEN (p_updates ->> 'featured_order')::integer
      WHEN p_updates ? 'homepage_order' THEN (p_updates ->> 'homepage_order')::integer
      ELSE homepage_order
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

-- 2. Upsert approachable, natural categories matching ordinary customer language
INSERT INTO public.categories (name, slug, description, display_order, is_active)
VALUES
  (
    'Animal Drawings',
    'animals-and-wildlife',
    'Expressive animal drawings full of life, warmth, and character.',
    1,
    true
  ),
  (
    'Favourite Characters & Illustrations',
    'illustrations-and-creative-studies',
    'Imaginary characters, vivid illustrations, and handmade drawings.',
    2,
    true
  ),
  (
    'Pencil Portraits',
    'portraits-and-people',
    'Handmade pencil portraits, expressive eyes, and personal moments.',
    3,
    true
  ),
  (
    'Flowers & Nature',
    'nature-and-botanicals',
    'Handmade flower drawings in bright colour, soft pencil, and ink.',
    4,
    true
  ),
  (
    'Patterns & Decorative Art',
    'mandalas-and-decorative-art',
    'Detailed hand-drawn mandalas, birds, and celebratory art.',
    5,
    true
  ),
  (
    'Beautiful Moments & Scenery',
    'landscapes-and-scenery',
    'Glowing night skies, landscapes, and peaceful scenes on paper.',
    6,
    true
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order,
  is_active = true;

-- 3. Map imported artworks to clean categories and approachable, plain-language descriptions
UPDATE public.artworks
SET
  category_id = CASE
    WHEN artwork_number IN (1, 6, 25) THEN (SELECT id FROM public.categories WHERE slug = 'animals-and-wildlife')
    WHEN artwork_number IN (2, 5, 12, 27) THEN (SELECT id FROM public.categories WHERE slug = 'illustrations-and-creative-studies')
    WHEN artwork_number IN (7, 14, 28) THEN (SELECT id FROM public.categories WHERE slug = 'portraits-and-people')
    WHEN artwork_number IN (3, 10, 11, 13, 15, 16, 17, 18, 20, 23, 26) THEN (SELECT id FROM public.categories WHERE slug = 'nature-and-botanicals')
    WHEN artwork_number IN (9, 19, 24) THEN (SELECT id FROM public.categories WHERE slug = 'mandalas-and-decorative-art')
    WHEN artwork_number IN (8) THEN (SELECT id FROM public.categories WHERE slug = 'landscapes-and-scenery')
    ELSE category_id
  END,
  description = CASE artwork_number
    WHEN 1 THEN 'A rearing horse drawn in soft black pencil with misty shading around its flowing mane and strong silhouette.'
    WHEN 2 THEN 'A hand-shaded diamond drawing capturing sparkling light, crisp facets, and quiet brilliance on paper.'
    WHEN 3 THEN 'Four bright red tulips in bloom above fresh green leaves, drawn with rich colour and clean shading.'
    WHEN 5 THEN 'A lively anime character portrait bursting with warmth, bright colours, and carefree energy against a blue sky.'
    WHEN 6 THEN 'A soft pencil portrait of a sweet young puppy with warm, attentive eyes and velvety ears.'
    WHEN 7 THEN 'A gentle pencil portrait of a young woman with long hair and a calm, timeless expression.'
    WHEN 8 THEN 'A glowing night sky filled with swirling yellow stars over a peaceful village and field of flowers.'
    WHEN 9 THEN 'A finely detailed peacock set inside an ornate blue pattern filled with swirling feather motifs.'
    WHEN 10 THEN 'Half a golden sunflower meeting clean hand-drawn lines and leafy branches on crisp white paper.'
    WHEN 11 THEN 'Delicate red flowers and leaves arranged in a balanced circular wreath on crisp white paper.'
    WHEN 12 THEN 'A classic blue-ink drawing of an ornate street lantern with charming vintage detail.'
    WHEN 13 THEN 'Vibrant red lotus flowers and buds glowing against a deeply shaded dark background.'
    WHEN 14 THEN 'An expressive close-up of a human eye drawn in blue ballpoint pen with delicate lashes and depth.'
    WHEN 15 THEN 'A single blue lotus blossom shaded smoothly with layered ink strokes on a slender stem.'
    WHEN 16 THEN 'A flowing blue-ink lily with graceful curling petals and fine pen hatching.'
    WHEN 17 THEN 'An airy pencil arrangement of open flowers, leaves, and gentle ornamental swirls.'
    WHEN 18 THEN 'A minimal pencil drawing of a single tulip bud with curving leaves and soft shading.'
    WHEN 19 THEN 'A joyful watercolour and ink celebration piece bordered with bright pastel washes and layered petals.'
    WHEN 20 THEN 'Two detailed roses drawn in pencil along a shared leafy stem with soft petals and buds.'
    WHEN 23 THEN 'Bright purple and pink lilies blooming among fresh green leaves and upright buds.'
    WHEN 24 THEN 'An intricate blue pen mandala filling a notebook page with hand-drawn lace-like rings and patterns.'
    WHEN 25 THEN 'A powerful close-up pencil drawing of an elephant, highlighting gentle wisdom in its eye and textured skin.'
    WHEN 26 THEN 'A shaded pencil drawing of fresh grapes hanging from a leafy vine with natural highlights.'
    WHEN 27 THEN 'A sleek pencil drawing of a sports car seen from an angled overhead view.'
    WHEN 28 THEN 'A vibrant colourful portrait of Krishna playing the flute surrounded by glowing jewel tones.'
    ELSE description
  END
WHERE artwork_number IS NOT NULL;

-- 4. Remove unused legacy slash-delimited import categories
DELETE FROM public.categories c
WHERE c.slug NOT IN (
  'animals-and-wildlife',
  'illustrations-and-creative-studies',
  'portraits-and-people',
  'nature-and-botanicals',
  'mandalas-and-decorative-art',
  'landscapes-and-scenery'
)
AND NOT EXISTS (
  SELECT 1 FROM public.artworks a WHERE a.category_id = c.id
);

-- 5. Set explicit priority order:
--    1. The Wild Stallion (horse)
--    2. Joy in Motion (anime character)
--    3. Quiet Portrait (female portrait)
--    4. A Gentle Gaze (puppy)
--    5. Facets of Light (diamond)
--    6. Tulips in Bloom (flowers)
UPDATE public.artworks
SET
  show_on_homepage = CASE
    WHEN artwork_number IN (1, 5, 7, 6, 2, 3) THEN true
    ELSE false
  END,
  featured_order = CASE artwork_number
    WHEN 1 THEN 1
    WHEN 5 THEN 2
    WHEN 7 THEN 3
    WHEN 6 THEN 4
    WHEN 2 THEN 5
    WHEN 3 THEN 6
    ELSE 0
  END,
  homepage_order = CASE artwork_number
    WHEN 1 THEN 1
    WHEN 5 THEN 2
    WHEN 7 THEN 3
    WHEN 6 THEN 4
    WHEN 2 THEN 5
    WHEN 3 THEN 6
    ELSE 0
  END,
  gallery_order = CASE artwork_number
    WHEN 1  THEN 1
    WHEN 5  THEN 2
    WHEN 7  THEN 3
    WHEN 6  THEN 4
    WHEN 2  THEN 5
    WHEN 3  THEN 6
    WHEN 28 THEN 7
    WHEN 8  THEN 8
    WHEN 9  THEN 9
    WHEN 25 THEN 10
    WHEN 14 THEN 11
    WHEN 24 THEN 12
    WHEN 12 THEN 13
    WHEN 27 THEN 14
    WHEN 19 THEN 15
    WHEN 13 THEN 16
    WHEN 17 THEN 17
    WHEN 23 THEN 18
    WHEN 16 THEN 19
    WHEN 11 THEN 20
    WHEN 10 THEN 21
    WHEN 15 THEN 22
    WHEN 18 THEN 23
    WHEN 20 THEN 24
    WHEN 26 THEN 25
    ELSE gallery_order
  END
WHERE artwork_number IS NOT NULL AND is_published = true;

-- 6. Update studio_copy content to match the warm, approachable Atelier Noire voice
INSERT INTO public.site_content (key, value)
VALUES (
  'studio_copy',
  jsonb_build_object(
    'hero_eyebrow', 'Atelier Noire',
    'hero_headline', E'Art is more than what you see.\nIt''s what you feel.',
    'hero_subheadline', 'Every piece has a story, every stroke holds an emotion. Discover a collection of handmade drawings, portraits and illustrations, created with passion and imagination.',
    'about_heading', 'A creative mind behind every creation.',
    'about_body', E'From bringing imaginary characters to life to capturing the beauty of real moments, every artwork is a little piece of imagination turned into reality.\n\nWelcome to my creative world.',
    'commission_heading', 'Have something special in mind?',
    'commission_body', 'A portrait of someone you love, a favourite character or an idea you''ve always wanted to see come to life. Let''s turn your imagination into something beautiful.',
    'commission_lead_time', 'Every custom piece is drawn by hand and shaped around your idea.',
    'contact_heading', 'Found something you love?',
    'contact_subheading', 'Every artwork has a story. Maybe one of them is meant to be yours.',
    'currency', 'INR'
  )
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();
