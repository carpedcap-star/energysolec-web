import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type React from 'react';
import { SEGMENTS } from '@/content/segments';
import { BACKUP_TIERS, BATTERY_FEATURES, CONTINUITY, COST_COMPONENTS, EPC_STEPS, INDUSTRIAL_CAPABILITIES, SECTORS, SYSTEMS, WITH_WITHOUT_PANELS } from '@/content/landings';
import { brandAppliesTo } from '@/content/brand-groups';
import { LeadForm } from '@/components/lead-form';
import { getStore } from '@/lib/data/store';
import { IconArrow, IconBattery, IconBolt, IconBuilding, IconCalc, IconChart, IconFactory, IconHome, IconLeaf, IconPanel, IconShield, IconSun } from '@/components/icons';
import { getBlock } from '@/lib/content';
import { availableCalcImages, type CalcImageSet } from '@/lib/calculator-images';
import { HeroBackdrop } from '@/components/hero-backdrop';
import { EnergyFlow } from '@/components/energy-flow';
import { SelfConsumptionChart } from '@/components/self-consumption-chart';
import { ProjectShowcase } from '@/components/project-card';
import { BrandWall } from '@/components/brand-wall';
import { WhatsAppButton } from '@/components/whatsapp-button';

export const revalidate = 300;
export const generateStaticParams = () => SEGMENTS.map((s) => ({ segmento: s.slug }));
export async function generateMetadata({ params }: { params: Promise<{ segmento: string }> }): Promise<Metadata> {
  const { segmento } = await params;
  const s = SEGMENTS.find((x) => x.slug === segmento);
  if (!s) return {};
  const b = await getBlock(`soluciones-${s.slug}`, 'main');
  return { title: `Energía solar ${s.name.toLowerCase()} en Ecuador`, description: b.text('lead'), alternates: { canonical: `/soluciones/${s.slug}` } };
}

type Seg = 'residencial' | 'comercial' | 'industrial';

