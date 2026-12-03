import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { INITIAL_POSTS } from './blog-iniciales';
import { PostSchema } from '@/lib/services/blog';

// Para regenerar el SQL y la semilla de desarrollo tras editar los artículos: ACTUALIZAR_BLOG=1 npx vitest run src/content/blog-iniciales.test.ts
const SQL_FILE = 'supabase/contenido/articulos-blog-iniciales.sql';
const DEV_DB = '.data/dev-db.json';
const q = (s: string) => `$blog$${s}$blog$`;

function buildSql() {
  for (const p of INITIAL_POSTS) if (Object.values(p).some((v) => v.includes('$blog$'))) throw new Error(`delimitador en ${p.slug}`);
  const rows = INITIAL_POSTS.map((p) => `  (${[p.slug, p.title, p.excerpt, p.body_md, p.category, p.seo_title, p.seo_description].map(q).join(', ')})`).join(',\n');
  return `-- Artículos educativos iniciales del blog (generado desde src/content/blog-iniciales.ts; no lo edites a mano).
-- Se insertan como BORRADORES: no se publica nada. Después, en /admin/blog, revisa cada uno, agrega su portada y
-- márcalo «Publicado». Idempotente: un artículo cuya URL ya existe no se toca (ni se pisan las ediciones del panel).
-- Ejecútalo en el SQL Editor de Supabase solo con autorización: Preview y producción comparten la base.
begin;
insert into blog_posts (slug, title, excerpt, body_md, category, seo_title, seo_description, published, published_at)
select v.slug, v.title, v.excerpt, v.body_md, v.category, v.seo_title, v.seo_description, false, null
from (values
${rows}
) as v(slug, title, excerpt, body_md, category, seo_title, seo_description)
on conflict (slug) do nothing;
select slug, published from blog_posts where slug in (${INITIAL_POSTS.map((p) => `'${p.slug}'`).join(', ')}) order by slug;
commit;
`;
}

// Semilla de desarrollo y e2e: publicados (la base local no es producción). Ids fijos para que el archivo sea estable.
const devPosts = () => INITIAL_POSTS.map((p, i) => ({
  id: `00000000-0000-4000-8000-0000000b10${String(i + 1).padStart(2, '0')}`, slug: p.slug, title: p.title, excerpt: p.excerpt, body_md: p.body_md,
  category: p.category, cover_id: null, author_id: null, author: null, published: true,
  published_at: new Date(Date.UTC(2026, 11, 1, 15, 0) - i * 60_000).toISOString(), seo_title: p.seo_title, seo_description: p.seo_description,
}));

if (process.env.ACTUALIZAR_BLOG) {
  mkdirSync('supabase/contenido', { recursive: true });
  writeFileSync(SQL_FILE, buildSql());
  const db = JSON.parse(readFileSync(DEV_DB, 'utf8'));
  const slugs = new Set(INITIAL_POSTS.map((p) => p.slug));
  db.posts = [...devPosts(), ...(db.posts ?? []).filter((p: { slug: string }) => !slugs.has(p.slug))];
  writeFileSync(DEV_DB, JSON.stringify(db, null, 1));
}

describe('artículos iniciales del blog', () => {
  it('son cinco, con URL única, y cada uno pasa la validación del panel', () => {
    expect(INITIAL_POSTS).toHaveLength(5);
    expect(new Set(INITIAL_POSTS.map((p) => p.slug)).size).toBe(5);
    for (const p of INITIAL_POSTS) {
      const r = PostSchema.safeParse({ ...p, published: false, published_at: null, cover_id: null });
      expect(r.success, `${p.slug}: ${r.success ? '' : r.error.issues[0]?.message}`).toBe(true);
    }
  });
  it('enlaces internos apuntan a rutas existentes', () => {
    const routes = ['/calculadora', '/soluciones/residencial', '/soluciones/comercial', '/soluciones/industrial', '/cotizacion-industrial', ...INITIAL_POSTS.map((p) => `/blog/${p.slug}`)];
    for (const p of INITIAL_POSTS) for (const [, href] of p.body_md.matchAll(/\]\((\/[^)]*)\)/g)) expect(routes, `${p.slug}: ${href}`).toContain(href);
  });
  it('el SQL de producción está al día y los inserta como borradores', () => {
    expect(existsSync(SQL_FILE)).toBe(true);
    const sql = readFileSync(SQL_FILE, 'utf8');
    expect(sql).toBe(buildSql());
    expect(sql).toContain('on conflict (slug) do nothing');
    expect(sql).not.toMatch(/,\s*true,\s*now\(\)/);
  });
  it('la semilla de desarrollo los contiene', () => {
    const db = JSON.parse(readFileSync(DEV_DB, 'utf8'));
    for (const p of devPosts()) expect(db.posts).toContainEqual(p);
  });
});
