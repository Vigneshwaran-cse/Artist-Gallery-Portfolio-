-- ============================================================================
-- ATELIER NOIRE STUDIO — 0008 STRICT TWO-ADMIN ALLOWLIST & GOOGLE OAUTH PROFILES
-- Restricts artist_admin privileges exclusively to the two designated studio
-- administrator accounts and hydrates profiles seamlessly for Google sign-in.
-- ============================================================================

-- 1. Enforce strict 2-admin allowlist inside server-side admin verification RPC
CREATE OR REPLACE FUNCTION public.is_artist_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN auth.users au ON au.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'artist_admin'
      AND LOWER(TRIM(COALESCE(au.email, ''))) IN (
        'saihaswitha913@gmail.com',
        'vick1976kkvv@gmail.com'
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_artist_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_artist_admin() TO anon, authenticated;

-- 2. Prevent any non-allowlisted account from receiving artist_admin in user_roles
CREATE OR REPLACE FUNCTION public.enforce_artist_admin_allowlist()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email TEXT;
BEGIN
  IF NEW.role = 'artist_admin' THEN
    SELECT LOWER(TRIM(COALESCE(email, '')))
    INTO v_email
    FROM auth.users
    WHERE id = NEW.user_id;

    IF v_email IS NULL OR v_email NOT IN (
      'saihaswitha913@gmail.com',
      'vick1976kkvv@gmail.com'
    ) THEN
      RAISE EXCEPTION 'Forbidden: only designated studio administrator accounts may hold artist_admin privileges.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_artist_admin_allowlist_trigger ON public.user_roles;
CREATE TRIGGER enforce_artist_admin_allowlist_trigger
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_artist_admin_allowlist();

-- 3. Restrict admin promotion RPC strictly to the two allowlisted studio emails
CREATE OR REPLACE FUNCTION public.promote_user_to_artist_admin(target_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_normalized_email TEXT;
  v_user_id UUID;
BEGIN
  v_normalized_email := LOWER(TRIM(COALESCE(target_email, '')));

  IF v_normalized_email NOT IN (
    'saihaswitha913@gmail.com',
    'vick1976kkvv@gmail.com'
  ) THEN
    RAISE EXCEPTION 'Forbidden: % is not an authorized studio administrator email.', target_email;
  END IF;

  SELECT id
  INTO v_user_id
  FROM auth.users
  WHERE LOWER(TRIM(email)) = v_normalized_email
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No authenticated account found with email %', target_email;
  END IF;

  INSERT INTO public.profiles (id, email)
  VALUES (v_user_id, v_normalized_email)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'artist_admin')
  ON CONFLICT (user_id) DO UPDATE SET role = 'artist_admin';
END;
$$;

REVOKE ALL ON FUNCTION public.promote_user_to_artist_admin(TEXT) FROM PUBLIC, anon, authenticated;

-- 4. Synchronize existing database roles to keep ONLY the two designated admins
DO $$
BEGIN
  UPDATE public.user_roles ur
  SET role = 'customer'
  FROM auth.users au
  WHERE au.id = ur.user_id
    AND ur.role = 'artist_admin'
    AND LOWER(TRIM(COALESCE(au.email, ''))) NOT IN (
      'saihaswitha913@gmail.com',
      'vick1976kkvv@gmail.com'
    );

  INSERT INTO public.profiles (id, display_name, email, avatar_url)
  SELECT
    au.id,
    NULLIF(
      TRIM(
        COALESCE(
          au.raw_user_meta_data ->> 'display_name',
          au.raw_user_meta_data ->> 'full_name',
          au.raw_user_meta_data ->> 'name',
          ''
        )
      ),
      ''
    ),
    COALESCE(au.email, ''),
    NULLIF(
      TRIM(
        COALESCE(
          au.raw_user_meta_data ->> 'avatar_url',
          au.raw_user_meta_data ->> 'picture',
          ''
        )
      ),
      ''
    )
  FROM auth.users au
  WHERE LOWER(TRIM(COALESCE(au.email, ''))) IN (
    'saihaswitha913@gmail.com',
    'vick1976kkvv@gmail.com'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  SELECT au.id, 'artist_admin'
  FROM auth.users au
  WHERE LOWER(TRIM(COALESCE(au.email, ''))) IN (
    'saihaswitha913@gmail.com',
    'vick1976kkvv@gmail.com'
  )
  ON CONFLICT (user_id) DO UPDATE SET role = 'artist_admin';
END;
$$;

-- 5. Hydrate profile name & avatar from both manual signup and Google OAuth claims
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name TEXT;
  v_avatar_url TEXT;
BEGIN
  v_display_name := NULLIF(
    TRIM(
      COALESCE(
        NEW.raw_user_meta_data ->> 'display_name',
        NEW.raw_user_meta_data ->> 'full_name',
        NEW.raw_user_meta_data ->> 'name',
        ''
      )
    ),
    ''
  );

  v_avatar_url := NULLIF(
    TRIM(
      COALESCE(
        NEW.raw_user_meta_data ->> 'avatar_url',
        NEW.raw_user_meta_data ->> 'picture',
        ''
      )
    ),
    ''
  );

  INSERT INTO public.profiles (id, display_name, email, avatar_url)
  VALUES (
    NEW.id,
    v_display_name,
    COALESCE(NEW.email, ''),
    v_avatar_url
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        display_name = COALESCE(NULLIF(TRIM(public.profiles.display_name), ''), EXCLUDED.display_name),
        avatar_url = COALESCE(NULLIF(TRIM(public.profiles.avatar_url), ''), EXCLUDED.avatar_url);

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

-- 6. Ensure authenticated users can insert/update only their own profile row
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND cmd = 'INSERT'
  ) THEN
    CREATE POLICY "Users can insert their own profile"
      ON public.profiles
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = id);
  END IF;
END;
$$;
