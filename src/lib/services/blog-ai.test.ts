import { describe, expect, it } from 'vitest';
import type { Project } from '../data/types';
import {
  BLOG_TOPICS, buildContext, GENERATOR_VERSION, costOf, DEFAULT_CONFIG, eligibleTopics, finalizeArticle, parseConfigForm, pickWeeklyTopic, projectWarnings,
  dedupeNotes, readConfig, slotOf, unsupportedNumbers, weekKey, weeklyDue, type ArticleOut, type BlogAiRun, type BlogContext,
} from './blog-ai';
import { PostSchema } from './blog';

const project = (over: Partial<Project> = {}): Project => ({
  id: 'p1', slug: 'empacreci', title: 'EMPACRECI – Planta Fotovoltaica Industrial 1.25 MWP', client_name: 'EMPACRECI', segment: 'industrial',
  industry: 'Procesamiento y exportación de camarón', province: 'Guayas', city: 'Guayaquil', lat: null, lng: null, location_authorized: false,
  capacity_kwp: 1250, inverter_kw: 1250, panel_count: 2000, installation_type: 'Cubierta', technology: ['BIFACIAL', 'ON GRID'],
  annual_generation_kwh: 1_600_000, generation_is_measured: false, annual_savings_usd: null, co2_avoided_t: 487.5, executed_on: '2026-10-01',
  status: 'finalizado', description: 'Módulos AE Solar e inversores KACO.', testimonial: null, testimonial_author: null, cover: '/x.jpg', gallery: [],
  published: true, featured: true, is_placeholder: false, ...over,
});
const run = (over: Partial<BlogAiRun>): BlogAiRun => ({
  id: 'r', at: '2026-12-07T13:00:00Z', kind: 'semanal', week: '2026-W50', status: 'ok', topic: 'casos', subject: null, post_id: null, title: null,
  published: false, cost_usd: 0.5, input_tokens: 0, output_tokens: 0, searches: 0, sources: 0, notes: [], error: null, actor: null, v: GENERATOR_VERSION, ...over,
});
const ctxOf = (projects: Project[] = [project()]): BlogContext =>
  buildContext({ now: new Date('2026-12-07T15:00:00Z'), projects, brands: [], services: [{ slug: 'epc', name: 'EPC', summary: null, description: null, benefits: [], scope: [], segments: [], cover: null, isPlaceholder: false }], posts: [{ title: 'Otro', slug: 'otro', category: 'Casos de éxito' }] });
const out = (over: Partial<ArticleOut> = {}): ArticleOut => ({
  title: 'La industria camaronera apuesta por la energía solar', slug: 'industria-camaronera-energia-solar', excerpt: 'Resumen del caso.',
  category: 'Casos de éxito', body_md: 'La planta de EMPACRECI tiene 1,25 MWp con 2.000 módulos bifaciales y una generación estimada de 1,6 GWh al año.\n\nVer [proyecto](/proyectos/empacreci).',
  seo_title: 'Energía solar en la industria camaronera', seo_description: 'Cómo EMPACRECI incorporó una planta solar.', keywords: ['Energía solar', 'camarón'],
  cover_project_slug: 'empacreci', cta: 'industrial', cta_text: '¿Tu planta necesita reducir costos de energía?', source_ids: [], review_notes: [], ...over,
});
const fin = (o: ArticleOut, extra: Partial<Parameters<typeof finalizeArticle>[1]> = {}) =>
  finalizeArticle(o, { ctx: ctxOf(), sources: [], research: '', existingSlugs: [], covers: { empacreci: 'm1' }, topic: BLOG_TOPICS[1], now: new Date('2026-12-07T15:00:00Z'), ...extra });

