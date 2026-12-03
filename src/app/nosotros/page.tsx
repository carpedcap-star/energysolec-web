import Link from 'next/link';
import type { Metadata } from 'next';
import { getBlock } from '@/lib/content';
import { PageHero } from '@/components/page-hero';
import { IconArrow, IconBattery, IconBolt, IconBuilding, IconChart, IconFactory, IconHome, IconLeaf, IconPanel, IconShield, IconSun } from '@/components/icons';
import { COMPANY_PILLARS, EPC_STEPS } from '@/content/landings';
import { hiddenNavPaths } from '@/lib/nav-visibility';

export const revalidate = 300;
export async function generateMetadata(): Promise<Metadata> {
  const b = await getBlock('nosotros', 'main');
  return { title: 'Nosotros', description: b.text('lead'), alternates: { canonical: '/nosotros' } };
}

const ICONS = { chart: IconChart, home: IconHome, factory: IconFactory, battery: IconBattery, bolt: IconBolt, shield: IconShield, panel: IconPanel, sun: IconSun, leaf: IconLeaf };
const SEGMENTS = [
  { href: '/soluciones/residencial', name: 'Residencial', text: 'Ahorro y respaldo para tu hogar', Icon: IconHome },
  { href: '/soluciones/comercial', name: 'Comercial', text: 'Costos operativos y continuidad', Icon: IconBuilding },
  { href: '/soluciones/industrial', name: 'Industrial', text: 'Ingeniería y EPC a gran escala', Icon: IconFactory },
];

export default async function Page() {
  const [b, hide] = await Promise.all([getBlock('nosotros', 'main'), hiddenNavPaths()]);
  const img = b.image('image');
  const sections: [string, string][] = [['Misión', b.text('mission')], ['Visión', b.text('vision')]];
  const history = b.text('history');
  const values = b.list('values');
  return (
    <>
      <PageHero
        eyebrow="Nosotros · Energy Solutions Ecuador"
        title={b.text('title')}
        lead={b.text('lead')}
        aside={
          <ul className="grid gap-3">
            {SEGMENTS.map(({ href, name, text, Icon }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.05] p-4 transition hover:border-brand/60 hover:bg-white/[0.08]">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-brand-dark"><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{name}</span><span className="block text-sm text-white/70">{text}</span></span>
                  <IconArrow className="h-4 w-4 shrink-0 text-white/60 transition group-hover:translate-x-1 group-hover:text-brand" />
                </Link>
              </li>
            ))}
          </ul>
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"><Link href="/contacto" className="btn-primary justify-center">Hablar con un ingeniero <IconArrow className="h-4 w-4" /></Link>{hide.includes('/proyectos') ? <Link href="/servicios" className="btn-ghost-dark justify-center">Ver servicios</Link> : <Link href="/proyectos" className="btn-ghost-dark justify-center">Ver proyectos</Link>}</div>
      </PageHero>

      <section className="py-16 lg:py-24">
        <div className="container-site">
          <div data-reveal className="max-w-3xl">
            <p className="eyebrow">Qué hacemos</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Una sola empresa para todo el ciclo de vida de tu energía</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">Del estudio inicial a la operación: ingeniería, construcción, almacenamiento, infraestructura y servicio posventa con un mismo equipo técnico.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COMPANY_PILLARS.map((p, i) => {
              const Icon = ICONS[p.icon];
              const href = p.href && !hide.includes(p.href) ? p.href : undefined;
              const body = (
                <>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-dark text-brand"><Icon className="h-6 w-6" /></span>
                  <h3 className="font-display mt-5 text-xl font-bold [overflow-wrap:anywhere]">{p.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{p.text}</p>
                  {href && <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[15px] font-semibold">Conocer más <IconArrow className="h-4 w-4 transition group-hover:translate-x-1" /></span>}
                </>
              );
              const cls = 'group flex h-full min-w-0 flex-col rounded-3xl border border-line bg-white p-7 transition hover:-translate-y-1 hover:shadow-xl';
              return (
                <div key={p.title} data-reveal data-reveal-delay={String((i % 3) * 0.06)} className="min-w-0">
                  {href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-brand-dark py-16 text-white lg:py-20">
        <div className="container-site">
          <div data-reveal className="max-w-3xl">
            <p className="eyebrow !text-brand">Proyectos EPC llave en mano</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Un solo responsable, de la factibilidad a la operación</h2>
          </div>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {EPC_STEPS.map((s, i) => (
              <li key={s.title} data-reveal data-reveal-delay={String(i * 0.05)} className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                <span className="font-display text-sm font-extrabold text-brand">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-2 font-semibold">{s.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-white/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {(history || img || sections.some(([, v]) => v) || values.length > 0) && (
        <section className="py-16 lg:py-24">
          <div className={`container-site grid gap-12 ${img ? 'lg:grid-cols-2 lg:items-start' : 'max-w-4xl'}`}>
            {img && <img data-reveal src={img.url} alt={b.text('imageAlt')} className="aspect-[4/3] w-full rounded-3xl object-cover" />}
            <div className="min-w-0 space-y-10">
              {history && <div data-reveal><p className="eyebrow">Nuestra historia</p><p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-muted">{history}</p></div>}
              {sections.filter(([, v]) => v).map(([h, v]) => (
                <div key={h} data-reveal><h2 className="font-display text-2xl font-bold">{h}</h2><p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{v}</p></div>
              ))}
              {values.length > 0 && (
                <div data-reveal><h2 className="font-display text-2xl font-bold">Valores</h2>
                  <ul className="mt-4 flex flex-wrap gap-2">{values.map((v) => <li key={v} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium">{v}</li>)}</ul></div>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="container-site pb-20 pt-4">
        <div data-reveal className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-brand p-8 sm:p-12 lg:flex-row lg:items-center">
          <div><h2 className="font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">¿Tienes un proyecto en mente?</h2><p className="mt-2 max-w-2xl text-lg text-brand-dark/80">Cuéntanos tu necesidad y un ingeniero te contactará con una propuesta a tu medida.</p></div>
          <div className="flex flex-wrap gap-3"><Link href="/calculadora" className="btn-dark">Calcular mi sistema <IconArrow className="h-4 w-4" /></Link><Link href="/contacto" className="btn border border-brand-dark/25 text-brand-dark hover:border-brand-dark">Contáctanos</Link></div>
        </div>
      </section>
    </>
  );
}
