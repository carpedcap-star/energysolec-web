import { z } from 'zod';
import type { BlogPostInput, Brand, Project, Service } from '../data/types';
import { BLOG_CATEGORIES } from './blog';
import { slugify } from './catalog';

/**
 * Generación de artículos del blog con IA: lógica pura y probada (configuración, calendario semanal, elección del
 * tema, contexto público, control de costos y validación de lo que devuelve el modelo). La llamada a la API vive
 * en blog-generator.ts. Regla 1: el modelo solo recibe datos PÚBLICOS (toPublicProject / toPublicBrand) y lo que
 * encontró la búsqueda web; las cifras que no estén en esas fuentes se marcan y el artículo no se publica solo.
 *
 * Claves de site_settings (privadas): 'blog_ai' = configuración; 'blog_ai_runs' = historial (últimas 60 ejecuciones).
 */

export const CORPORATE_AUTHOR = 'Equipo editorial de Energy Solutions Ecuador';
export const BLOG_AI_MODEL = 'claude-opus-5-5';
// Precio de lista por millón de tokens (USD) y por búsqueda web; sirve para el tope mensual.
export const PRICING = { inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, perSearch: 0.01 };
/** Costo estimado de una generación con búsqueda, para no empezar una que supere el tope. */
export const ESTIMATED_RUN_USD = 0.8;

const CATEGORY_NAMES = BLOG_CATEGORIES.map((c) => c.name) as [string, ...string[]];
export type Category = (typeof CATEGORY_NAMES)[number];

export type TopicId = 'avances' | 'casos' | 'tecnologias' | 'tendencias' | 'almacenamiento' | 'movilidad' | 'eficiencia' | 'alianzas';
export type Topic = { id: TopicId; label: string; category: Category; web: boolean; needs?: 'projects' | 'alliances'; guide: string };
export const BLOG_TOPICS: Topic[] = [
  { id: 'avances', label: 'Avances de nuestros proyectos fotovoltaicos', category: 'Energía solar industrial', web: false, needs: 'projects',
    guide: 'Cuenta el estado y los hitos de uno o más proyectos registrados: solo lo que dicen sus fichas (estado, fecha, capacidad, tecnología, alcance).' },
  { id: 'casos', label: 'Casos de éxito de Energy Solutions', category: 'Casos de éxito', web: false, needs: 'projects',
    guide: 'Caso de éxito de un proyecto registrado: reto del cliente, solución técnica y resultados que figuren en la ficha. Sin resultados registrados, no los menciones.' },
  { id: 'tecnologias', label: 'Nuevas tecnologías solares', category: 'Innovación tecnológica', web: true,
    guide: 'Novedades recientes en módulos, inversores, estructuras o monitoreo, con fuentes; relaciónalas con su aplicación en Ecuador.' },
  { id: 'tendencias', label: 'Tendencias energéticas nacionales e internacionales', category: 'Regulación eléctrica ecuatoriana', web: true,
    guide: 'Tendencias y noticias energéticas recientes de Ecuador y del mundo, con fuentes y fechas; explica qué significan para empresas y hogares ecuatorianos.' },
  { id: 'almacenamiento', label: 'Almacenamiento energético y sistemas de respaldo', category: 'Almacenamiento energético', web: true,
    guide: 'Baterías, sistemas híbridos y respaldo ante cortes: criterios técnicos y novedades con fuentes.' },
  { id: 'movilidad', label: 'Movilidad eléctrica', category: 'Movilidad eléctrica', web: true,
    guide: 'Vehículos eléctricos y carga con energía solar: novedades con fuentes y su relación con la generación propia.' },
  { id: 'eficiencia', label: 'Eficiencia energética industrial, comercial y residencial', category: 'Eficiencia energética', web: true,
    guide: 'Prácticas y tecnologías de eficiencia energética por segmento, con fuentes cuando cites datos.' },
  { id: 'alianzas', label: 'Alianzas estratégicas y novedades empresariales', category: 'Casos de éxito', web: false, needs: 'alliances',
    guide: 'Solo relaciones comerciales verificadas (campo «relationship» de las marcas) y novedades registradas en la plataforma. Nunca afirmes una alianza que no figure.' },
];
export const topicById = (id: string) => BLOG_TOPICS.find((t) => t.id === id) ?? null;