describe('blog con IA: calendario', () => {
  it('semana ISO y momento programado en hora de Ecuador', () => {
    expect(weekKey(new Date('2026-12-07T13:00:00Z'))).toBe('2026-W50');
    expect(weekKey(new Date('2026-12-14T04:59:00Z'))).toBe('2026-W50'); // domingo 13, 23:59 en Ecuador
    expect(weekKey(new Date('2026-12-14T05:00:00Z'))).toBe('2026-W51');
    expect(slotOf(new Date('2026-12-10T12:00:00Z'), { weekday: 1, hour: 8 }).toISOString()).toBe('2026-12-07T13:00:00.000Z'); // lunes 08h00 EC
    expect(slotOf(new Date('2026-12-10T12:00:00Z'), { weekday: 5, hour: 15 }).toISOString()).toBe('2026-12-11T20:00:00.000Z');
  });
  it('genera una sola vez por semana, desde el día y la hora elegidos, y reintenta un error como máximo dos veces', () => {
    const cfg = DEFAULT_CONFIG;
    expect(weeklyDue(new Date('2026-12-07T12:30:00Z'), cfg, [])).toEqual({ due: false, reason: 'aún no llega el día y la hora programados' });
    expect(weeklyDue(new Date('2026-12-07T13:05:00Z'), cfg, [])).toEqual({ due: true, week: '2026-W50' });
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), cfg, [run({})]).due).toBe(false);
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), cfg, [run({ status: 'en_curso', at: '2026-12-08T12:20:00Z' })])).toMatchObject({ reason: 'hay una generación en curso' });
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), cfg, [run({ status: 'error' })]).due).toBe(true);
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), cfg, [run({ status: 'error' }), run({ status: 'error' })]).due).toBe(false);
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), cfg, [run({ kind: 'manual' })]).due).toBe(true); // los manuales no cuentan
    // Los fallos de una versión anterior del generador (p. ej. «Country code EC is not supported») no agotan la semana…
    const old = [run({ status: 'error', v: undefined }), run({ status: 'error', v: undefined })];
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), cfg, old)).toEqual({ due: true, week: '2026-W50' });
    // …pero un artículo ya generado sí impide duplicarlo.
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), cfg, [...old, run({})]).due).toBe(false);
    expect(weeklyDue(new Date('2026-12-08T12:30:00Z'), { ...cfg, enabled: false }, []).due).toBe(false);
  });
  it('el tema pendiente se usa en su semana; luego rota la categoría usada hace más tiempo', () => {
    const elig = eligibleTopics(ctxOf());
    expect(elig).not.toContain('alianzas'); // sin relaciones verificadas no hay tema de alianzas
    expect(pickWeeklyTopic(DEFAULT_CONFIG, [], elig, '2026-W50')).toEqual({ topic: 'casos', subject: DEFAULT_CONFIG.next!.subject });
    const cfg = { ...DEFAULT_CONFIG, topics: ['casos', 'movilidad'] as const };
    const runs = [run({ topic: 'casos', at: '2026-12-01T00:00:00Z' }), run({ topic: 'movilidad', at: '2026-11-01T00:00:00Z' })];
    expect(pickWeeklyTopic({ ...cfg, topics: [...cfg.topics] }, runs, elig, '2026-W51')).toEqual({ topic: 'movilidad', subject: null });
    expect(eligibleTopics(ctxOf([]))).not.toContain('casos');
  });
});

describe('blog con IA: configuración y costos', () => {
  it('lee la configuración con valores por defecto y valida el formulario', () => {
    expect(readConfig(null)).toEqual(DEFAULT_CONFIG);
    expect(readConfig({ hour: 99 })).toEqual(DEFAULT_CONFIG);
    expect(readConfig({ autoPublish: true }).autoPublish).toBe(true);
    const fd = new FormData();
    for (const [k, v] of [['weekday', '1'], ['hour', '8'], ['length', 'breve'], ['monthlyBudgetUsd', '5'], ['topics', 'casos'], ['topics', 'movilidad'], ['projects', 'empacreci']]) fd.append(k, v);
    const r = parseConfigForm(fd, DEFAULT_CONFIG);
    expect('data' in r && r.data).toMatchObject({ enabled: false, autoPublish: false, length: 'breve', topics: ['casos', 'movilidad'], next: null });
    fd.delete('topics');
    expect(parseConfigForm(fd, DEFAULT_CONFIG)).toEqual({ error: 'Elige al menos una categoría de contenido' });
  });
  it('costo con precios de lista', () => {
    expect(costOf({ input: 1_000_000, output: 100_000, cacheRead: 0, searches: 5 })).toBe(6.05);
  });
});

