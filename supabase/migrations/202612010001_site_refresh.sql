-- Journalist site: safe, additive Supabase migration
-- Run once in Supabase SQL Editor after keeping the CSV exports and GitHub backup.
-- This migration does not delete or rewrite existing material content. It preserves all non-empty slugs.

-- 1. Excerpts are optional for all material types.
ALTER TABLE public.articles ALTER COLUMN excerpt_ua DROP NOT NULL;
ALTER TABLE public.articles ALTER COLUMN excerpt_en DROP NOT NULL;
ALTER TABLE public.research ALTER COLUMN excerpt_ua DROP NOT NULL;
ALTER TABLE public.research ALTER COLUMN excerpt_en DROP NOT NULL;

-- 2. Slug generation helper (Ukrainian/English titles).
CREATE OR REPLACE FUNCTION public.site_slugify(input_text text)
RETURNS text LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE v text := lower(coalesce(input_text,''));
BEGIN
  v := replace(v,'ж','zh'); v := replace(v,'ч','ch'); v := replace(v,'ш','sh'); v := replace(v,'щ','shch');
  v := replace(v,'х','kh'); v := replace(v,'ц','ts'); v := replace(v,'ю','yu'); v := replace(v,'я','ya'); v := replace(v,'є','ye'); v := replace(v,'ї','yi');
  v := replace(v,'ґ','g'); v := replace(v,'г','h'); v := replace(v,'а','a'); v := replace(v,'б','b'); v := replace(v,'в','v');
  v := replace(v,'д','d'); v := replace(v,'е','e'); v := replace(v,'з','z'); v := replace(v,'и','y'); v := replace(v,'і','i');
  v := replace(v,'й','y'); v := replace(v,'к','k'); v := replace(v,'л','l'); v := replace(v,'м','m'); v := replace(v,'н','n');
  v := replace(v,'о','o'); v := replace(v,'п','p'); v := replace(v,'р','r'); v := replace(v,'с','s'); v := replace(v,'т','t');
  v := replace(v,'у','u'); v := replace(v,'ф','f'); v := replace(v,'ь',''); v := regexp_replace(v,'[^a-z0-9]+','-','g');
  v := trim(both '-' from v);
  RETURN coalesce(nullif(v,''),'material');
END; $$;

-- Fill only missing slugs; existing URLs are not modified.
UPDATE public.articles SET slug = public.site_slugify(title_ua) || '-' || left(id::text,8) WHERE slug IS NULL OR btrim(slug)='';
UPDATE public.research SET slug = public.site_slugify(title_ua) || '-' || id::text WHERE slug IS NULL OR btrim(slug)='';
UPDATE public.publications SET slug = public.site_slugify(coalesce(title_ua,publication_name_ua,'publication')) || '-' || id::text WHERE slug IS NULL OR btrim(slug)='';

