import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { BRAND_ASSET_KINDS } from '@/lib/data/types';
import { groupBrands } from '@/content/brand-groups';
import { PageHero } from '@/components/page-hero';
import { BrandLogoFit } from '@/components/brand-logo-fit';
import { IconArrow, IconShield } from '@/components/icons';

export const metadata = { title: 'Marcas y tecnología', description: 'Fabricantes y tecnologías de paneles, inversores, baterías, protecciones y estructuras que comercializa Energy Solutions Ecuador.', alternates: { canonical: '/marcas' } };
export const revalidate = 600;
const kindLabel = (k: string) => BRAND_ASSET_KINDS.find((x) => x.id === k)?.label ?? 'Documento';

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
              <dt className="inline-flex items-center gap-2 rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-dark"><IconShield className="h-4 w-4" /> Alianza acreditada</dt>
              <dd className="mt-3 text-[15px] leading-relaxed text-white/80">Relación comercial con respaldo documental vigente del fabricante.</dd>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-5">
              <dt className="inline-flex rounded-full border border-white/30 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white/85">Marca comercializada</dt>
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
                {g.brands.map((b, i) => (
                  <article key={b.id} id={b.slug} data-reveal data-reveal-delay={String((i % 4) * 0.06)} className={`flex scroll-mt-24 flex-col rounded-3xl border bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg ${b.relationship_verified ? 'border-brand ring-1 ring-brand/40' : 'border-line'}`}>
                    <div className="relative grid aspect-[5/2] place-items-center rounded-2xl border border-line bg-white">
                      {b.logo ? <BrandLogoFit src={b.logo} alt={b.name} inset="inset-[4%]" /> : <span aria-hidden className="font-display grid h-12 w-12 place-items-center rounded-xl bg-brand-dark text-xl font-extrabold text-brand">{b.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase()}</span>}
                    </div>
                    <h3 className="font-display mt-5 text-xl font-bold">{b.name}</h3>
                    {b.relationship_verified
                      ? <p className="mt-2 inline-flex items-center gap-1.5 self-start rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-dark"><IconShield className="h-3.5 w-3.5" /> {b.relationship || 'Alianza acreditada'}</p>
                      : <p className="mt-2 self-start rounded-full border border-line px-3 py-1 text-xs font-semibold uppercase tracking-wide text-muted">Marca comercializada</p>}
                    {b.description && <p className="mt-4 text-[15px] leading-relaxed text-muted">{b.description}</p>}
                    {b.assets.length > 0 && <div className="min-h-4 flex-1" />}
                    {b.assets.length > 0 && (
                      <ul className="mt-auto space-y-1.5 border-t border-line pt-4 text-sm">
                        {b.assets.map((a, k) => (
                          <li key={k}><a href={a.url} target="_blank" rel="noopener" className="text-brand-accent hover:underline"><span className="text-xs uppercase tracking-wide text-muted">{kindLabel(a.kind)} · </span>{a.title}</a></li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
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
