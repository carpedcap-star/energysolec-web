'use client';
import { useId, useState } from 'react';
import type { Brand } from '@/lib/data/types';
import { BRAND_ASSET_KINDS } from '@/lib/data/types';
import { BrandLogoFit } from './brand-logo-fit';
import { IconShield } from './icons';

const kindLabel = (k: string) => BRAND_ASSET_KINDS.find((x) => x.id === k)?.label ?? 'Documento';
const LONG = 140; // a partir de aquí la descripción se recorta y aparece «Conocer más»
const BADGE_MAX = 28; // distintivo corto («Distribuidor oficial»); un texto más largo va al cuerpo de la tarjeta

/**
 * Tarjeta pública de una marca: imagen referencial del producto (o el logo si no hay), logo, nombre, distintivo de
 * relación comercial (solo con respaldo: llega de toPublicBrand), descripción breve desplegable y documentos.
 */
export function BrandCard({ b }: { b: Brand }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const desc = b.description?.trim() ?? '';
  const long = desc.length > LONG;
  const rel = b.relationship_verified ? b.relationship?.trim() ?? '' : '';
  const badge = rel && rel.length <= BADGE_MAX ? rel : 'Partner autorizado';
  const initials = b.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase();
  return (
    <article id={b.slug} className={`group flex h-full min-w-0 scroll-mt-24 flex-col overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-1 hover:shadow-xl ${b.relationship_verified ? 'border-brand/70' : 'border-line'}`}>
      {/* Visual principal: misma proporción en todas las tarjetas. */}
      <div className="relative aspect-[16/10] border-b sm:aspect-[4/3] border-line bg-[radial-gradient(ellipse_at_50%_35%,#ffffff_0%,rgb(var(--surface))_75%)]">
        {b.product_image
          ? <img src={b.product_image} alt={b.product_image_alt ?? `Producto de ${b.name}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-4 mix-blend-multiply transition duration-500 group-hover:scale-[1.03]" />
          : b.logo
            ? <BrandLogoFit src={b.logo} alt={b.name} inset="inset-x-[16%] inset-y-[24%]" />
            : <span aria-hidden className="font-display absolute inset-0 m-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-dark text-2xl font-extrabold text-brand">{initials}</span>}
        {b.relationship_verified && (
          <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full bg-brand-dark/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur" title={rel || undefined}>
            <IconShield className="h-3.5 w-3.5 shrink-0 text-brand" /><span className="truncate">{badge}</span>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          {b.product_image && b.logo && <div className="relative h-9 w-20 shrink-0"><BrandLogoFit src={b.logo} alt={`Logo de ${b.name}`} inset="inset-0" /></div>}
          <h3 className="font-display min-w-0 text-lg font-bold leading-tight [overflow-wrap:anywhere]">{b.name}</h3>
        </div>
        {rel.length > BADGE_MAX && <p className="mt-2 text-[13px] font-medium leading-snug text-ink/80">{rel}</p>}
        {desc && (
          <div className="mt-3">
            <p id={id} className={`text-[14px] leading-relaxed text-muted ${long && !open ? 'line-clamp-3' : ''}`}>{desc}</p>
            {long && <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="mt-1.5 text-sm font-semibold text-brand-accent hover:underline">{open ? 'Ver menos' : 'Conocer más'}</button>}
          </div>
        )}
        {b.assets.length > 0 && <div className="min-h-4 flex-1" />}
        {b.assets.length > 0 && (
          <ul className="mt-auto space-y-1 border-t border-line pt-3 text-[13px]">
            {b.assets.map((a, k) => (
              <li key={k} className="truncate"><a href={a.url} target="_blank" rel="noopener" className="text-brand-accent hover:underline"><span className="text-[11px] uppercase tracking-wide text-muted">{kindLabel(a.kind)} · </span>{a.title}</a></li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
