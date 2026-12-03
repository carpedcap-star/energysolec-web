import type React from 'react';
import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { SEGMENTS } from '@/content/segments';
import { IconArrow, IconBuilding, IconCalc, IconChart, IconFactory, IconHome, IconShield, IconBattery, IconPanel } from '@/components/icons';
import { StatCounter } from '@/components/stat-counter';
import { fmtKwp } from '@/lib/format';
import { getBlock } from '@/lib/content';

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
  const featured = projects.filter((p) => p.featured).slice(0, 3);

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
        <div className="container-site relative grid content-center gap-10 pb-14 pt-28 sm:min-h-[min(92vh,880px)] sm:pb-16 sm:pt-32 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)] lg:items-center xl:gap-16">
          <div className="reveal min-w-0">
            <p className="eyebrow !text-brand">{hero.text('eyebrow')}</p>
            <h1 className="font-display mt-5 [overflow-wrap:anywhere] text-[clamp(1.65rem,8.4vw,2.6rem)] font-extrabold leading-[1.02] sm:text-6xl lg:text-[clamp(2.6rem,4.6vw,3.9rem)]">
              {hero.text('title')} <span className="text-brand">{hero.text('highlight')}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{hero.text('lead')}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/calculadora" className="btn-primary justify-center">Descubre cuánto puedes ahorrar <IconArrow className="h-4 w-4" /></Link>
              <Link href="#soluciones" className="btn-ghost-dark justify-center">Explora nuestras soluciones</Link>
            </div>
            <p className="mt-5 text-sm text-white/65">
              ¿Prefieres hablar con un especialista?{' '}
              <Link href="/contacto?tema=asesoria" className="inline-flex items-center gap-1 font-semibold text-white underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">Solicita una asesoría <IconArrow className="h-3.5 w-3.5" /></Link>
            </p>
          </div>
          <div className="reveal hidden min-w-0 rounded-3xl border border-white/15 bg-brand-dark/85 p-7 shadow-2xl shadow-black/30 md:block lg:max-w-md lg:justify-self-end" style={{ animationDelay: '.15s' }}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">{calc.text('kicker')}</p>
            <p className="font-display mt-3 text-2xl font-bold leading-tight [overflow-wrap:anywhere]">{calc.text('title')}</p>
            <ul className="mt-6 space-y-3.5 text-sm leading-snug text-white/80">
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
      <section id="soluciones" className="container-site scroll-mt-20 py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">{segs.text('eyebrow')}</p>
          <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">{segs.text('title')}</h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {SEGMENTS.map((s, i) => {
            const Icon = SEG_ICON[s.slug];
            return (
              <Link key={s.slug} href={`/soluciones/${s.slug}`} className={`group relative flex min-h-[340px] flex-col overflow-hidden rounded-3xl p-8 transition hover:-translate-y-1 ${i === 2 ? 'bg-brand-dark text-white' : 'card'}`}>
                <Icon className={`h-10 w-10 ${i === 2 ? 'text-brand' : 'text-brand-accent'}`} />
                <p className={`mt-8 text-xs font-semibold uppercase tracking-[0.18em] ${i === 2 ? 'text-white/55' : 'text-muted'}`}>Energy Solutions</p>
                <h3 className="font-display mt-1 text-3xl font-extrabold">{s.name}</h3>
                <p className={`mt-4 text-[15px] leading-relaxed ${i === 2 ? 'text-white/70' : 'text-muted'}`}>{segBlocks[i].text('lead')}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold">Ver soluciones <IconArrow className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand transition group-hover:scale-x-100" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* BENEFICIOS */}
      <section className="bg-white py-24">
        <div className="container-site grid gap-14 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="eyebrow">{benefits.text('eyebrow')}</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">{benefits.text('title')}</h2>
            <p className="mt-5 whitespace-pre-line leading-relaxed text-muted">{benefits.text('text')}</p>
            <Link href="/nosotros" className="btn-ghost mt-8">Conoce la empresa</Link>
          </div>
          <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">
            {benefits.items('items').map((it, i) => {
              const Icon = BENEFIT_ICONS[i % BENEFIT_ICONS.length];
              return (
                <div key={i} className="bg-white p-7">
                  <Icon className="h-7 w-7 text-brand-accent" />
                  <p className="mt-5 font-semibold">{it.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{it.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PROYECTOS DESTACADOS */}
      {featured.length > 0 && (
        <section className="container-site py-24">
          <div className="flex items-end justify-between gap-6">
            <div><p className="eyebrow">Proyectos</p><h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Proyectos ejecutados</h2></div>
            <Link href="/proyectos" className="btn-ghost hidden sm:inline-flex">Ver portafolio</Link>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {featured.map((p) => (
              <Link key={p.id} href={`/proyectos/${p.slug}`} className="card group overflow-hidden">
                <div className="aspect-[4/3] bg-brand-dark/90 bg-cover bg-center" style={p.cover ? { backgroundImage: `url(${p.cover})` } : undefined} />
                <div className="p-6"><p className="text-xs uppercase tracking-wider text-muted">{p.segment} · {p.province}</p><p className="font-display mt-1 text-xl font-bold">{p.title}</p>{p.capacity_kwp && <p className="mt-2 text-sm text-brand-accent">{fmtKwp(p.capacity_kwp)}</p>}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* MARCAS */}
      {brands.length > 0 && (
        <section className="border-y border-line bg-white py-14">
          <div className="container-site">
            <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted">Tecnología de fabricantes reconocidos</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
              {brands.map((b) => b.logo
                ? <img key={b.id} src={b.logo} alt={b.name} className="h-8 w-auto opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" loading="lazy" />
                : <span key={b.id} className="font-display text-lg font-bold text-ink/45">{b.name}</span>)}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-site py-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand p-10 sm:p-16">
          <IconCalc className="absolute -right-6 -top-6 h-48 w-48 text-brand-dark/10" />
          <h2 className="font-display max-w-2xl text-3xl font-extrabold text-brand-dark sm:text-5xl">{cta.text('title')}</h2>
          <p className="mt-4 max-w-xl text-brand-dark/75">{cta.text('text')}</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/calculadora" className="btn-dark">Calcular mi ahorro</Link><Link href="/contacto?tema=cotizacion" className="btn border border-brand-dark/25 text-brand-dark hover:border-brand-dark">Cotizar mi proyecto</Link></div>
        </div>
      </section>
    </>
  );
}

/**
 * Destellos eléctricos sutiles (amarillo corporativo y azul eléctrico) sobre el fondo de paneles: cada uno aparece un
 * instante, alternando un color cada 10 s (dentro del rango pedido de 8 a 12 s). Solo opacidad y transformaciones (sin repintar la página);
 * se desactivan con prefers-reduced-motion (globals.css).
 */
function HeroSparks() {
  // Dos eventos alternos (amarillo y azul): ciclo de 20 s cada uno, desfasados 10 s → un destello cada 10 s.
  // Los retrasos negativos hacen que el primero aparezca ~2 s después de cargar la página.
  const Y = 'rgba(253,201,19,.55)', B = 'rgba(0,174,239,.5)';
  const sparks: { cls: string; style: React.CSSProperties }[] = [
    { cls: 'hero-spark hero-glow', style: { left: '64%', top: '60%', '--c': Y, '--delay': '-15.6s' } as React.CSSProperties },
    { cls: 'hero-spark hero-streak', style: { left: '52%', top: '70%', '--c': Y, '--delay': '-15.4s' } as React.CSSProperties },
    { cls: 'hero-spark hero-glow', style: { left: '22%', top: '78%', '--c': B, '--delay': '-5.6s' } as React.CSSProperties },
    { cls: 'hero-spark hero-streak', style: { left: '8%', top: '86%', '--c': B, '--delay': '-5.4s' } as React.CSSProperties },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {sparks.map((s, i) => <span key={i} className={s.cls} style={s.style} />)}
    </div>
  );
}

/** Fondo abstracto de módulos solares en perspectiva, ligero (SVG) hasta cargar fotografía real. */
function HeroBackdrop() {
  return (
    <div className="absolute inset-0 -z-10" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,rgba(253,201,19,.22),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(0,130,170,.25),transparent_50%)]" />
      <svg className="absolute bottom-0 left-0 h-[60%] w-full opacity-[0.22]" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice">
        <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0082AA" stopOpacity="0" /><stop offset="1" stopColor="#0082AA" /></linearGradient></defs>
        {Array.from({ length: 9 }).map((_, r) => Array.from({ length: 14 }).map((_, c) => {
          const y = 120 + r * r * 5 + r * 20, h = 8 + r * 4.5, w = 60 + r * 9, x = c * (w + 6) - r * 40 + 30;
          return <path key={`${r}-${c}`} d={`M${x} ${y + h} L${x + w * 0.12} ${y} L${x + w} ${y} L${x + w * 0.88} ${y + h} Z`} fill="url(#g)" stroke="#5fc3e0" strokeOpacity=".35" strokeWidth=".6" />;
        }))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-brand-dark to-transparent" />
    </div>
  );
}
