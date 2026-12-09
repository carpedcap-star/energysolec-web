import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { publicServices } from '@/lib/services/service-catalog';
import { IconArrow, IconBuilding, IconFactory, IconHome } from '@/components/icons';
import { PageHero } from '@/components/page-hero';
import { EPC_STEPS } from '@/content/landings';
import { getBlock } from '@/lib/content';
import { PhotoLayers } from '@/components/photo-card';
import { PointerGlow } from '@/components/pointer-glow';
import { photoPicker, photoPool } from '@/lib/services/visuals';
import type React from 'react';

export const metadata = { title: 'Servicios de ingeniería solar y eléctrica', description: 'Ingeniería fotovoltaica, EPC, O&M, termografía, auditorías energéticas, subestaciones y capacitación técnica en Ecuador.', alternates: { canonical: '/servicios' } };
export const revalidate = 600;

const SEG = { residencial: ['Residencial', IconHome], comercial: ['Comercial', IconBuilding], industrial: ['Industrial', IconFactory] } as const;

export default async function Page() {
  const store = getStore();
  const [rows, projects, hero] = await Promise.all([store.listServiceRows(), store.listProjects(), getBlock('servicios', 'hero')]);
  const services = publicServices(rows);
  // Foto cargada en el panel (bloque «Servicios · Portada y etapas» o la imagen de cada servicio); si no, fotos reales
  // de proyectos publicados, sin repetir entre la portada, las etapas y las tarjetas.
  const take = photoPicker(photoPool(projects));
  const heroPhoto = take(hero.image('image')?.url, photoPool(projects, 'industrial'));
  const stagePhotos = EPC_STEPS.map((_, i) => take(hero.image(`stage${i + 1}`)?.url));
  const servicePhotos = services.map((s) => take(s.cover));
  return (
    <>
      <PageHero
        eyebrow="Servicios especializados"
        title="Ingeniería y servicios para todo el ciclo de vida de tu sistema"
        lead="Del estudio inicial a la operación: diseñamos, construimos, mantenemos y supervisamos sistemas solares y eléctricos en todo el Ecuador."
        image={heroPhoto}
        aside={
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2" aria-label="Etapas de un proyecto">
            {EPC_STEPS.map((st, i) => (
              <li key={st.title} style={{ '--i': i } as React.CSSProperties} className="photo-card stage-tile flex min-h-[104px] flex-col justify-end rounded-2xl bg-brand-dark p-4 sm:min-h-[120px]">
                <PhotoLayers src={stagePhotos[i]} sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 45vw" shade="full" />
                <span className="font-display text-sm font-extrabold text-brand">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-0.5 font-semibold leading-tight">{st.title}</p>
                <span aria-hidden className="stage-bar mt-3 block h-0.5 w-full rounded-full bg-brand" />
              </li>
            ))}
          </ol>
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"><Link href="/contacto?tema=cotizacion" className="btn-primary justify-center">Cotizar un servicio <IconArrow className="h-4 w-4" /></Link><Link href="/cotizacion-industrial" className="btn-ghost-dark justify-center">Cotización industrial</Link></div>
      </PageHero>

      <PointerGlow />
      <section className="py-14 lg:py-16">
        <div className="container-site grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <div key={s.slug} data-reveal data-reveal-delay={String((i % 3) * 0.06)} className="min-w-0">
              <Link href={`/servicios/${s.slug}`} className="photo-card flex h-full flex-col rounded-3xl border border-line bg-white shadow-sm">
                <div className="relative isolate flex aspect-[4/3] flex-col justify-between overflow-hidden bg-brand-dark p-5 text-white sm:aspect-[16/11]">
                  <PhotoLayers src={servicePhotos[i]} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
                  <span className="font-display self-start rounded-full bg-white/90 px-2.5 py-1 text-xs font-extrabold text-brand-dark">{String(i + 1).padStart(2, '0')}</span>
                  <h2 className="font-display text-xl font-bold leading-snug [overflow-wrap:anywhere] sm:text-2xl">{s.name}</h2>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  {s.summary && <p className="text-[15px] leading-relaxed text-muted">{s.summary}</p>}
                  {s.segments.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Aplica a">
                      {s.segments.map((g) => { const [label, Icon] = SEG[g]; return <li key={g} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink/75"><Icon className="h-3.5 w-3.5" />{label}</li>; })}
                    </ul>
                  )}
                  <span className="mt-auto inline-flex items-center gap-3 pt-5 text-[15px] font-semibold">
                    Ver servicio
                    <span className="photo-card__arrow grid h-9 w-9 place-items-center rounded-full border border-line"><IconArrow className="h-4 w-4" /></span>
                  </span>
                </div>
                <span aria-hidden className="photo-card__line absolute inset-x-0 bottom-0 h-1 bg-brand" />
              </Link>
            </div>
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