export const LENGTHS = {
  breve: { label: 'Breve (600–800 palabras)', words: '600 a 800', maxTokens: 12000 },
  estandar: { label: 'Estándar (900–1 300 palabras)', words: '900 a 1 300', maxTokens: 16000 },
  extenso: { label: 'Extenso (1 500–2 000 palabras)', words: '1 500 a 2 000', maxTokens: 20000 },
} as const;
export type Length = keyof typeof LENGTHS;
export const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export const ConfigSchema = z.object({
  enabled: z.boolean(),
  weekday: z.number().int().min(1).max(7),           // 1 = lunes … 7 = domingo
  hour: z.number().int().min(0).max(23),             // hora de Ecuador
  topics: z.array(z.enum(BLOG_TOPICS.map((t) => t.id) as [TopicId, ...TopicId[]])).min(1, 'Elige al menos una categoría de contenido'),
  autoPublish: z.boolean(),
  length: z.enum(Object.keys(LENGTHS) as [Length, ...Length[]]),
  projects: z.array(z.string().min(1).max(100)).max(20),
  brands: z.array(z.string().min(1).max(100)).max(20),
  monthlyBudgetUsd: z.number().min(1, 'El tope mensual mínimo es USD 1').max(100, 'El tope mensual máximo es USD 100'),
  /** Tema único para la ejecución semanal de una semana concreta (se usa una vez). */
  next: z.object({ week: z.string().regex(/^\d{4}-W\d{2}$/), subject: z.string().min(5).max(200), topic: z.string().max(30) }).nullable(),
});
export type BlogAiConfig = z.infer<typeof ConfigSchema>;

export const DEFAULT_CONFIG: BlogAiConfig = {
  enabled: true, weekday: 1, hour: 8, topics: BLOG_TOPICS.map((t) => t.id), autoPublish: false, length: 'estandar',
  projects: ['empacreci', 'ferdera', 'exportacabrit'], brands: [], monthlyBudgetUsd: 10,
  // Primer artículo pedido por Gerencia: semana del 7 al 13 de diciembre de 2026.
  next: { week: '2026-W50', subject: 'Energy Solutions impulsa la transformación energética de la industria camaronera ecuatoriana', topic: 'casos' },
};
/** Lee la configuración guardada; lo que falte o no sea válido toma el valor por defecto. */
export function readConfig(raw: unknown): BlogAiConfig {
  const merged = { ...DEFAULT_CONFIG, ...(raw && typeof raw === 'object' ? raw : {}) };
  const p = ConfigSchema.safeParse(merged);
  return p.success ? p.data : DEFAULT_CONFIG;
}

const nums = (fd: FormData, k: string) => Number(String(fd.get(k) ?? '').replace(',', '.'));
/** Formulario de /admin/blog/automatizacion → configuración. Conserva el tema pendiente (`next`) que ya existía. */
export function parseConfigForm(fd: FormData, prev: BlogAiConfig): { data: BlogAiConfig } | { error: string } {
  const p = ConfigSchema.safeParse({
    enabled: fd.get('enabled') === 'on', weekday: nums(fd, 'weekday'), hour: nums(fd, 'hour'),
    topics: fd.getAll('topics').map(String), autoPublish: fd.get('autoPublish') === 'on', length: String(fd.get('length') ?? ''),
    projects: fd.getAll('projects').map(String), brands: fd.getAll('brands').map(String),
    monthlyBudgetUsd: nums(fd, 'monthlyBudgetUsd'), next: fd.get('keep_next') === 'on' ? prev.next : null,
  });
  return p.success ? { data: p.data } : { error: p.error.issues[0]?.message ?? 'Configuración no válida' };
}

