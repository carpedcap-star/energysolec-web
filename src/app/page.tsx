import type React from 'react';
import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { SEGMENTS } from '@/content/segments';
import { IconArrow, IconBuilding, IconCalc, IconChart, IconFactory, IconHome, IconShield, IconBattery, IconPanel } from '@/components/icons';
import { StatCounter } from '@/components/stat-counter';
import { ProjectShowcase } from '@/components/project-card';
import { BrandWall } from '@/components/brand-wall';
import { getBlock } from '@/lib/content';
import { HeroBackdrop, HeroSparks } from '@/components/hero-backdrop';

export const revalidate = 300;

const SEG_ICON = { residencial: IconHome, comercial: IconBuilding, industrial: IconFactory };

export default async function Home() {
  const store = getStore();
  const [stats, projects, brands, hero, calc, segs, benefits, cta, ...segBlocks] = await Promise.all([
    store.listStats(), store.listProjects(), store.listBrands(),
    getBlock('home', 'hero'), getBlock('home', 'calc_card'), getBlock('home', 'segments'), getBlock('home', 'benefits'), getBlock('home', 'cta'),
    ...SEGMENTS.map((s) => getBlock(`soluciones-${s.slug}`, 'main')),
  ]);
  const heroImg = hero.image('image');
  const BENEFIT_ICONS = [IconChart, IconBattery, IconFactory, IconShield];
  const CALC_ICONS = [IconPanel, IconChart, IconShield];
  const verified = stats.filter((s) => s.verified);
  // Destacados primero; si Gerencia aún no marca ninguno, los publicados de mayor potencia.
  const featured = (projects.some((p) => p.featured) ? projects.filter((p) => p.featured) : [...projects].sort((a, b) => (b.capacity_kwp ?? 0) - (a.capacity_kwp ?? 0))).slice(0, 3);

  return (
    <>
      {/* HERO — content_blocks home.hero; con foto real se usa de fondo, si no, el fondo gráfico */}
      <section className="relative isolate overflow-hidden bg-brand-dark text-white">
        {heroImg ? (
          <div className="absolute inset-0 -z-10">
            <img src={heroImg.url} alt={hero.text('imageAlt')} className="h-full w-full object-cover" fetchPriority="high" />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-dark/95 via-brand-dark/75 to-brand-dark/40" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-brand-dark to-transparent" />
          </div>
        ) : <HeroBackdrop />}
        <HeroSparks />
        <div className="container-site relative grid content-center gap-10 pb-14 pt-28 sm:min-h-[min(84vh,800px)] sm:pb-16 sm:pt-32 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)] lg:items-center xl:gap-16">
          <div className="reveal min-w-0">
            <p className="eyebrow !text-brand">{hero.text('eyebrow')}</p>
            <h1 className="font-display mt-5 [overflow-wrap:anywhere] text-[clamp(1.65rem,8.4vw,2.6rem)] font-extrabold leading-[1.02] sm:text-6xl lg:text-[clamp(2.6rem,4.6vw,3.9rem)]">
              {hero.text('title')} <span className="text-brand">{hero.text('highlight')}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80 sm:text-xl">{hero.text('lead')}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/calculadora" className="btn-primary justify-center">Descubre cuánto puedes ahorrar <IconArrow className="h-4 w-4" /></Link>
              <Link href="#soluciones" className="btn-ghost-dark justify-center">Explora nuestras soluciones</Link>
            </div>
            <p className="mt-5 text-[15px] text-white/70">
              ¿Prefieres hablar con un especialista?{' '}
              <Link href="/contacto?tema=asesoria" className="inline-flex items-center gap-1 font-semibold text-white underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">Solicita una asesoría <IconArrow className="h-3.5 w-3.5" /></Link>
            </p>
          </div>
          <div className="reveal hidden min-w-0 rounded-3xl border border-white/15 bg-brand-dark/85 p-7 shadow-2xl shadow-black/30 md:block lg:max-w-md lg:justify-self-end" style={{ animationDelay: '.15s' }}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">{calc.text('kicker')}</p>
            <p className="font-display mt-3 text-2xl font-bold leading-tight [overflow-wrap:anywhere]">{calc.text('title')}</p>
            <ul className="mt-6 space-y-3.5 text-[15px] leading-snug text-white/85">
              {calc.list('bullets').map((b, i) => { const Icon = CALC_ICONS[i % CALC_ICONS.length]; return <li key={i} className="flex gap-3"><Icon className="h-5 w-5 shrink-0 text-brand" /> {b}</li>; })}
            </ul>
            <Link href="/calculadora" className="btn-primary mt-6 w-full">{calc.text('button')}</Link>
          </div>
        </div>
      </section>

      {/* CONTADOR — solo indicadores verificados por Gerencia */}
      {verified.length > 0 && (
        <section className="border-b border-line bg-white">
          {/* Columnas iguales en todo el ancho: tantas como indicadores (hasta 7) desde 1280 px; 2, 3 o 4 por fila en móvil y tableta. */}
          <div className="container-site grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 md:grid-cols-4 xl:[grid-template-columns:repeat(var(--stats),minmax(0,1fr))]" style={{ '--stats': Math.min(verified.length, 7) } as React.CSSProperties}>
            {verified.map((s) => <StatCounter key={s.id} value={s.value} unit={s.unit} label={s.label} />)}
          </div>
        </section>
      )}

      {/* UNIDADES DE NEGOCIO */}
      <section id="soluciones" className="container-site scroll-mt-20 py-20 lg:py-24">
        <div data-reveal className="max-w-3xl">
          <p className="eyebrow">{segs.text('eyebrow')}</p>
          <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl lg:text-5xl">{segs.text('title')}</h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {SEGMENTS.map((s, i) => {
            const Icon = SEG_ICON[s.slug];
            return (
              <Link data-reveal data-reveal-delay={String(i * 0.08)} key={s.slug} href={`/soluciones/${s.slug}`} className={`group relative flex min-h-[340px] flex-col overflow-hidden rounded-3xl p-8 transition hover:-translate-y-1 ${i === 2 ? 'bg-brand-dark text-white' : 'card'}`}>
                <Icon className={`h-10 w-10 ${i === 2 ? 'text-brand' : 'text-brand-accent'}`} />
                <p className={`mt-8 text-xs font-semibold uppercase tracking-[0.18em] ${i === 2 ? 'text-white/55' : 'text-muted'}`}>Energy Solutions</p>
                <h3 className="font-display mt-1 text-3xl font-extrabold">{s.name}</h3>
                <p className={`mt-4 text-base leading-relaxed ${i === 2 ? 'text-white/75' : 'text-muted'}`}>{segBlocks[i].text('lead')}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-8 text-[15px] font-semibold">Ver soluciones <IconArrow className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand transition group-hover:scale-x-100" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* BENEFICIOS */}
      <section className="bg-white py-20 lg:py-24">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div data-reveal>
            <p className="eyebrow">{benefits.text('eyebrow')}</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">{benefits.text('title')}</h2>
            <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-muted">{benefits.text('text')}</p>
            <Link href="/nosotros" className="btn-ghost mt-8">Conoce la empresa</Link>
          </div>
          <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">
            {benefits.items('items').map((it, i) => {
              const Icon = BENEFIT_ICONS[i % BENEFIT_ICONS.length];
              return (
                <div key={i} data-reveal data-reveal-delay={String(i * 0.07)} className="bg-white p-7 transition hover:bg-surface">
                  <Icon className="h-7 w-7 text-brand-accent" />
                  <p className="mt-5 text-lg font-semibold">{it.title}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{it.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PROYECTOS — solo publicados y con lo autorizado por cada cliente (toPublicProject) */}
      {featured.length > 0 && (
        <section className="bg-surface py-20 lg:py-24">
          <div className="container-site">
            <div data-reveal className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl"><p className="eyebrow">Proyectos</p><h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl lg:text-5xl">Proyectos ejecutados en Ecuador</h2><p className="mt-4 text-lg text-muted">Sistemas diseñados, instalados y puestos en marcha por nuestro equipo.</p></div>
              <Link href="/proyectos" className="btn-ghost">Ver portafolio completo <IconArrow className="h-4 w-4" /></Link>
            </div>
            <div className="mt-10"><ProjectShowcase projects={featured} /></div>
          </div>
        </section>
      )}

      {/* MARCAS — agrupadas por aplicación; «alianza acreditada» solo con respaldo vigente (toPublicBrand) */}
      {brands.length > 0 && (
        <section className="border-y border-line bg-white py-20">
          <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
            <div data-reveal>
              <p className="eyebrow">Marcas y tecnología</p>
              <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Tecnología de fabricantes reconocidos</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted">Paneles, inversores, baterías, protecciones y estructuras seleccionados para cada aplicación.</p>
              <Link href="/marcas" className="btn-ghost mt-7">Conoce las marcas <IconArrow className="h-4 w-4" /></Link>
            </div>
            <BrandWall brands={brands} compact />
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-site py-20 lg:py-24">
        <div data-reveal className="relative overflow-hidden rounded-[2rem] bg-brand p-8 sm:p-14 lg:p-16">
          <IconCalc className="absolute -right-6 -top-6 h-48 w-48 text-brand-dark/10" />
          <h2 className="font-display max-w-2xl text-3xl font-extrabold text-brand-dark sm:text-5xl">{cta.text('title')}</h2>
          <p className="mt-4 max-w-2xl text-lg text-brand-dark/80">{cta.text('text')}</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/calculadora" className="btn-dark">Calcular mi ahorro</Link><Link href="/contacto?tema=cotizacion" className="btn border border-brand-dark/25 text-brand-dark hover:border-brand-dark">Cotizar mi proyecto</Link></div>
        </div>
      </section>
    </>
  );
}
