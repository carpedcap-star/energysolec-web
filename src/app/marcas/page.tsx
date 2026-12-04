import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { groupBrands } from '@/content/brand-groups';
import { PageHero } from '@/components/page-hero';
import { BrandCard } from '@/components/brand-card';
import { IconArrow, IconShield } from '@/components/icons';

export const metadata = { title: 'Marcas y tecnología', description: 'Fabricantes y tecnologías de paneles, inversores, baterías, protecciones y estructuras que comercializa Energy Solutions Ecuador.', alternates: { canonical: '/marcas' } };
export const revalidate = 600;

export default async function Page() {
  // toPublicBrand (en el almacén): la relación comercial solo llega con respaldo verificado y vigente.
  const groups = groupBrands(await getStore().listBrands());
  return (
    <>
      <PageHero
        eyebrow="Marcas y respaldo tecnológico"
        title="Tecnología de fabricantes de primer nivel"
        lead="Paneles, inversores, baterías, protecciones y estructuras seleccionados para cada aplicación, de la vivienda a la planta industrial."
        aside={
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-brand/40 bg-white/[0.05] p-5">
              <dt className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white"><IconShield className="h-3.5 w-3.5 text-brand" /> Partner autorizado</dt>
              <dd className="mt-3 text-[15px] leading-relaxed text-white/80">Relación comercial con respaldo documental vigente del fabricante.</dd>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-5">
              <dt className="inline-flex rounded-full border border-white/30 px-2.5 py-1 text-[11px] font-semibold text-white/85">Marca comercializada</dt>
              <dd className="mt-3 text-[15px] leading-relaxed text-white/80">Fabricante con el que trabajamos, sin una relación comercial declarada.</dd>
            </div>
          </dl>
        }
      >
        <nav aria-label="Aplicaciones" className="flex flex-wrap gap-2">
          {groups.map((g) => <a key={g.id} href={`#${g.id}`} className="rounded-full border border-white/20 px-3.5 py-1.5 text-sm text-white/85 transition hover:border-brand hover:text-white">{g.title}</a>)}
        </nav>
      </PageHero>

      <div className="py-16 lg:py-20">
        <div className="container-site space-y-16">
          {groups.map((g) => (
            <section key={g.id} id={g.id} className="scroll-mt-24" aria-labelledby={`h-${g.id}`}>
              <div data-reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-line pb-4">
                <h2 id={`h-${g.id}`} className="font-display text-3xl font-bold sm:text-4xl">{g.title}</h2>
                {g.text && <p className="text-lg text-muted">{g.text}</p>}
              </div>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {g.brands.map((b, i) => <div key={b.id} data-reveal data-reveal-delay={String((i % 4) * 0.06)} className="min-w-0"><BrandCard b={b} /></div>)}
              </div>
            </section>
          ))}
          {!groups.length && <p className="card p-10 text-center text-muted">Estamos preparando la información de las marcas con las que trabajamos.</p>}
        </div>
      </div>

      <section className="container-site pb-20">
        <div data-reveal className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-brand p-8 sm:p-12 lg:flex-row lg:items-center">
          <div><h2 className="font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">¿Qué equipos necesita tu proyecto?</h2><p className="mt-2 max-w-2xl text-lg text-brand-dark/80">Te recomendamos la combinación adecuada según tu consumo, tu aplicación y tu presupuesto.</p></div>
          <div className="flex flex-wrap gap-3"><Link href="/calculadora" className="btn-dark">Calcular mi sistema <IconArrow className="h-4 w-4" /></Link><Link href="/tienda" className="btn border border-brand-dark/25 text-brand-dark hover:border-brand-dark">Ver la tienda</Link></div>
        </div>
      </section>
    </>
  );
}