// ---------------------------------------------------------------- Calendario (hora de Ecuador, UTC−5 sin horario de verano)
const EC_MS = 5 * 3600_000;
const ecDate = (d: Date) => new Date(d.getTime() - EC_MS); // sus campos UTC son la hora local de Ecuador
/** Semana ISO en Ecuador, p. ej. «2026-W50». */
export function weekKey(now: Date): string {
  const d = ecDate(now);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dow);
  const year = t.getUTCFullYear();
  const week = Math.ceil(((t.getTime() - Date.UTC(year, 0, 1)) / 86400_000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}
/** Momento (UTC) de la generación de la semana que contiene `now`. */
export function slotOf(now: Date, cfg: Pick<BlogAiConfig, 'weekday' | 'hour'>): Date {
  const d = ecDate(now);
  const dow = d.getUTCDay() || 7;
  const monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (dow - 1));
  return new Date(monday + (cfg.weekday - 1) * 86400_000 + cfg.hour * 3600_000 + EC_MS);
}
export const monthKey = (now: Date) => ecDate(now).toISOString().slice(0, 7);

// ---------------------------------------------------------------- Historial y costos
export type RunStatus = 'ok' | 'error' | 'omitido' | 'en_curso';
export type BlogAiRun = {
  id: string; at: string; kind: 'semanal' | 'manual'; week: string; status: RunStatus; topic: string; subject: string | null;
  post_id: string | null; title: string | null; published: boolean; cost_usd: number; input_tokens: number; output_tokens: number;
  searches: number; sources: number; notes: string[]; error: string | null; actor: string | null;
  /** Versión del generador: los fallos de una versión anterior (ya corregida) no agotan los intentos de la semana. */
  v?: number;
};
export const GENERATOR_VERSION = 2;
export const readRuns = (raw: unknown): BlogAiRun[] => (raw && typeof raw === 'object' && Array.isArray((raw as { runs?: unknown }).runs) ? (raw as { runs: BlogAiRun[] }).runs : []);
export const MAX_RUNS = 60;
export const STALE_MS = 20 * 60_000; // una ejecución «en curso» más vieja se considera caída

export type Usage = { input: number; output: number; cacheRead: number; searches: number };
export const costOf = (u: Usage) =>
  Math.round(((u.input * PRICING.inputPerM + u.output * PRICING.outputPerM + u.cacheRead * PRICING.cacheReadPerM) / 1e6 + u.searches * PRICING.perSearch) * 10000) / 10000;
export const monthSpend = (runs: BlogAiRun[], now: Date) => runs.filter((r) => monthKey(new Date(r.at)) === monthKey(now)).reduce((a, r) => a + (r.cost_usd || 0), 0);
export const budgetLeft = (runs: BlogAiRun[], cfg: BlogAiConfig, now: Date) => Math.max(0, cfg.monthlyBudgetUsd - monthSpend(runs, now));

/** ¿Toca generar el artículo semanal? Una sola vez por semana; ante un error se reintenta como máximo 2 veces. */
export function weeklyDue(now: Date, cfg: BlogAiConfig, runs: BlogAiRun[]): { due: true; week: string } | { due: false; reason: string } {
  if (!cfg.enabled) return { due: false, reason: 'automatización desactivada' };
  const week = weekKey(now);
  if (now < slotOf(now, cfg)) return { due: false, reason: 'aún no llega el día y la hora programados' };
  const mine = runs.filter((r) => r.kind === 'semanal' && r.week === week);
  if (mine.some((r) => r.status === 'ok')) return { due: false, reason: 'el artículo de esta semana ya se generó' };
  if (mine.some((r) => r.status === 'en_curso' && now.getTime() - Date.parse(r.at) < STALE_MS)) return { due: false, reason: 'hay una generación en curso' };
  if (mine.filter((r) => (r.status === 'error' || r.status === 'en_curso') && (r.v ?? 1) === GENERATOR_VERSION).length >= 2) return { due: false, reason: 'dos intentos fallidos esta semana' };
  return { due: true, week };
}

