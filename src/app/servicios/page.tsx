import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { publicServices } from '@/lib/services/service-catalog';
import { IconArrow, IconBolt, IconBuilding, IconFactory, IconHome } from '@/components/icons';
import { PageHero } from '@/components/page-hero';
import { EPC_STEPS } from '@/content/landings';

export const metadata = { title: 'Servicios de ingeniería solar y eléctrica', description: 'Ingeniería fotovoltaica, EPC, O&M, termografía, auditorías energéticas, subestaciones y capacitación técnica en Ecuador.', alternates: { canonical: '/servicios' } };
export const revalidate = 600;

const SEG = { residencial: ['Residencial', IconHome], comercial: ['Comercial', IconBuilding], industrial: ['Industrial', IconFactory] } as const;

export default async function Page() {
  const services = publicServices(await getStore().listServiceRows());
  return (
    <>
      <PageHero
        eyebrow="Servicios especializados"
        title="Ingeniería y servicios para todo el ciclo de vida de tu sistema"
        lead="Del estudio inicial a la operación: diseñamos, construimos, mantenemos y supervisamos sistemas solares y eléctricos en todo el Ecuador."
        aside={
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
            {EPC_STEPS.map((st, i) => (
              <li key={st.title} className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                <span className="font-display text-sm font-extrabold text-brand">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-1 font-semibold">{st.title}</p>
              </li>
            ))}
          </ol>
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"><Link href="/contacto?tema=cotizacion" className="btn-primary justify-center">Cotizar un servicio <IconArrow className="h-4 w-4" /></Link><Link href="/cotizacion-industrial" className="btn-ghost-dark justify-center">Cotización industrial</Link></div>
      </PageHero>

      <section className="py-16 lg:py-20">
        <div className="container-site grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Link key={s.slug} href={`/servicios/${s.slug}`} data-reveal data-reveal-delay={String((i % 3) * 0.06)} className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-xl">
              <div className={`relative overflow-hidden bg-brand-dark ${s.cover ? 'aspect-[16/9]' : 'h-24'}`}>
                {s.cover
                  ? <img src={s.cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  : <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgba(253,201,19,.3),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgba(0,130,170,.5),transparent_60%)]" aria-hidden><IconBolt className="absolute -bottom-2 right-4 h-20 w-20 text-white/10" /></div>}
                <span className="font-display absolute left-5 top-5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-extrabold text-brand-dark">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h2 className="font-display text-xl font-bold [overflow-wrap:anywhere]">{s.name}</h2>
                {s.summary && <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.summary}</p>}
                {s.segments.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Aplica a">
                    {s.segments.map((g) => { const [label, Icon] = SEG[g]; return <li key={g} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink/75"><Icon className="h-3.5 w-3.5" />{label}</li>; })}
                  </ul>
                )}
                <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[15px] font-semibold">Ver servicio <IconArrow className="h-4 w-4 transition group-hover:translate-x-1" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-site pb-20">
        <div data-reveal className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-brand-dark p-8 text-white sm:p-12 lg:flex-row lg:items-center">
          <div><h2 className="font-display text-2xl font-extrabold sm:text-3xl">¿Necesitas un servicio específico?</h2><p className="mt-2 max-w-2xl text-lg text-white/75">Cuéntanos tu caso y un ingeniero te contactará con el alcance y la propuesta.</p></div>
          <Link href="/contacto?tema=cotizacion" className="btn-primary">Solicitar propuesta <IconArrow className="h-4 w-4" /></Link>
        </div>
      </section>
    </>
  );
}
