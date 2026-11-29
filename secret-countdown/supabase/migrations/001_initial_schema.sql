-- Secret Countdown — Supabase PostgreSQL Schema & Row Level Security
-- Compatible with Supabase Free Tier & Cloudflare Pages deployment

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Authorized Admin Allowlist (keeps public registration locked down)
CREATE TABLE IF NOT EXISTS public.admin_users (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Surprises Table
CREATE TABLE IF NOT EXISTS public.surprises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  recipient_name TEXT NOT NULL,
  title TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_surprises_slug ON public.surprises (slug);
CREATE INDEX IF NOT EXISTS idx_surprises_active ON public.surprises (is_active);

-- 4. Surprise Media Table (photos & audio metadata, cascaded on surprise delete)
CREATE TABLE IF NOT EXISTS public.surprise_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  surprise_id UUID NOT NULL REFERENCES public.surprises(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('photo', 'audio')),
  storage_path TEXT NOT NULL,
  caption TEXT DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_surprise_media_surprise_id ON public.surprise_media (surprise_id, display_order);

-- 5. Updated_at Trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_surprises_updated_at ON public.surprises;
CREATE TRIGGER set_surprises_updated_at
  BEFORE UPDATE ON public.surprises
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 6. Helper function to verify admin authorization
CREATE OR REPLACE FUNCTION public.is_authorized_admin()
RETURNS BOOLEAN AS $$
BEGIN
  IF auth.role() <> 'authenticated' THEN
    RETURN FALSE;
  END IF;

  -- If admin_users table has rows, enforce allowlist; otherwise allow any authenticated Supabase user
  -- (Ensure "Enable email signups" is turned OFF in Supabase Auth Settings so only invited admins exist)
  IF EXISTS (SELECT 1 FROM public.admin_users) THEN
    RETURN EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    );
  END IF;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 7. Row Level Security (RLS)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surprises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surprise_media ENABLE ROW LEVEL SECURITY;

-- Admin Users: only admins can read allowlist
DROP POLICY IF EXISTS "Admins read allowlist" ON public.admin_users;
CREATE POLICY "Admins read allowlist"
  ON public.admin_users FOR SELECT
  USING (public.is_authorized_admin());

-- Surprises: public can ONLY read active surprises
DROP POLICY IF EXISTS "Public read active surprises" ON public.surprises;
CREATE POLICY "Public read active surprises"
  ON public.surprises FOR SELECT
  USING (is_active = TRUE);

-- Surprises: authorized admins have full access
DROP POLICY IF EXISTS "Admin full access surprises" ON public.surprises;
CREATE POLICY "Admin full access surprises"
  ON public.surprises FOR ALL
  USING (public.is_authorized_admin())
  WITH CHECK (public.is_authorized_admin());

-- Surprise Media: public can ONLY read media belonging to active surprises
DROP POLICY IF EXISTS "Public read active surprise media" ON public.surprise_media;
CREATE POLICY "Public read active surprise media"
  ON public.surprise_media FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.surprises s
      WHERE s.id = surprise_media.surprise_id AND s.is_active = TRUE
    )
  );

-- Surprise Media: authorized admins have full access
DROP POLICY IF EXISTS "Admin full access media" ON public.surprise_media;
CREATE POLICY "Admin full access media"
  ON public.surprise_media FOR ALL
  USING (public.is_authorized_admin())
  WITH CHECK (public.is_authorized_admin());

-- 8. Storage Bucket & Policies (Public read for media assets, Admin-only write/delete)
INSERT INTO storage.buckets (id, name, public)
VALUES ('surprise-media', 'surprise-media', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read surprise media objects" ON storage.objects;
CREATE POLICY "Public read surprise media objects"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'surprise-media');

DROP POLICY IF EXISTS "Admin upload surprise media objects" ON storage.objects;
CREATE POLICY "Admin upload surprise media objects"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'surprise-media' AND public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin update surprise media objects" ON storage.objects;
CREATE POLICY "Admin update surprise media objects"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'surprise-media' AND public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin delete surprise media objects" ON storage.objects;
CREATE POLICY "Admin delete surprise media objects"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'surprise-media' AND public.is_authorized_admin());