/** Temas que se pueden tratar con lo que hay registrado. */
export function eligibleTopics(ctx: Pick<BlogContext, 'projects' | 'brands'>): TopicId[] {
  return BLOG_TOPICS.filter((t) => t.needs === 'projects' ? ctx.projects.length > 0 : t.needs === 'alliances' ? ctx.brands.some((b) => b.relationship) : true).map((t) => t.id);
}
/** Tema de la semana: el pendiente de esa semana, o la categoría habilitada usada hace más tiempo (rotación). */
export function pickWeeklyTopic(cfg: BlogAiConfig, runs: BlogAiRun[], eligible: TopicId[], week: string): { topic: TopicId; subject: string | null } | null {
  if (cfg.next && cfg.next.week === week) return { topic: (topicById(cfg.next.topic)?.id ?? 'casos'), subject: cfg.next.subject };
  const options = cfg.topics.filter((t) => eligible.includes(t));
  if (!options.length) return null;
  const last = (t: string) => Math.max(0, ...runs.filter((r) => r.topic === t && r.status === 'ok').map((r) => Date.parse(r.at)));
  return { topic: [...options].sort((a, b) => last(a) - last(b))[0], subject: null };
}

// ---------------------------------------------------------------- Contexto que recibe el modelo (solo datos públicos)
export type BlogContext = {
  today: string;
  projects: (Project & { warnings: string[] })[];
  brands: Brand[];
  services: Pick<Service, 'slug' | 'name' | 'summary'>[];
  recent: { title: string; slug: string; category: string }[];
};

/** Cifras del registro que no cuadran entre sí: el modelo no debe usarlas y Gerencia las ve en el historial. */
export function projectWarnings(p: Project): string[] {
  const w: string[] = [];
  const mw = p.title.match(/(\d+(?:[.,]\d+)?)\s*MW/i);
  if (mw && p.capacity_kwp != null) {
    const fromTitle = Number(mw[1].replace(',', '.')) * 1000;
    if (Math.abs(fromTitle - p.capacity_kwp) / fromTitle > 0.1) w.push(`${p.title}: el título indica ${mw[1]} MW y la capacidad registrada es ${p.capacity_kwp} kWp (¿unidad equivocada?).`);
  }
  if (p.capacity_kwp && p.inverter_kw && (p.inverter_kw / p.capacity_kwp < 0.5 || p.inverter_kw / p.capacity_kwp > 1.5) && !mw)
    w.push(`${p.title}: la potencia de inversores (${p.inverter_kw} kW) no guarda proporción con la capacidad (${p.capacity_kwp} kWp).`);
  if (mw && p.inverter_kw) {
    const kwp = Number(mw[1].replace(',', '.')) * 1000;
    if (p.inverter_kw / kwp < 0.5 || p.inverter_kw / kwp > 1.5) w.push(`${p.title}: la potencia de inversores (${p.inverter_kw} kW) no guarda proporción con ${mw[1]} MW.`);
  }
  if (p.annual_savings_usd && p.annual_generation_kwh && p.annual_savings_usd / p.annual_generation_kwh > 0.3)
    w.push(`${p.title}: el ahorro anual (USD ${p.annual_savings_usd}) equivale a más de USD 0,30 por kWh generado: revisa la cifra.`);
  return w;
}

export function buildContext(input: { now: Date; projects: Project[]; brands: Brand[]; services: Service[]; posts: { title: string; slug: string; category: string }[] }): BlogContext {
  return {
    today: ecDate(input.now).toISOString().slice(0, 10),
    projects: input.projects.filter((p) => p.published && !p.is_placeholder).map((p) => ({ ...p, warnings: projectWarnings(p) })),
    brands: input.brands.filter((b) => b.published),
    services: input.services.filter((s) => !s.isPlaceholder).map(({ slug, name, summary }) => ({ slug, name, summary })),
    recent: input.posts.slice(0, 20),
  };
}