-- Existing non-empty slugs must be globally unique. Stop safely rather than silently changing a live URL.
DO $$ BEGIN
  IF EXISTS (
    SELECT slug FROM (
      SELECT slug FROM public.articles WHERE slug IS NOT NULL
      UNION ALL SELECT slug FROM public.research WHERE slug IS NOT NULL
      UNION ALL SELECT slug FROM public.publications WHERE slug IS NOT NULL
    ) s GROUP BY slug HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate slug exists across articles/research/publications. Resolve duplicates while preserving the preferred existing URL, then rerun this migration.';
  END IF;
END $$;

ALTER TABLE public.articles ALTER COLUMN slug SET NOT NULL;
ALTER TABLE public.research ALTER COLUMN slug SET NOT NULL;
ALTER TABLE public.publications ALTER COLUMN slug SET NOT NULL;

CREATE TABLE IF NOT EXISTS public.material_slug_registry (
  slug text PRIMARY KEY,
  source_table text NOT NULL CHECK (source_table IN ('articles','research','publications')),
  source_id text NOT NULL,
  UNIQUE(source_table,source_id)
);
INSERT INTO public.material_slug_registry(slug,source_table,source_id)
SELECT slug,'articles',id::text FROM public.articles
UNION ALL SELECT slug,'research',id::text FROM public.research
UNION ALL SELECT slug,'publications',id::text FROM public.publications
ON CONFLICT (slug) DO NOTHING;
ALTER TABLE public.material_slug_registry ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.material_slug_registry FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_material_slug_registry()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_id text;
BEGIN
  IF TG_OP='DELETE' THEN
    DELETE FROM public.material_slug_registry WHERE source_table=TG_TABLE_NAME AND source_id=OLD.id::text;
    RETURN OLD;
  END IF;
  v_id := NEW.id::text;
  IF TG_OP='UPDATE' AND OLD.slug IS DISTINCT FROM NEW.slug THEN
    DELETE FROM public.material_slug_registry WHERE source_table=TG_TABLE_NAME AND source_id=v_id AND slug=OLD.slug;
  END IF;
  INSERT INTO public.material_slug_registry(slug,source_table,source_id)
  VALUES(NEW.slug,TG_TABLE_NAME,v_id)
  ON CONFLICT(slug) DO UPDATE SET source_table=EXCLUDED.source_table,source_id=EXCLUDED.source_id
  WHERE public.material_slug_registry.source_table=EXCLUDED.source_table AND public.material_slug_registry.source_id=EXCLUDED.source_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Slug "%" is already used by another material.', NEW.slug; END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS articles_slug_registry ON public.articles;
CREATE TRIGGER articles_slug_registry BEFORE INSERT OR UPDATE OF slug ON public.articles FOR EACH ROW EXECUTE FUNCTION public.sync_material_slug_registry();
DROP TRIGGER IF EXISTS research_slug_registry ON public.research;
CREATE TRIGGER research_slug_registry BEFORE INSERT OR UPDATE OF slug ON public.research FOR EACH ROW EXECUTE FUNCTION public.sync_material_slug_registry();
DROP TRIGGER IF EXISTS publications_slug_registry ON public.publications;
CREATE TRIGGER publications_slug_registry BEFORE INSERT OR UPDATE OF slug ON public.publications FOR EACH ROW EXECUTE FUNCTION public.sync_material_slug_registry();
DROP TRIGGER IF EXISTS articles_slug_registry_delete ON public.articles;
CREATE TRIGGER articles_slug_registry_delete AFTER DELETE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.sync_material_slug_registry();
DROP TRIGGER IF EXISTS research_slug_registry_delete ON public.research;
CREATE TRIGGER research_slug_registry_delete AFTER DELETE ON public.research FOR EACH ROW EXECUTE FUNCTION public.sync_material_slug_registry();
DROP TRIGGER IF EXISTS publications_slug_registry_delete ON public.publications;
CREATE TRIGGER publications_slug_registry_delete AFTER DELETE ON public.publications FOR EACH ROW EXECUTE FUNCTION public.sync_material_slug_registry();

-- 3. Updated-at triggers so edits always refresh timestamps.
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at=now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS articles_set_updated_at ON public.articles;
CREATE TRIGGER articles_set_updated_at BEFORE UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS research_set_updated_at ON public.research;
CREATE TRIGGER research_set_updated_at BEFORE UPDATE ON public.research FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS publications_set_updated_at ON public.publications;
CREATE TRIGGER publications_set_updated_at BEFORE UPDATE ON public.publications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Central admin predicate. It reads only the caller's own profile row.
CREATE OR REPLACE FUNCTION public.is_site_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin');
$$;
REVOKE ALL ON FUNCTION public.is_site_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_site_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.sync_material_slug_registry() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- 5. Material tables: public may read published rows; only profiles.role='admin' may manage.
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view published articles" ON public.articles;
DROP POLICY IF EXISTS "Authenticated users can manage articles" ON public.articles;
CREATE POLICY "Public can read published articles" ON public.articles FOR SELECT TO anon, authenticated USING(status='published');
CREATE POLICY "Admins manage articles" ON public.articles FOR ALL TO authenticated USING(public.is_site_admin()) WITH CHECK(public.is_site_admin());
DROP POLICY IF EXISTS "Anyone can view published research" ON public.research;
DROP POLICY IF EXISTS "Allow authenticated users to create research" ON public.research;
DROP POLICY IF EXISTS "Allow authenticated users to delete research" ON public.research;
DROP POLICY IF EXISTS "Allow authenticated users to update research" ON public.research;
DROP POLICY IF EXISTS "Allow authenticated users to view research" ON public.research;
CREATE POLICY "Public can read published research" ON public.research FOR SELECT TO anon, authenticated USING(status='published');
CREATE POLICY "Admins manage research" ON public.research FOR ALL TO authenticated USING(public.is_site_admin()) WITH CHECK(public.is_site_admin());
DROP POLICY IF EXISTS "Anyone can view published publications" ON public.publications;
DROP POLICY IF EXISTS "Authenticated users can delete publications" ON public.publications;
DROP POLICY IF EXISTS "Authenticated users can insert publications" ON public.publications;
DROP POLICY IF EXISTS "Authenticated users can update publications" ON public.publications;
DROP POLICY IF EXISTS "Authenticated users can view publications" ON public.publications;
CREATE POLICY "Public can read published publications" ON public.publications FOR SELECT TO anon, authenticated USING(status='published');
CREATE POLICY "Admins manage publications" ON public.publications FOR ALL TO authenticated USING(public.is_site_admin()) WITH CHECK(public.is_site_admin());

-- Certificates: keep the published public read path; admin writes are authenticated + role-checked.
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin can delete certificates" ON public.certificates;
DROP POLICY IF EXISTS "Admin can insert certificates" ON public.certificates;
DROP POLICY IF EXISTS "Admin can update certificates" ON public.certificates;
DROP POLICY IF EXISTS "Admin can view all certificates" ON public.certificates;
DROP POLICY IF EXISTS "Public can view published certificates" ON public.certificates;
CREATE POLICY "Public can read published certificates" ON public.certificates FOR SELECT TO anon, authenticated USING(published=true);
CREATE POLICY "Admins manage certificates" ON public.certificates FOR ALL TO authenticated USING(public.is_site_admin()) WITH CHECK(public.is_site_admin());

-- 6. Private admin notebook, one record per signed-in administrator.
CREATE TABLE IF NOT EXISTS public.admin_notes (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_notes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_notes TO authenticated;
REVOKE ALL ON public.admin_notes FROM anon;
DROP POLICY IF EXISTS "Admins manage own notes" ON public.admin_notes;
CREATE POLICY "Admins manage own notes" ON public.admin_notes FOR ALL TO authenticated USING(user_id=auth.uid() AND public.is_site_admin()) WITH CHECK(user_id=auth.uid() AND public.is_site_admin());
DROP TRIGGER IF EXISTS admin_notes_set_updated_at ON public.admin_notes;
CREATE TRIGGER admin_notes_set_updated_at BEFORE UPDATE ON public.admin_notes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Storage: public buckets remain publicly readable; writes are restricted to admins.
DROP POLICY IF EXISTS "Allow authenticated uploads to certificates" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload research files 4smj8q_0" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete article images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete publication images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update publication images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload article images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload publication images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public access to research images 4smj8q_0" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view publication images" ON storage.objects;
CREATE POLICY "Admins upload site images" ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id IN ('article-images','research-images','publication-images','certificates') AND public.is_site_admin());
CREATE POLICY "Admins update site images" ON storage.objects FOR UPDATE TO authenticated USING(bucket_id IN ('article-images','research-images','publication-images','certificates') AND public.is_site_admin()) WITH CHECK(bucket_id IN ('article-images','research-images','publication-images','certificates') AND public.is_site_admin());
CREATE POLICY "Admins delete site images" ON storage.objects FOR DELETE TO authenticated USING(bucket_id IN ('article-images','research-images','publication-images','certificates') AND public.is_site_admin());

-- 8. Helpful indexes for public listing/search.
CREATE INDEX IF NOT EXISTS articles_published_date_idx ON public.articles(status,publication_date DESC);
CREATE INDEX IF NOT EXISTS research_published_date_idx ON public.research(status,research_date DESC);
CREATE INDEX IF NOT EXISTS publications_published_date_idx ON public.publications(status,publication_date DESC);
CREATE INDEX IF NOT EXISTS articles_category_idx ON public.articles(category);
CREATE INDEX IF NOT EXISTS research_category_idx ON public.research(category);
CREATE INDEX IF NOT EXISTS publications_type_idx ON public.publications(publication_type);
