import Link from 'next/link';
import type { Brand } from '@/lib/data/types';
import { groupBrands } from '@/content/brand-groups';
import { BrandLogoFit } from './brand-logo-fit';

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
          <ul className={`grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-5 ${compact ? '' : 'mt-4'}`}>
            {g.brands.map((b) => (
              <li key={b.id} className="min-w-0">
                {/* Casilla uniforme 2:1 con un margen mínimo: el logo ocupa ~92 % del espacio útil, sin deformarse. */}
                <Link href={`/marcas#${b.slug}`} title={b.name} className="group relative grid aspect-[2/1] place-items-center rounded-xl border border-line bg-white p-2 transition hover:-translate-y-0.5 hover:border-brand-accent/40 hover:shadow-lg">
                  {b.logo
                    ? <BrandLogoFit src={b.logo} alt={b.name} className="opacity-80 grayscale transition group-hover:opacity-100 group-hover:grayscale-0" />
                    : <span className={`font-display text-balance text-center font-bold leading-tight text-ink/75 [overflow-wrap:break-word] ${compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'}`}>{b.name}</span>}
                </Link>
                {b.relationship_verified && <p className="mt-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-brand-accent">Alianza acreditada</p>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
