-- =====================================================================
-- 0013 · Blog: palabras clave SEO y firma corporativa (artículos generados con IA)
--
-- seo_keywords: palabras clave del artículo (metadatos y JSON-LD). author_name: firma pública
-- (p. ej. «Equipo editorial de Energy Solutions Ecuador»); si es null se muestra el autor del panel.
-- La configuración y el historial de la generación con IA viven en site_settings ('blog_ai',
-- 'blog_ai_runs'), que es privada (pub_read de site_settings no incluye esas claves).
-- Idempotente (solo ALTER … ADD COLUMN IF NOT EXISTS): llega a producción con el parche 06.
-- =====================================================================
alter table public.blog_posts add column if not exists seo_keywords text[] not null default '{}';
alter table public.blog_posts add column if not exists author_name text;