/** Texto compacto del contexto para el modelo (sin coordenadas ni URLs de imágenes). */
export function contextForPrompt(ctx: BlogContext, highlight: { projects: string[]; brands: string[] }) {
  const STATUS: Record<string, string> = { en_desarrollo: 'en desarrollo', en_construccion: 'en construcción', operativo: 'operativo', finalizado: 'finalizado' };
  return JSON.stringify({
    fecha_de_hoy: ctx.today,
    proyectos: ctx.projects.map((p) => ({
      slug: p.slug, titulo: p.title, destacar: highlight.projects.includes(p.slug), cliente: p.client_name, segmento: p.segment, industria: p.industry,
      ubicacion: [p.city, p.province].filter(Boolean).join(', ') || null, estado: STATUS[p.status] ?? p.status, ejecucion: p.executed_on,
      capacidad_kwp: p.capacity_kwp, inversores_kw: p.inverter_kw, paneles: p.panel_count, instalacion: p.installation_type, tecnologia: p.technology,
      generacion_anual_kwh: p.annual_generation_kwh, generacion_medida: p.generation_is_measured, ahorro_anual_usd: p.annual_savings_usd, co2_evitado_t_ano: p.co2_avoided_t,
      descripcion: p.description?.slice(0, 2500) ?? null, testimonio: p.testimonial, autor_testimonio: p.testimonial_author, tiene_foto: !!p.cover,
      cifras_no_confiables: p.warnings,
    })),
    marcas: ctx.brands.map((b) => ({ slug: b.slug, nombre: b.name, destacar: highlight.brands.includes(b.slug), descripcion: b.description?.slice(0, 600) ?? null, relacion_comercial_verificada: b.relationship })),
    servicios: ctx.services,
    articulos_recientes: ctx.recent.map((r) => r.title),
  });
}

// ---------------------------------------------------------------- Salida del modelo y validación
export const CTAS = {
  calculadora: { href: '/calculadora', label: 'Calcula tu sistema solar' },
  contacto: { href: '/contacto', label: 'Habla con un especialista' },
  industrial: { href: '/cotizacion-industrial', label: 'Solicita una cotización industrial' },
  servicios: { href: '/servicios', label: 'Conoce nuestros servicios' },
} as const;
export type CtaId = keyof typeof CTAS;

export const ArticleOut = z.object({
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  category: z.enum(CATEGORY_NAMES),
  body_md: z.string(),
  seo_title: z.string(),
  seo_description: z.string(),
  keywords: z.array(z.string()),
  cover_project_slug: z.string().nullable(),
  cta: z.enum(Object.keys(CTAS) as [CtaId, ...CtaId[]]),
  cta_text: z.string(),
  source_ids: z.array(z.number().int()),
  review_notes: z.array(z.string()),
});
export type ArticleOut = z.infer<typeof ArticleOut>;
export type Source = { id: number; url: string; title: string; published: string | null };

