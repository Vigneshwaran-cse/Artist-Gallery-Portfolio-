-- Allow the public gallery to read only thumbnails derived from published artworks.
-- Original and preview image paths remain the source of truth in public.artworks.
DROP POLICY IF EXISTS "Public reads published artwork storage objects" ON storage.objects;
CREATE POLICY "Public reads published artwork storage objects"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'artworks'
    AND (
      public.is_artist_admin()
      OR EXISTS (
        SELECT 1
        FROM public.artworks a
        WHERE a.is_published = true
          AND (
            a.original_image_path = name
            OR a.preview_image_path = name
            OR (
              a.original_image_path IS NOT NULL
              AND 'thumbnails/' || regexp_replace(a.original_image_path, '\.[^./]+$', '') || '.webp' = name
            )
            OR (
              a.preview_image_path IS NOT NULL
              AND 'thumbnails/' || regexp_replace(a.preview_image_path, '\.[^./]+$', '') || '.webp' = name
            )
          )
      )
      OR EXISTS (
        SELECT 1
        FROM public.artwork_images ai
        JOIN public.artworks a ON a.id = ai.artwork_id
        WHERE a.is_published = true
          AND ai.storage_path = name
      )
    )
  );
