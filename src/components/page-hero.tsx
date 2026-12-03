import type React from 'react';
import { HeroBackdrop } from './hero-backdrop';

/**
 * Encabezado oscuro de las páginas internas, con el mismo fondo de paneles y pulsos de luz de la portada.
 * `aside` ocupa la columna derecha en escritorio. El encabezado del sitio se vuelve transparente sobre él
 * (rutas en DARK_HERO_PATHS de header.tsx).
 */
export function PageHero({ eyebrow, title, lead, children, aside }: { eyebrow: string; title: React.ReactNode; lead?: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-dark text-white">
      <HeroBackdrop />
      <div className={`container-site grid gap-10 pb-14 pt-32 lg:pb-16 lg:pt-36 ${aside ? 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center xl:gap-14' : ''}`}>
        <div className="reveal min-w-0">
          <p className="eyebrow !text-brand">{eyebrow}</p>
          <h1 className="font-display mt-4 max-w-4xl [overflow-wrap:anywhere] text-[clamp(2rem,7.5vw,2.75rem)] font-extrabold leading-[1.05] sm:text-5xl lg:text-[clamp(2.6rem,3.7vw,3.3rem)]">{title}</h1>
          {lead && <div className="mt-5 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">{lead}</div>}
          {children && <div className="mt-8">{children}</div>}
        </div>
        {aside && <div className="reveal min-w-0" style={{ animationDelay: '.15s' }}>{aside}</div>}
      </div>
    </section>
  );
}