describe('blog con IA: nada inventado', () => {
  it('detecta cifras del registro que no cuadran', () => {
    const w = projectWarnings(project({ capacity_kwp: 1.25, inverter_kw: 125, annual_savings_usd: 1_584_000 }));
    expect(w).toHaveLength(3);
    expect(projectWarnings(project())).toEqual([]);
  });
  it('cifras sin respaldo: acepta las del contexto (con conversión de unidades) y marca las demás', () => {
    const ev = '{"capacidad_kwp":1250,"paneles":2000,"generacion_anual_kwh":1600000}';
    expect(unsupportedNumbers('Planta de 1,25 MWp, 2.000 módulos y 1,6 GWh; 3 etapas en 2026.', ev)).toEqual([]);
    expect(unsupportedNumbers('Ahorra 35 % y USD 250.000 al año.', ev)).toEqual(['35', '250.000']);
    expect(unsupportedNumbers('Ver [enlace](/proyectos/x-2048).', ev)).toEqual([]);
  });
  it('arma el artículo: URL única, CTA, portada autorizada, firma corporativa y pasa la validación del panel', () => {
    const r = fin(out(), { existingSlugs: ['industria-camaronera-energia-solar'] });
    expect(r.input.slug).toBe('industria-camaronera-energia-solar-2');
    expect(r.input.cover_id).toBe('m1');
    expect(r.input.author_name).toBe('Equipo editorial de Energy Solutions Ecuador');
    expect(r.input.seo_keywords).toEqual(['energía solar', 'camarón']);
    expect(r.input.body_md).toMatch(/\[Solicita una cotización industrial\]\(\/cotizacion-industrial\)$/);
    expect(r.notes).toEqual([]);
    expect(r.safeToPublish).toBe(true);
    expect(PostSchema.safeParse({ ...r.input, published: false }).success).toBe(true);
  });
  it('quita enlaces e imágenes no verificados, agrega las fuentes con fecha y obliga a revisar', () => {
    const sources = [{ id: 1, url: 'https://www.iea.org/reports/x', title: 'Renewables 2026', published: '2026-10-05' }];
    const r = fin(out({
      body_md: 'Según la IEA, la solar crece. [Informe](https://www.iea.org/reports/x) y [blog falso](https://ejemplo.com/a).\n\n![foto](https://otro.com/f.jpg)\n\nCrece 40 %.\n\n## Fuentes\n- algo',
      source_ids: [1], cover_project_slug: 'ferdera',
    }), { sources, topic: BLOG_TOPICS[2] });
    expect(r.input.body_md).toContain('[Informe](https://www.iea.org/reports/x)');
    expect(r.input.body_md).not.toContain('ejemplo.com');
    expect(r.input.body_md).not.toContain('otro.com');
    expect(r.input.body_md).toMatch(/## Fuentes consultadas\n\n- \[Renewables 2026\]\(https:\/\/www\.iea\.org\/reports\/x\) — iea\.org, 2026-10-05\. Consultado el 2026-12-07\./);
    expect(r.input.cover_id).toBeNull();
    expect(r.notes.join(' ')).toMatch(/enlace no verificado.*ejemplo\.com/);
    expect(r.notes.join(' ')).toMatch(/Cifras sin respaldo.*40/);
    expect(r.safeToPublish).toBe(false);
  });
  it('inserta fotos reales de los proyectos mencionados y usa su portada si el modelo no eligió una', () => {
    const ctx = ctxOf([project({ gallery: ['/x.jpg', '/g1.jpg', '/g2.jpg'] })]);
    const r = fin(out({ cover_project_slug: null, body_md: 'Entradilla sobre EMPACRECI – Planta Fotovoltaica Industrial 1.25 MWP.\n\n## Ingeniería\n\nDiseño.\n\n## Ejecución\n\nObra.' }), { ctx });
    expect(r.input.cover_id).toBe('m1');
    expect(r.input.body_md).toContain('## Ingeniería\n\nDiseño.\n\n![EMPACRECI – Planta Fotovoltaica Industrial 1.25 MWP · Guayaquil](/g1.jpg)\n\n## Ejecución');
    expect(r.input.body_md).not.toContain('](/x.jpg)'); // la portada no se repite dentro del texto
    expect(r.input.body_md.indexOf('/g1.jpg')).toBeGreaterThan(r.input.body_md.indexOf('Entradilla'));
    // Sin mencionar el proyecto, no hay fotos.
    expect(fin(out({ cover_project_slug: null, body_md: 'Texto general.\n\n## Sección\n\nAlgo.' }), { ctx }).input.body_md).not.toContain('![');
  });
  it('no repite observaciones: las del modelo que dicen lo mismo que las del sistema se descartan', () => {
    const sys = ['Dato del registro por revisar: EMPACRECI: el ahorro anual (USD 1584000) equivale a más de USD 0,30 por kWh generado: revisa la cifra.',
      'Se quitó un enlace no verificado: https://a.com/x', 'Se quitó un enlace no verificado: https://b.com/y'];
    const model = ['Revisar el ahorro anual de USD 1.584.000, parece alto.', 'Confirmar la fecha de puesta en marcha con el cliente.', 'Confirmar la fecha de puesta en marcha con el cliente.'];
    expect(dedupeNotes(sys, model)).toEqual([...sys, 'Confirmar la fecha de puesta en marcha con el cliente.']);
    const r = fin(out({ review_notes: ['Verificar la potencia de inversores de 125 kW frente a la capacidad.'] }), { ctx: ctxOf([project({ inverter_kw: 125 })]) });
    expect(r.notes).toHaveLength(1);
    expect(r.notes[0]).toMatch(/^Dato del registro por revisar: .*125 kW/);
  });
  it('un tema de actualidad sin fuentes no se publica solo', () => {
    const r = fin(out({ body_md: 'La movilidad eléctrica avanza en el país y abre oportunidades para cargar con energía solar propia.' }), { topic: BLOG_TOPICS[5] });
    expect(r.notes).toContain('El tema requiere fuentes externas y el artículo no cita ninguna.');
  });
});
