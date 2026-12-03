import Link from 'next/link';
import type { Project } from '@/lib/data/types';
import { fmtKwp } from '@/lib/format';
import { IconArrow, IconPanel } from './icons';

const SEG_LABEL = { residencial: 'Residencial', comercial: 'Comercial', industrial: 'Industrial' } as const;

/**
 * Tarjeta de proyecto con foto (o fondo gráfico mientras no hay foto) y la potencia destacada. Recibe SIEMPRE un
 * `Project` público (toPublicProject): nombre del cliente, ubicación y cifras ya vienen enmascarados según su autorización.
 */
export function ProjectCard({ p, large = false }: { p: Project; large?: boolean }) {
  return (
    <Link href={`/proyectos/${p.slug}`} className={`group relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden rounded-3xl bg-brand-dark text-white ${large ? 'sm:min-h-[420px] lg:min-h-full' : ''}`}>
      {p.cover
        ? <img src={p.cover} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        : <ProjectFallback />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-dark via-brand-dark/60 to-transparent" />
      <div className="p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]">
          <span className="rounded-full bg-brand px-2.5 py-1 text-brand-dark">{SEG_LABEL[p.segment]}</span>
          {p.province && <span className="text-white/75">{p.province}</span>}
        </div>
        {p.capacity_kwp != null && <p className={`font-display mt-4 font-extrabold leading-none text-brand ${large ? 'text-5xl sm:text-6xl' : 'text-4xl'}`}>{fmtKwp(p.capacity_kwp)}</p>}
        <p className={`font-display mt-2 font-bold [overflow-wrap:anywhere] ${large ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{p.title}</p>
        {(p.installation_type || p.technology.length > 0) && (
          <p className="mt-2 text-[15px] text-white/75">{[p.installation_type, ...p.technology.slice(0, 2)].filter(Boolean).join(' · ')}</p>
        )}
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white/90">Ver proyecto <IconArrow className="h-4 w-4 transition group-hover:translate-x-1" /></span>
      </div>
    </Link>
  );
}

/** Fondo gráfico para proyectos aún sin fotografía (nunca un bloque gris). */
function ProjectFallback() {
  return (
    <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_10%,rgba(253,201,19,.25),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgba(0,130,170,.45),transparent_60%)]" aria-hidden>
      <IconPanel className="absolute -right-8 top-6 h-56 w-56 text-white/[0.07]" />
    </div>
  );
}

/** Vitrina: el primer proyecto grande y los siguientes a su lado (escritorio); una columna en móvil. */
export function ProjectShowcase({ projects }: { projects: Project[] }) {
  const [first, ...rest] = projects;
  if (!first) return null;
  if (!rest.length) return <div className="grid"><ProjectCard p={first} large /></div>;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div data-reveal className="grid"><ProjectCard p={first} large /></div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        {rest.slice(0, 2).map((p, i) => <div key={p.id} data-reveal data-reveal-delay={String(0.1 * (i + 1))} className="grid"><ProjectCard p={p} /></div>)}
      </div>
    </div>
  );
}
