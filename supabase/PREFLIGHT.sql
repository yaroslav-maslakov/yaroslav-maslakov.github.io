-- Run this read-only preflight before the site-refresh migration.
-- It does not modify data.

-- 1. Check that the current signed-in administrator profile exists.
SELECT id, role
FROM public.profiles
WHERE role = 'admin';

-- 2. Find slug collisions across all three material tables.
SELECT slug, count(*) AS occurrences, string_agg(source_table || ':' || source_id, ', ' ORDER BY source_table) AS records
FROM (
  SELECT slug, 'articles' AS source_table, id::text AS source_id FROM public.articles WHERE slug IS NOT NULL AND btrim(slug) <> ''
  UNION ALL
  SELECT slug, 'research', id::text FROM public.research WHERE slug IS NOT NULL AND btrim(slug) <> ''
  UNION ALL
  SELECT slug, 'publications', id::text FROM public.publications WHERE slug IS NOT NULL AND btrim(slug) <> ''
) all_materials
GROUP BY slug
HAVING count(*) > 1
ORDER BY occurrences DESC, slug;

-- 3. Count records that need a slug generated. Existing non-empty slugs are preserved.
SELECT 'articles' AS source_table, count(*) AS missing_slugs FROM public.articles WHERE slug IS NULL OR btrim(slug) = ''
UNION ALL
SELECT 'research', count(*) FROM public.research WHERE slug IS NULL OR btrim(slug) = ''
UNION ALL
SELECT 'publications', count(*) FROM public.publications WHERE slug IS NULL OR btrim(slug) = '';

-- 4. Current record counts, for comparison after migration.
SELECT 'articles' AS source_table, count(*) AS records FROM public.articles
UNION ALL SELECT 'research', count(*) FROM public.research
UNION ALL SELECT 'publications', count(*) FROM public.publications
UNION ALL SELECT 'certificates', count(*) FROM public.certificates;