export default async function SegmentPage({ params }: { params: Promise<{ segmento: string }> }) {
  const { segmento } = await params;
  const s = SEGMENTS.find((x) => x.slug === segmento);
  if (!s) notFound();
  const slug = s.slug as Seg;
  const store = getStore();
  const [all, brands, b, faq, media] = await Promise.all([
    store.listProjects(), store.listBrands(),
    getBlock(`soluciones-${slug}`, 'main'), getBlock(`soluciones-${slug}`, 'faq'), getBlock(`soluciones-${slug}`, 'media'),
  ]);
  const projects = all.filter((p) => p.segment === slug).sort((x, y) => Number(y.featured) - Number(x.featured) || (y.capacity_kwp ?? 0) - (x.capacity_kwp ?? 0)).slice(0, 3);
  const segBrands = brands.filter((x) => brandAppliesTo(x.name, slug));
  const imgs = availableCalcImages();
  const photo = media.image('image');
  const industrial = slug === 'industrial';
  const faqs = faq.items('items');
  const waText = `Hola, quisiera información sobre soluciones solares ${s.name.toLowerCase()}es de Energy Solutions Ecuador.`;
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.title, acceptedAnswer: { '@type': 'Answer', text: f.text } })) };

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-brand-dark text-white">
        {photo ? (
          <div className="absolute inset-0 -z-10">
            <img src={photo.url} alt={media.text('imageAlt')} className="h-full w-full object-cover" fetchPriority="high" />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-dark/95 via-brand-dark/80 to-brand-dark/40" />
          </div>
        ) : <HeroBackdrop />}
        <div className="container-site grid gap-10 pb-16 pt-32 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:pb-20 lg:pt-36 xl:gap-14">
          <div className="reveal min-w-0">
            <p className="eyebrow !text-brand">{b.text('eyebrow')}</p>
            <h1 className="font-display mt-4 [overflow-wrap:anywhere] text-[clamp(2rem,7.5vw,2.75rem)] font-extrabold leading-[1.05] sm:text-5xl lg:text-[clamp(2.6rem,3.7vw,3.3rem)]">{b.text('title')}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">{b.text('lead')}</p>
            <ul className="mt-7 flex flex-wrap gap-2" aria-label="Dirigido a">{b.list('audience').map((a) => <li key={a} className="rounded-full border border-white/20 px-3.5 py-1.5 text-sm text-white/85">{a}</li>)}</ul>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {industrial
                ? <><Link href="/cotizacion-industrial" className="btn-primary justify-center">Solicitar estudio de factibilidad <IconArrow className="h-4 w-4" /></Link><a href="#cotizar" className="btn-ghost-dark justify-center">Solicitar propuesta</a></>
                : <><Link href={`/calculadora?segmento=${slug}`} className="btn-primary justify-center">Calcular mi ahorro <IconArrow className="h-4 w-4" /></Link><a href="#cotizar" className="btn-ghost-dark justify-center">{slug === 'comercial' ? 'Solicitar propuesta' : 'Solicitar asesoría'}</a></>}
            </div>
          </div>
          <div className="reveal min-w-0" style={{ animationDelay: '.15s' }}>
            {slug === 'residencial' && <EnergyFlow />}
            {slug !== 'residencial' && (
              <ul className="grid grid-cols-2 gap-3">
                {(industrial ? [['EPC', 'Ingeniería, procura y construcción', IconFactory], ['BESS', 'Almacenamiento a escala industrial', IconBattery], ['MT / AT', 'Subestaciones e interconexión', IconBolt], ['O&M', 'Operación, mantenimiento y SCADA', IconChart]] : [['Autoconsumo', 'Energía solar en horario comercial', IconSun], ['Respaldo', 'Cargas críticas protegidas', IconShield], ['Baterías', 'Almacenamiento y sistemas híbridos', IconBattery], ['Demanda', 'Control de picos de potencia', IconChart]]).map(([k, t, I], i) => {
                  const Icon = I as typeof IconBolt;
                  return (
                    <li key={k as string} className="rounded-2xl border border-white/10 bg-white/[0.05] p-5 transition hover:border-brand/50 hover:bg-white/[0.08]" style={{ animationDelay: `${0.1 * i}s` }}>
                      <Icon className="h-7 w-7 text-brand" />
                      <p className="font-display mt-4 text-xl font-extrabold sm:text-2xl">{k as string}</p>
                      <p className="mt-1 text-sm leading-snug text-white/75">{t as string}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {slug === 'residencial' && <Residencial imgs={imgs} />}
      {slug === 'comercial' && <Comercial imgs={imgs} />}
      {industrial && <Industrial />}

      {/* SOLUCIONES (editables en el panel) */}
      <section className="bg-white py-20 lg:py-24">
        <div className="container-site">
          <Head eyebrow="Soluciones" title={industrial ? 'Alcance de nuestros servicios' : 'Todo lo que podemos hacer por ti'} />
          <div className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {b.items('solutions').map((x, i) => (
              <div key={i} data-reveal data-reveal-delay={String((i % 3) * 0.06)} className="group bg-white p-7 transition hover:bg-surface">
                <p className="font-display text-sm font-bold text-brand-accent">{String(i + 1).padStart(2, '0')}</p>
                <p className="mt-3 text-lg font-semibold">{x.title}</p><p className="mt-2 text-[15px] leading-relaxed text-muted">{x.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROYECTOS del segmento (solo publicados, con lo autorizado) */}
      {projects.length > 0 && (
        <section className="bg-surface py-20 lg:py-24">
          <div className="container-site">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <Head eyebrow="Proyectos" title={industrial ? 'Proyectos industriales destacados' : `Proyectos ${s.name.toLowerCase()}es ejecutados`} />
              <Link href="/proyectos" className="btn-ghost">Ver portafolio <IconArrow className="h-4 w-4" /></Link>
            </div>
            <div className="mt-10"><ProjectShowcase projects={projects} /></div>
          </div>
        </section>
      )}

      {/* MARCAS que aplican al segmento */}
      {segBrands.length > 0 && (
        <section className="border-y border-line bg-white py-20">
          <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
            <div data-reveal>
              <p className="eyebrow">Tecnología</p>
              <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">{industrial ? 'Equipos de escala industrial' : `Marcas para proyectos ${s.name.toLowerCase()}es`}</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted">{industrial ? 'Módulos, inversores y almacenamiento de fabricantes con trayectoria en plantas de gran escala.' : 'Seleccionamos cada equipo según tu aplicación, compatibilidad y respaldo de garantía.'}</p>
              <Link href="/marcas" className="btn-ghost mt-7">Ver todas las marcas <IconArrow className="h-4 w-4" /></Link>
            </div>
            <BrandWall brands={industrial ? sortIndustrial(segBrands) : segBrands} compact />
          </div>
        </section>
      )}

      {/* PREGUNTAS FRECUENTES */}
      {faqs.length > 0 && (
        <section id="preguntas" className="scroll-mt-20 py-20 lg:py-24">
          <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
            <div data-reveal>
              <p className="eyebrow">Preguntas frecuentes</p>
              <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Lo que más nos preguntan</h2>
              <div className="mt-7"><WhatsAppButton text={waText} label="Pregúntanos por WhatsApp" /></div>
            </div>
            <div className="divide-y divide-line rounded-3xl border border-line bg-white">
              {faqs.map((f, i) => (
                <details key={i} className="group p-6 open:bg-surface/60 sm:px-8" {...(i === 0 ? { open: true } : {})}>
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {f.title}<span aria-hidden className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-brand-accent transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-muted">{f.text}</p>
                </details>
              ))}
            </div>
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }} />
        </section>
      )}

      {/* COTIZAR */}
      <section id="cotizar" className="relative isolate scroll-mt-20 overflow-hidden bg-brand-dark py-20 lg:py-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_10%_0%,rgba(253,201,19,.16),transparent_50%),radial-gradient(ellipse_at_90%_100%,rgba(0,130,170,.3),transparent_55%)]" aria-hidden />
        <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div data-reveal className="text-white">
            <p className="eyebrow !text-brand">{b.text('eyebrow')}</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">{b.text('formTitle')}</h2>
            <p className="mt-4 text-lg text-white/75">{b.text('formText')}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {industrial
                ? <Link href="/cotizacion-industrial" className="btn-primary justify-center">Cotización industrial con documentos <IconArrow className="h-4 w-4" /></Link>
                : <Link href={`/calculadora?segmento=${slug}`} className="btn-primary justify-center"><IconCalc className="h-4 w-4" /> Usar la calculadora solar</Link>}
              <WhatsAppButton text={waText} className="btn-ghost-dark justify-center" />
            </div>
          </div>
          <LeadForm source="cotizacion" segment={slug} topic={`Cotización ${s.name}`} dark />
        </div>
      </section>
    </>
  );
}

function Head({ eyebrow, title, text, dark = false, split = false }: { eyebrow: string; title: string; text?: string; dark?: boolean; split?: boolean }) {
  // split: título a la izquierda y texto a la derecha en escritorio, para no dejar media sección vacía.
  return (
    <div data-reveal className={split && text ? 'grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-14' : 'max-w-3xl'}>
      <div className="min-w-0">
        <p className={`eyebrow ${dark ? '!text-brand' : ''}`}>{eyebrow}</p>
        <h2 className="font-display mt-3 text-3xl font-bold [overflow-wrap:anywhere] sm:text-4xl lg:text-[2.6rem] lg:leading-tight">{title}</h2>
      </div>
      {text && <p className={`${split ? 'lg:pb-1' : 'mt-4'} text-lg leading-relaxed ${dark ? 'text-white/75' : 'text-muted'}`}>{text}</p>}
    </div>
  );
}

/** Imagen de la propuesta (render sobre fondo claro) o, si falta, un fondo gráfico; nunca un bloque gris. */
function Illustration({ img, className = '' }: { img?: CalcImageSet[keyof CalcImageSet]; className?: string }) {
  return img
    ? <img src={img.src} width={img.width} height={img.height} alt={img.alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />
    : <div className={`grid h-full min-h-[220px] w-full place-items-center bg-gradient-to-br from-surface to-white ${className}`}><IconPanel className="h-20 w-20 text-brand-accent/30" /></div>;
}

/** Tablero ilustrativo de circuitos respaldados durante un corte (sin cifras). */
function BackedLoads() {
  const loads: [string, boolean][] = [['Iluminación', true], ['Refrigeradora', true], ['Internet y router', true], ['Televisión', true], ['Bomba de agua', true], ['Aire acondicionado', false]];
  return (
    <div data-reveal className="min-w-0 overflow-hidden rounded-3xl bg-brand-dark text-white shadow-2xl shadow-brand-dark/20">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-5 sm:px-8">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Corte de energía</p><p className="font-display mt-1 text-xl font-bold">Cargas respaldadas</p></div>
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm"><span className="h-2 w-2 animate-pulse rounded-full bg-brand" /> Baterías en uso</span>
      </div>
      <ul className="divide-y divide-white/10 px-6 sm:px-8">
        {loads.map(([name, on], i) => (
          <li key={name} data-reveal data-reveal-delay={String(0.1 + i * 0.08)} className="flex items-center justify-between gap-4 py-3.5">
            <span className={`text-[16px] ${on ? '' : 'text-white/50'}`}>{name}</span>
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${on ? 'bg-brand text-brand-dark' : 'bg-white/10 text-white/60'}`}>{on ? 'Encendido' : 'No respaldado'}</span>
          </li>
        ))}
      </ul>
      <p className="border-t border-white/10 px-6 py-4 text-sm text-white/65 sm:px-8">Ejemplo ilustrativo: los circuitos respaldados se definen al dimensionar tu sistema.</p>
    </div>
  );
}

const Check = () => <span aria-hidden className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-black text-brand-dark">✓</span>;

// ---------------------------------------------------------------- Residencial

function Residencial({ imgs }: { imgs: CalcImageSet }) {
  const SCENE_ICON = { day: IconSun, night: IconBattery, outage: IconBolt } as const;
  const goals = SEGMENTS.find((x) => x.slug === 'residencial')?.goals ?? [];
  const GOAL_ICON = [IconChart, IconBattery, IconShield];
  return (
    <>
      {/* Objetivos: llevan a la calculadora con el objetivo elegido */}
      {goals.length > 0 && (
        <section className="border-b border-line bg-white py-12">
          <div className="container-site grid gap-6 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,2fr)] lg:items-center">
            <div data-reveal><p className="eyebrow">¿Qué buscas?</p><p className="font-display mt-2 text-2xl font-bold">Elige tu objetivo y calcula tu sistema.</p></div>
            <div className="grid gap-4 md:grid-cols-3">
              {goals.map((g, i) => {
                const Icon = GOAL_ICON[i % GOAL_ICON.length];
                return (
                  <Link key={g.id} data-reveal data-reveal-delay={String(i * 0.07)} href={`/calculadora?segmento=residencial&objetivo=${g.id}`} className="card group flex gap-4 p-5 transition hover:-translate-y-0.5 hover:border-brand-accent/40 hover:shadow-lg">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand text-brand-dark"><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0"><span className="block text-lg font-semibold">{g.title}</span><span className="mt-1 block text-[15px] leading-snug text-muted">{g.text}</span>
                      <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-accent">Calcular <IconArrow className="h-4 w-4 transition group-hover:translate-x-1" /></span></span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Respaldo ante apagones */}
      <section className="py-20 lg:py-24">
        <div className="container-site grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="min-w-0">
            <Head eyebrow="Respaldo ante apagones" title="Cuando se va la luz, lo esencial sigue encendido" text="Un sistema híbrido detecta el corte y alimenta tus cargas respaldadas desde las baterías, sin que tengas que hacer nada. Con paneles, además, las baterías se recargan con el sol durante el corte." />
            <ul className="mt-8 space-y-4">
              {['Cambio automático al detectar el corte.', 'Tú eliges qué circuitos se respaldan: iluminación, refrigeradora, internet…', 'Monitoreo desde el celular: carga de baterías y consumo en tiempo real.'].map((t, i) => (
                <li key={t} data-reveal data-reveal-delay={String(i * 0.08)} className="flex gap-3 text-[17px] leading-relaxed"><Check /> {t}</li>
              ))}
            </ul>
            <p data-reveal className="mt-8 rounded-2xl border border-brand-accent/25 bg-brand-accent/5 p-5 text-[15px] leading-relaxed text-ink/80">
              <strong className="text-ink">Importante:</strong> el respaldo requiere un inversor híbrido o de respaldo, baterías compatibles y la configuración de las cargas respaldadas. Un sistema On Grid sin baterías se apaga por seguridad durante un corte.
            </p>
          </div>
          <BackedLoads />
        </div>
      </section>

      {/* On Grid, híbrido, Off Grid */}
      <section className="bg-white py-20 lg:py-24">
        <div className="container-site">
          <Head split eyebrow="Tres formas de tener energía solar" title="On Grid, híbrido u Off Grid: cómo funciona cada uno" text="Así se comporta cada sistema de día, de noche y durante un apagón." />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {SYSTEMS.map((x, i) => (
              <article key={x.id} data-reveal data-reveal-delay={String(i * 0.08)} className={`flex min-w-0 flex-col overflow-hidden rounded-3xl border bg-white transition hover:-translate-y-1 hover:shadow-xl ${x.id === 'hybrid' ? 'border-brand ring-2 ring-brand/40' : 'border-line'}`}>
                <div className="relative aspect-[3/2] overflow-hidden bg-surface">
                  <Illustration img={imgs[x.id]} />
                  {x.id === 'hybrid' && <span className="absolute left-4 top-4 rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-dark">Con respaldo</span>}
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">{x.subtitle}</p>
                  <h3 className="font-display mt-1 text-2xl font-extrabold">{x.name}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{x.text}</p>
                  <dl className="mt-6 space-y-3 border-t border-line pt-5">
                    {([['day', 'De día', x.day], ['night', 'De noche', x.night], ['outage', 'En un apagón', x.outage]] as const).map(([k, l, t]) => {
                      const Icon = SCENE_ICON[k];
                      return (
                        <div key={k} className="flex gap-3">
                          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${k === 'outage' ? 'text-ink' : 'text-brand-accent'}`} />
                          <div><dt className="text-sm font-semibold">{l}</dt><dd className="text-[15px] leading-snug text-muted">{t}</dd></div>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Baterías de litio */}
      <section className="relative isolate overflow-hidden bg-brand-dark py-20 text-white lg:py-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_20%,rgba(0,130,170,.35),transparent_55%)]" aria-hidden />
        <div className="container-site grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
          <div className="min-w-0">
            <Head dark eyebrow="Baterías de litio" title="Almacenamiento seguro y de larga vida útil" text="Guardas la energía del día para usarla de noche o durante un corte. Usamos baterías de litio ferrofosfato (LiFePO4), la química más usada en almacenamiento estacionario." />
            <div data-reveal className="mt-10 flex items-end gap-5" aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="relative h-36 w-20 rounded-2xl border-2 border-white/30 p-1.5">
                  <span className="absolute -top-2.5 left-1/2 h-2 w-8 -translate-x-1/2 rounded-t bg-white/30" />
                  <div className="flex h-full flex-col justify-end overflow-hidden rounded-xl bg-white/5">
                    <div className="battery-fill rounded-lg bg-gradient-to-t from-brand-accent to-brand" style={{ animationDelay: `${i * 0.35}s` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {BATTERY_FEATURES.map((f, i) => (
              <div key={f.title} data-reveal data-reveal-delay={String(i * 0.07)} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-brand/40">
                <IconBattery className="h-7 w-7 text-brand" />
                <p className="mt-4 text-lg font-semibold">{f.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-white/75">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Equipos que puede respaldar */}
      <section className="py-20 lg:py-24">
        <div className="container-site">
          <Head split eyebrow="¿Qué puedo mantener encendido?" title="Equipos que puedes respaldar, según el dimensionamiento" text="La capacidad de las baterías y la potencia del inversor definen cuántos equipos y por cuánto tiempo. Lo calculamos con tu lista de cargas." />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {BACKUP_TIERS.map((t, i) => (
              <div key={t.title} data-reveal data-reveal-delay={String(i * 0.08)} className={`rounded-3xl p-7 ${i === 2 ? 'bg-brand-dark text-white' : 'card'}`}>
                <div className="flex items-center gap-2" aria-hidden>{[0, 1, 2].map((k) => <span key={k} className={`h-2 flex-1 rounded-full ${k <= i ? 'bg-brand' : i === 2 ? 'bg-white/15' : 'bg-line'}`} />)}</div>
                <h3 className="font-display mt-6 text-2xl font-bold">{t.title}</h3>
                <p className={`mt-1 text-[15px] ${i === 2 ? 'text-white/70' : 'text-muted'}`}>{t.text}</p>
                <ul className="mt-5 space-y-2.5">{t.items.map((x) => <li key={x} className="flex items-center gap-3 text-[16px]"><IconBolt className={`h-4 w-4 shrink-0 ${i === 2 ? 'text-brand' : 'text-brand-accent'}`} />{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Con y sin paneles */}
      <section className="bg-white py-20 lg:py-24">
        <div className="container-site">
          <Head eyebrow="Respaldo con o sin paneles" title="Empieza por el respaldo y suma paneles cuando quieras" />
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {[WITH_WITHOUT_PANELS.without, WITH_WITHOUT_PANELS.with].map((c, i) => (
              <div key={c.title} data-reveal data-reveal-delay={String(i * 0.1)} className={`rounded-3xl border p-7 sm:p-9 ${i ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
                <div className="flex items-center gap-3">{i ? <IconPanel className="h-8 w-8 text-ink" /> : <IconBattery className="h-8 w-8 text-ink" />}<h3 className="font-display text-2xl font-bold">{c.title}</h3></div>
                <ul className="mt-6 space-y-3.5">{c.items.map((x) => <li key={x} className="flex gap-3 text-[16px] leading-relaxed"><Check />{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ahorro, autonomía y medidor bidireccional */}
      <section className="py-20 lg:py-24">
        <div className="container-site grid gap-6 lg:grid-cols-2">
          <article data-reveal className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-white">
            <div className="aspect-[16/9] overflow-hidden"><Illustration img={imgs.ahorro} /></div>
            <div className="flex flex-1 flex-col p-7 sm:p-9">
              <p className="eyebrow">Ahorro y autonomía</p>
              <h3 className="font-display mt-3 text-2xl font-bold sm:text-3xl">Calcula tu ahorro con tu planilla real</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-muted">La calculadora estima la potencia, la inversión, tu ahorro mensual y el tiempo de recuperación, y compara las alternativas On Grid, híbrida y Off Grid.</p>
              <Link href="/calculadora?segmento=residencial" className="btn-primary mt-auto self-start !mt-7">Calcular mi ahorro <IconArrow className="h-4 w-4" /></Link>
            </div>
          </article>
          <article data-reveal data-reveal-delay="0.1" className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-white">
            <div className="aspect-[16/9] overflow-hidden"><Illustration img={imgs.medidor} /></div>
            <div className="flex flex-1 flex-col p-7 sm:p-9">
              <p className="eyebrow">Incluido en sistemas conectados a la red</p>
              <h3 className="font-display mt-3 text-2xl font-bold sm:text-3xl">Gestionamos tu medidor bidireccional</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-muted">En los sistemas On Grid e híbridos nos encargamos del trámite ante tu distribuidora para el medidor bidireccional, que registra la energía que tomas de la red y la que entregas.</p>
              <a href="#cotizar" className="btn-ghost mt-auto self-start !mt-7">Solicitar asesoría</a>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------- Comercial

const SECTOR_ICON: Record<(typeof SECTORS)[number]['icon'], (p: React.SVGProps<SVGSVGElement>) => React.ReactElement> = {
  hotel: IconBuilding, market: IconShield, food: IconLeaf, office: IconChart, shop: IconHome,
};

function Comercial({ imgs }: { imgs: CalcImageSet }) {
  return (
    <>
      {/* Autoconsumo y reducción de costos */}
      <section className="py-20 lg:py-24">
        <div className="container-site grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
          <div className="min-w-0">
            <Head eyebrow="Autoconsumo" title="Genera en tu cubierta la energía que tu negocio usa de día" text="Los negocios consumen la mayor parte de su energía en horario comercial, justo cuando hay sol. Cada kWh solar que consumes directamente es un kWh que no compras." />
            <div className="mt-8 space-y-4">
              {COST_COMPONENTS.map((c, i) => (
                <div key={c.title} data-reveal data-reveal-delay={String(i * 0.08)} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
                  <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-sm font-extrabold text-brand-dark">{i + 1}</span>
                  <div><p className="text-lg font-semibold">{c.title}</p><p className="mt-1 text-[15px] leading-relaxed text-muted">{c.text}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div data-reveal className="min-w-0 rounded-3xl border border-line bg-white p-6 shadow-xl shadow-brand-dark/5 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-accent">Reducción de costos</p>
            <p className="font-display mt-2 text-2xl font-bold">Analizamos tu factura por componentes</p>
            <p className="mt-2 text-[15px] text-muted">Energía, demanda y cargos fijos: así sabes qué parte reduce el sistema solar y qué parte no.</p>
            <div className="mt-6"><SelfConsumptionChart /></div>
          </div>
        </div>
      </section>

      {/* Continuidad: respaldo, almacenamiento, híbridos y demanda */}
      <section className="relative isolate overflow-hidden bg-brand-dark py-20 text-white lg:py-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_10%,rgba(253,201,19,.16),transparent_50%),radial-gradient(ellipse_at_90%_90%,rgba(0,130,170,.35),transparent_55%)]" aria-hidden />
        <div className="container-site">
          <Head split dark eyebrow="Continuidad del negocio" title="Que un corte de luz no detenga tu operación" text="Respaldo de cargas críticas, almacenamiento y sistemas híbridos que coordinan solar, baterías, red y generador." />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CONTINUITY.map((c, i) => {
              const Icon = [IconShield, IconBattery, IconBolt, IconChart][i];
              return (
                <div key={c.title} data-reveal data-reveal-delay={String(i * 0.07)} className="group rounded-3xl border border-white/10 bg-white/[0.04] p-7 transition hover:-translate-y-1 hover:border-brand/50">
                  <Icon className="h-8 w-8 text-brand transition group-hover:scale-110" />
                  <p className="mt-6 text-lg font-semibold">{c.title}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/75">{c.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sectores */}
      <section className="py-20 lg:py-24">
        <div className="container-site">
          <Head eyebrow="Sectores" title="Soluciones según tu tipo de negocio" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {SECTORS.map((x, i) => {
              const Icon = SECTOR_ICON[x.icon];
              return (
                <div key={x.title} data-reveal data-reveal-delay={String(i * 0.06)} className="card group flex flex-col p-6 transition hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-lg">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-accent/10 text-brand-accent transition group-hover:bg-brand group-hover:text-brand-dark"><Icon className="h-6 w-6" /></span>
                  <p className="font-display mt-5 text-xl font-bold">{x.title}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{x.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Retorno estimado */}
      <section className="bg-white py-20 lg:py-24">
        <div className="container-site grid gap-10 lg:grid-cols-2 lg:items-center">
          <div data-reveal className="order-2 min-w-0 overflow-hidden rounded-3xl border border-line lg:order-1"><Illustration img={imgs.retorno} className="aspect-[4/3]" /></div>
          <div className="order-1 min-w-0 lg:order-2">
            <Head eyebrow="Retorno estimado" title="Conoce cuándo recuperas tu inversión" text="Tu propuesta muestra la inversión, el ahorro del primer año frente a tu facturación real y el retorno simple: inversión total ÷ ahorro anual. Sin promesas genéricas: con tus datos y supuestos explícitos." />
            <div data-reveal className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/calculadora?segmento=comercial" className="btn-primary justify-center">Calcular el retorno <IconArrow className="h-4 w-4" /></Link>
              <a href="#cotizar" className="btn-ghost justify-center">Solicitar propuesta</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------- Industrial

const TAG_ICON: Record<string, typeof IconFactory> = { 'Plantas FV': IconPanel, Almacenamiento: IconBattery, Infraestructura: IconBolt, 'Operación': IconChart };

function Industrial() {
  return (
    <>
      {/* Capacidades */}
      <section className="py-20 lg:py-24">
        <div className="container-site">
          <Head split eyebrow="EPC energético" title="Del estudio de factibilidad a la operación de tu planta" text="Una sola responsabilidad técnica para plantas fotovoltaicas, almacenamiento, subestaciones e interconexión en media y alta tensión." />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIAL_CAPABILITIES.map((c, i) => {
              const Icon = TAG_ICON[c.tag] ?? IconFactory;
              return (
                <div key={c.title} data-reveal data-reveal-delay={String((i % 4) * 0.07)} className="card group relative flex flex-col overflow-hidden p-7 transition hover:-translate-y-1 hover:shadow-lg">
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-accent/10 text-brand-accent transition group-hover:bg-brand group-hover:text-brand-dark"><Icon className="h-6 w-6" /></span>
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{c.tag}</span>
                  </div>
                  <p className="font-display mt-6 text-xl font-bold">{c.title}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{c.text}</p>
                  <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand transition group-hover:scale-x-100" />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Proceso EPC */}
      <section className="relative isolate overflow-hidden bg-brand-dark py-20 text-white lg:py-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_0%,rgba(253,201,19,.15),transparent_50%),radial-gradient(ellipse_at_0%_100%,rgba(0,130,170,.35),transparent_55%)]" aria-hidden />
        <div className="container-site">
          <Head dark eyebrow="Metodología" title="Cómo desarrollamos un proyecto EPC" />
          <ol data-reveal className="epc-steps relative mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5">
            <span aria-hidden className="epc-line absolute left-0 right-0 top-5 hidden h-0.5 bg-gradient-to-r from-brand via-brand to-brand-accent lg:block" />
            {EPC_STEPS.map((st, i) => (
              <li key={st.title} className="relative min-w-0">
                <span className="font-display relative grid h-10 w-10 place-items-center rounded-full bg-brand text-sm font-extrabold text-brand-dark ring-8 ring-brand-dark">{i + 1}</span>
                <p className="font-display mt-5 text-lg font-bold">{st.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-white/75">{st.text}</p>
              </li>
            ))}
          </ol>
          <div data-reveal className="mt-14 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/cotizacion-industrial" className="btn-primary justify-center">Solicitar estudio de factibilidad <IconArrow className="h-4 w-4" /></Link>
            <a href="#cotizar" className="btn-ghost-dark justify-center">Solicitar propuesta</a>
          </div>
        </div>
      </section>
    </>
  );
}

/** En industrial, AE Solar y KACO – Siemens primero (tecnología principal de los proyectos de escala). */
function sortIndustrial<T extends { name: string }>(list: T[]) {
  const rank = (n: string) => (/ae\s*solar/i.test(n) ? 0 : /kaco/i.test(n) ? 1 : 2);
  return [...list].sort((a, b) => rank(a.name) - rank(b.name));
}
