-- ============================================================================
-- ATELIER NOIRE STUDIO — 0003 STORAGE BUCKETS & REALTIME SYNCHRONIZATION
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'artworks',
    'artworks',
    true,
    15728640,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'commission-references',
    'commission-references',
    false,
    10485760,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- Storage Policies: artworks (public read ONLY for published artwork objects)
-- ----------------------------------------------------------------------------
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
          AND (a.original_image_path = name OR a.preview_image_path = name)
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

DROP POLICY IF EXISTS "Artist uploads artwork objects" ON storage.objects;
CREATE POLICY "Artist uploads artwork objects"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'artworks' AND public.is_artist_admin());

DROP POLICY IF EXISTS "Artist updates artwork objects" ON storage.objects;
CREATE POLICY "Artist updates artwork objects"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'artworks' AND public.is_artist_admin())
  WITH CHECK (bucket_id = 'artworks' AND public.is_artist_admin());

DROP POLICY IF EXISTS "Artist deletes artwork objects" ON storage.objects;
CREATE POLICY "Artist deletes artwork objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'artworks' AND public.is_artist_admin());

-- ----------------------------------------------------------------------------
-- Storage Policies: commission-references (strictly private to owner + artist)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Customer uploads own commission references" ON storage.objects;
CREATE POLICY "Customer uploads own commission references"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'commission-references'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Owner or artist reads commission references" ON storage.objects;
CREATE POLICY "Owner or artist reads commission references"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'commission-references'
    AND (
      public.is_artist_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Owner or artist deletes commission references" ON storage.objects;
CREATE POLICY "Owner or artist deletes commission references"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'commission-references'
    AND (
      public.is_artist_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- ----------------------------------------------------------------------------
-- Realtime Synchronization for Customer Storefront
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'artworks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.artworks;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'categories'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'site_content'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.site_content;
  END IF;
END $$;
