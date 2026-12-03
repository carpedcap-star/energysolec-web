import Link from 'next/link';
import type { Metadata } from 'next';
import { getStore } from '@/lib/data/store';
import { BLOG_CATEGORIES } from '@/lib/services/blog';
import { readingMinutes } from '@/lib/markdown';
import { PageHero } from '@/components/page-hero';
import { IconArrow, IconSun } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Blog y noticias de energía solar',
  description: 'Guías, regulación eléctrica ecuatoriana, almacenamiento, eficiencia energética y casos de éxito de energía solar en Ecuador.',
  alternates: { canonical: '/blog' },
};
export const revalidate = 300;
const fmt = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'long', year: 'numeric' });

export default async function Page({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const { categoria } = await searchParams;
  const cat = BLOG_CATEGORIES.find((c) => c.slug === categoria);
  const all = await getStore().listPublishedPosts();
  const posts = cat ? all.filter((p) => p.category === cat.name) : all;
  const used = new Set(all.map((p) => p.category));
  const chip = (active: boolean) => `rounded-full border px-3.5 py-1.5 text-sm transition ${active ? 'border-brand bg-brand font-semibold text-brand-dark' : 'border-white/20 text-white/85 hover:border-brand hover:text-white'}`;
  return (
    <>
      <PageHero eyebrow="Blog y noticias" title="Conocimiento en energía solar"
        lead="Guías prácticas sobre energía solar, almacenamiento, eficiencia energética y la regulación eléctrica ecuatoriana.">
        {used.size > 0 && (
          <nav aria-label="Categorías" className="flex flex-wrap gap-2">
            <Link href="/blog" aria-current={!cat ? 'page' : undefined} className={chip(!cat)}>Todas</Link>
            {BLOG_CATEGORIES.filter((c) => used.has(c.name)).map((c) => (
              <Link key={c.slug} href={`/blog?categoria=${c.slug}`} aria-current={cat?.slug === c.slug ? 'page' : undefined} className={chip(cat?.slug === c.slug)}>{c.name}</Link>
            ))}
          </nav>
        )}
      </PageHero>
      <section className="py-16 lg:py-20"><div className="container-site">
        {posts.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => (
              <article key={p.slug} data-reveal data-reveal-delay={String((i % 3) * 0.06)} className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-xl">
                <Link href={`/blog/${p.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-[16/9] overflow-hidden bg-brand-dark">
                  {p.cover
                    ? <img src={p.cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    : <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgba(253,201,19,.3),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgba(0,130,170,.5),transparent_60%)]"><IconSun className="absolute -bottom-3 right-4 h-24 w-24 text-white/10" /></span>}
                </Link>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">{p.category}</p>
                  <h2 className="font-display mt-2 text-xl font-bold leading-snug [overflow-wrap:anywhere]"><Link href={`/blog/${p.slug}`} className="hover:underline">{p.title}</Link></h2>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-muted">{p.excerpt}</p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
                    <span><time dateTime={p.published_at}>{fmt(p.published_at)}</time> · {readingMinutes(p.body_md)} min de lectura</span>
                    <IconArrow className="h-4 w-4 shrink-0 text-ink transition group-hover:translate-x-1" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : <div className="card p-10 text-center text-muted">{cat ? 'Aún no hay artículos en esta categoría.' : 'Próximamente publicaremos guías y casos de éxito.'}</div>}
      </div></section>
      <section className="container-site pb-20">
        <div data-reveal className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-brand-dark p-8 text-white sm:p-12 lg:flex-row lg:items-center">
          <div><h2 className="font-display text-2xl font-extrabold sm:text-3xl">¿Cuánto puedes ahorrar con energía solar?</h2><p className="mt-2 max-w-2xl text-lg text-white/75">Calcula tu sistema con tu planilla y tu ubicación, y recibe tu estudio en PDF.</p></div>
          <Link href="/calculadora" className="btn-primary">Ir a la calculadora <IconArrow className="h-4 w-4" /></Link>
        </div>
      </section>
    </>
  );
}
