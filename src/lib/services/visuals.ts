import type { Project, Segment } from '../data/types';

/**
 * Fotos de fondo de las tarjetas del sitio. Prioridad: la foto cargada en el panel (bloques de contenido o la imagen
 * del servicio); si no hay, una foto real de un proyecto PUBLICADO (las mismas que ya muestra /proyectos, nunca de un
 * proyecto oculto o provisional); y, a falta de proyectos, una ilustración propia de /public/calculadora.
 * Se usan fotos de la galería antes que la portada, que a veces es un afiche con texto.
 */
const usable = (projects: Project[]) =>
  projects
    .filter((p) => p.published && !p.is_placeholder)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || (b.capacity_kwp ?? 0) - (a.capacity_kwp ?? 0));

const photosOf = (p: Project) => {
  const gallery = p.gallery.filter((u) => u && u !== p.cover);
  return gallery.length ? gallery : p.cover ? [p.cover] : [];
};

/** Todas las fotos, alternando proyectos (1.ª de cada uno, luego 2.ª…) para que las tarjetas vecinas no se parezcan. */
export function photoPool(projects: Project[], segment?: Segment): string[] {
  const lists = usable(projects).filter((p) => !segment || p.segment === segment).map(photosOf);
  const out: string[] = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i] && !out.includes(l[i])) out.push(l[i]);
  return out;
}

/**
 * Reparte fotos sin repetir mientras alcancen: `take(preferida)` devuelve la preferida si existe; si no, la siguiente
 * libre del conjunto (y, agotado, vuelve a empezar). Las preferidas también se marcan como usadas.
 */
export function photoPicker(pool: string[]) {
  const used = new Set<string>();
  let i = 0;
  return (preferred?: string | null, from: string[] = pool): string | null => {
    if (preferred) { used.add(preferred); return preferred; }
    const free = from.find((u) => !used.has(u));
    const pick = free ?? (from.length ? from[i++ % from.length] : null);
    if (pick) used.add(pick);
    return pick;
  };
}

/** Ilustraciones propias (propuesta comercial) que se usan solo si no hay fotos de proyectos. */
export const ILLUSTRATIONS = {
  residencial: '/calculadora/energy-hybrid.jpg',
  comercial: '/calculadora/energy-on-grid.jpg',
  industrial: '/calculadora/servicio-llave-en-mano.jpg',
  monitoreo: '/calculadora/servicio-llave-en-mano.jpg',
  baterias: '/calculadora/energy-off-grid.jpg',
} as const;
