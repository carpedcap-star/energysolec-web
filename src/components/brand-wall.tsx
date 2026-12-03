import Link from 'next/link';
import type { Brand } from '@/lib/data/types';
import { groupBrands } from '@/content/brand-groups';

/**
 * Marcas agrupadas por aplicación, con su logo oficial (cargado en /admin/marcas) o su nombre si aún no tiene logo.
 * «Alianza acreditada» solo aparece cuando toPublicBrand confirma respaldo verificado y vigente.
 */
export function BrandWall({ brands, compact = false }: { brands: Brand[]; compact?: boolean }) {
  const groups = groupBrands(brands);
  return (
    <div className={compact ? 'divide-y divide-line' : 'space-y-12'}>
      {groups.map((g, gi) => (
        <div key={g.id} data-reveal data-reveal-delay={String(Math.min(gi, 4) * 0.06)} className={compact ? 'grid min-w-0 gap-3 py-5 first:pt-0 last:pb-0 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-center' : 'min-w-0'}>
          <div className={compact ? '' : 'flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line pb-3'}>
            <h3 className={`font-display font-bold ${compact ? 'text-xs uppercase tracking-[0.16em] text-muted' : 'text-2xl'}`}>{g.title}</h3>
            {!compact && g.text && <p className="text-[15px] text-muted">{g.text}</p>}
          </div>
          <ul className={compact ? 'flex flex-wrap gap-2.5' : 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'}>
            {g.brands.map((b) => (
              <li key={b.id} className="min-w-0">
                <Link href={`/marcas#${b.slug}`} className={`group flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-white transition ${compact ? 'min-h-[60px] min-w-[120px] px-5 py-3' : 'min-h-[96px] px-4 py-4'} hover:-translate-y-0.5 hover:border-brand-accent/40 hover:shadow-lg`}>
                  {b.logo
                    ? <img src={b.logo} alt={b.name} loading="lazy" className={`${compact ? 'max-h-8' : 'max-h-11'} w-auto max-w-full object-contain opacity-80 grayscale transition group-hover:opacity-100 group-hover:grayscale-0`} />
                    : <span className={`font-display text-balance text-center font-bold leading-tight text-ink/75 [overflow-wrap:break-word] ${compact ? 'text-base' : 'text-lg'}`}>{b.name}</span>}
                  {b.relationship_verified && <span className="rounded-full bg-brand-accent/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-accent">Alianza acreditada</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