const clip = (s: string, max: number) => {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[,.;:—-]+$/, '')}…`;
};

/** Números «1.584.000», «1,6», «487,5» o «1.25» → valores posibles (formato ecuatoriano e internacional). */
function numberValues(tok: string): number[] {
  const out = new Set<number>();
  const es = tok.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const en = tok.replace(/,(?=\d{3}(\D|$))/g, '');
  for (const s of [es, en, tok.replace(/[.,]/g, '')]) { const n = Number(s); if (Number.isFinite(n)) out.add(n); }
  return [...out];
}
const NUM = /\d+(?:[.,]\d+)*/g;
/** Cifras del cuerpo que no aparecen en el contexto, en la investigación ni en las fuentes (±1 %, con conversiones de unidad). */
export function unsupportedNumbers(body: string, evidence: string): string[] {
  const known: number[] = [];
  for (const m of evidence.matchAll(NUM)) for (const v of numberValues(m[0])) known.push(v, v / 1000, v * 1000, v / 1e6, v * 1e6);
  const text = body.replace(/\]\([^)]*\)/g, ']'); // las URL de los enlaces no cuentan
  const bad = new Set<string>();
  for (const m of text.matchAll(NUM)) {
    const vals = numberValues(m[0]);
    if (vals.some((v) => (Number.isInteger(v) && v <= 12) || (v >= 1990 && v <= 2100 && Number.isInteger(v)))) continue; // conteos y años
    if (!vals.some((v) => known.some((k) => k === v || (k !== 0 && Math.abs(k - v) / Math.abs(k) <= 0.01)))) bad.add(m[0]);
  }
  return [...bad];
}

export type Finalized = { input: BlogPostInput; notes: string[]; usedSources: Source[]; safeToPublish: boolean };

/**
 * Convierte la salida del modelo en un artículo del blog: recorta a los límites del panel, deja una URL única,
 * quita imágenes y enlaces no permitidos, agrega la llamada a la acción y las fuentes, y anota todo lo que Gerencia
 * debe revisar. Solo es publicable sin revisión si no hay ninguna observación.
 */
export function finalizeArticle(out: ArticleOut, o: {
  ctx: BlogContext; sources: Source[]; research: string; existingSlugs: string[]; covers: Record<string, string>; topic: Topic; now: Date;
}): Finalized {
  const modelNotes = out.review_notes.map((n) => n.trim()).filter(Boolean);
  const notes = [...modelNotes];
  const allowedInternal = new Set(['/calculadora', '/contacto', '/servicios', '/cotizacion-industrial', '/proyectos', '/marcas', '/financiamiento', '/blog',
    '/soluciones/residencial', '/soluciones/comercial', '/soluciones/industrial',
    ...o.ctx.services.map((s) => `/servicios/${s.slug}`), ...o.ctx.projects.map((p) => `/proyectos/${p.slug}`), ...o.ctx.recent.map((r) => `/blog/${r.slug}`)]);
  const used = o.sources.filter((s) => out.source_ids.includes(s.id));
  const allowedExternal = new Set(used.map((s) => s.url));
  let body = out.body_md.replace(/\r\n/g, '\n')
    .replace(/^#\s+.*\n+/, '')                                     // el título ya va aparte
    .replace(/\n#{1,3}\s*(Fuentes|Referencias)[\s\S]*$/i, '')      // las fuentes las agrega el sistema
    .replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, '')                     // sin imágenes externas
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label: string, href: string) => {
      const path = href.replace(/[?#].*$/, '').replace(/\/$/, '') || '/';
      if (href.startsWith('/') ? allowedInternal.has(path) : allowedExternal.has(href)) return all;
      notes.push(`Se quitó un enlace no verificado: ${href}`);
      return label;
    })
    .replace(/\n{3,}/g, '\n\n').trim();

  const evidence = `${contextForPrompt(o.ctx, { projects: [], brands: [] })}\n${o.research}\n${used.map((s) => `${s.title} ${s.published ?? ''}`).join('\n')}`;
  const bad = unsupportedNumbers(body, evidence);
  if (bad.length) notes.push(`Cifras sin respaldo en los datos registrados ni en las fuentes: ${bad.slice(0, 12).join(', ')}. Verifícalas o elimínalas antes de publicar.`);
  if (o.topic.web && !used.length) notes.push('El tema requiere fuentes externas y el artículo no cita ninguna.');
  for (const p of o.ctx.projects) for (const w of p.warnings) if (body.includes(p.title) || out.cover_project_slug === p.slug) notes.push(`Dato del registro por revisar: ${w}`);

  // Fotos reales de los proyectos publicados que el artículo menciona (galería; la portada ya va arriba).
  const mentioned = o.ctx.projects.filter((p) => body.includes(p.title) || body.includes(`/proyectos/${p.slug}`) || out.cover_project_slug === p.slug);
  const photos = mentioned.flatMap((p) => p.gallery.filter((u) => u !== p.cover).slice(0, 1)
    .map((u) => `![${clip(`${p.title}${p.city ? ` · ${p.city}` : ''}`, 120).replace(/[[\]]/g, '')}](${u})`)).slice(0, 2);
  if (photos.length) {
    const parts = body.split(/\n(?=## )/);
    // Una foto después de cada una de las primeras secciones (nunca antes de la entradilla).
    photos.forEach((ph, i) => { const at = Math.min(i + 1, parts.length - 1); parts[at] = `${parts[at].trimEnd()}\n\n${ph}\n`; });
    body = parts.join('\n');
  }

  const cta = CTAS[out.cta];
  body += `\n\n---\n\n**${clip(out.cta_text, 220)}** [${cta.label}](${cta.href})`;
  if (used.length) {
    const consulted = ecDate(o.now).toISOString().slice(0, 10);
    body += `\n\n## Fuentes consultadas\n\n${used.map((s) => `- [${clip(s.title, 140).replace(/[[\]]/g, '')}](${s.url}) — ${hostOf(s.url)}${s.published ? `, ${s.published}` : ', fecha no indicada'}. Consultado el ${consulted}.`).join('\n')}`;
  }

  let slug = slugify(out.slug || out.title).slice(0, 90).replace(/-+$/, '') || slugify(out.title).slice(0, 90);
  if (o.existingSlugs.includes(slug)) { let i = 2; while (o.existingSlugs.includes(`${slug}-${i}`)) i++; slug = `${slug}-${i}`; }
  const fallback = mentioned.find((p) => o.covers[p.slug]);
  const cover = out.cover_project_slug && o.covers[out.cover_project_slug] ? o.covers[out.cover_project_slug] : fallback ? o.covers[fallback.slug] : null;
  if (out.cover_project_slug && !o.covers[out.cover_project_slug]) notes.push(`El proyecto «${out.cover_project_slug}» no tiene foto autorizada${cover ? '' : ': el artículo queda sin portada'}.`);

  const input: BlogPostInput = {
    slug, title: clip(out.title, 140), excerpt: clip(out.excerpt, 300), body_md: body.slice(0, 60_000),
    category: CATEGORY_NAMES.includes(out.category) ? out.category : o.topic.category,
    seo_title: clip(out.seo_title || out.title, 60), seo_description: clip(out.seo_description || out.excerpt, 160),
    seo_keywords: [...new Set(out.keywords.map((k) => k.trim().toLowerCase()).filter((k) => k && k.length <= 60))].slice(0, 10),
    author_name: CORPORATE_AUTHOR, published: false, published_at: null, cover_id: cover,
  };
  const finalNotes = dedupeNotes(notes.slice(modelNotes.length), modelNotes);
  return { input, notes: finalNotes, usedSources: used, safeToPublish: finalNotes.length === 0 };
}
/**
 * Observaciones sin repetir: primero las del sistema (precisas), luego las del modelo que no digan lo mismo.
 * Dos notas se consideran iguales si comparten casi todas sus palabras significativas o sus mismas cifras.
 */
export function dedupeNotes(system: string[], model: string[]): string[] {
  const words = (n: string) => new Set(n.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]{4,}|\d+(?:[.,]\d+)*/g) ?? []);
  const nums = (n: string) => new Set(n.match(/\d+(?:[.,]\d+)*/g)?.map((x) => x.replace(/[.,]/g, '')).filter((x) => x.length >= 3) ?? []);
  const kept: { text: string; w: Set<string>; n: Set<string> }[] = [];
  for (const text of new Set(system)) kept.push({ text, w: words(text), n: nums(text) });
  for (const text of model) {
    const w = words(text), n = nums(text);
    const dup = kept.some((k) => {
      const common = [...w].filter((x) => k.w.has(x)).length;
      const sameNums = n.size > 0 && [...n].every((x) => k.n.has(x));
      return common / Math.max(1, Math.min(w.size, k.w.size)) >= 0.7 || sameNums;
    });
    if (!dup) kept.push({ text, w, n });
  }
  return kept.map((k) => k.text);
}
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
