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
import { PhotoLayers } from '@/components/photo-card';
import { PointerGlow } from '@/components/pointer-glow';
import { ILLUSTRATIONS, photoPicker, photoPool } from '@/lib/services/visuals';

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
  // Fotos de fondo: la cargada en el panel; si no, una foto real de un proyecto publicado (sin repetir); si no, una ilustración.
  const take = photoPicker(photoPool(projects));
  const segPhotos = SEGMENTS.map((s) => take(segs.image(`image_${s.slug}`)?.url, photoPool(projects, s.slug)) ?? ILLUSTRATIONS[s.slug]);
  const benefitPhotos = [
    benefits.image('image1')?.url ?? ILLUSTRATIONS.monitoreo,
    benefits.image('image2')?.url ?? ILLUSTRATIONS.baterias,
    take(benefits.image('image3')?.url, photoPool(projects, 'industrial')) ?? take(),
    take(benefits.image('image4')?.url) ?? ILLUSTRATIONS.comercial,
  ];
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

      {/* UNIDADES DE NEGOCIO — tarjetas fotográficas completas; toda la tarjeta es el enlace */}
      <PointerGlow />
      <section id="soluciones" className="container-site scroll-mt-20 py-16 lg:py-20">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p className="eyebrow">{segs.text('eyebrow')}</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl lg:text-5xl">{segs.text('title')}</h2>
          </div>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SEGMENTS.map((s, i) => {
            const Icon = SEG_ICON[s.slug];
            return (
              <div key={s.slug} data-reveal data-reveal-delay={String(i * 0.08)} className="min-w-0">
                <Link href={`/soluciones/${s.slug}`} className="photo-card flex h-full min-h-[400px] flex-col rounded-3xl bg-brand-dark p-7 text-white shadow-lg shadow-brand-dark/10 sm:min-h-[440px] sm:p-8 lg:min-h-[500px]">
                  <PhotoLayers src={segPhotos[i]} sizes="(min-width: 768px) 33vw, 100vw" />
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm"><Icon className="h-6 w-6 text-brand" /></span>
                  <div className="mt-auto pt-16">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">Energy Solutions</p>
                    <h3 className="font-display mt-1 text-3xl font-extrabold [overflow-wrap:anywhere] sm:text-[2rem]">{s.name}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-white/85">{segBlocks[i].text('lead')}</p>
                    <span className="mt-6 inline-flex items-center gap-3 text-[15px] font-semibold">
                      Ver soluciones
                      <span className="photo-card__arrow grid h-10 w-10 place-items-center rounded-full border border-white/35 bg-white/10 backdrop-blur-sm"><IconArrow className="h-4 w-4" /></span>
                    </span>
                  </div>
                  <span aria-hidden className="photo-card__line absolute inset-x-0 bottom-0 h-1 bg-brand" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* POR QUÉ ENERGY SOLUTIONS — cuatro recuadros con foto interpretativa */}
      <section className="bg-white py-16 lg:py-20">
        <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)] lg:items-center lg:gap-14">
          <div data-reveal className="min-w-0">
            <p className="eyebrow">{benefits.text('eyebrow')}</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">{benefits.text('title')}</h2>
            <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-muted">{benefits.text('text')}</p>
            <Link href="/nosotros" className="btn-ghost mt-8">Conoce la empresa <IconArrow className="h-4 w-4" /></Link>
          </div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {benefits.items('items').map((it, i) => {
              const Icon = BENEFIT_ICONS[i % BENEFIT_ICONS.length];
              return (
                <div key={i} data-reveal data-reveal-delay={String(i * 0.07)} className="min-w-0">
                  <div className="photo-card flex h-full min-h-[230px] flex-col rounded-2xl bg-brand-dark p-6 text-white sm:min-h-[260px]">
                    <PhotoLayers src={benefitPhotos[i]} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" />
                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm"><Icon className="h-5 w-5 text-brand" /></span>
                    <div className="mt-auto pt-10">
                      <p className="text-lg font-semibold">{it.title}</p>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-white/80">{it.text}</p>
                    </div>
                    <span aria-hidden className="photo-card__line absolute inset-x-0 bottom-0 h-0.5 bg-brand" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PROYECTOS — solo publicados y con lo autorizado por cada cliente (toPublicProject) */}
      {featured.length > 0 && (
        <section className="bg-surface py-16 lg:py-20">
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
        <section className="border-y border-line bg-white py-16 lg:py-20">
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
      <section className="container-site py-16 lg:py-20">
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
