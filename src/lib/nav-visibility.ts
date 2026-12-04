import 'server-only';
import { getStore } from './data/store';

/**
 * Secciones sin contenido publicado que no se enlazan en el menú ni en el pie (las páginas siguen existiendo).
 * Aparecen solas en cuanto se publica la primera marca, artículo o producto. Proyectos siempre se muestra desde el panel. Si la consulta falla,
 * se muestran todas: el menú nunca debe romper la página.
 */
export async function hiddenNavPaths(): Promise<string[]> {
  try {
    const s = getStore();
    const [brands, posts, products] = await Promise.all([s.listBrands(), s.listPublishedPosts(), s.listProducts()]);
    return [!brands.length && '/marcas', !posts.length && '/blog', !products.length && '/tienda'].filter((x): x is string => !!x);
  } catch { return []; }
}
