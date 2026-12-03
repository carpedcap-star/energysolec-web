'use client';
import { useEffect, useRef, useState } from 'react';

/** Decimales del valor tal como lo guardó Gerencia (máx. 2): 12,5 se muestra 12,5 y 1,25 no se redondea a 1,3. */
export const statDecimals = (value: number) => {
  const s = String(value);
  return s.includes('.') ? Math.min(2, s.split('.')[1].length) : 0;
};

/** Formato uniforme es-EC: separador de miles siempre (1.200 y 12.000), coma decimal. */
export const fmtStat = (v: number, decimals: number) =>
  new Intl.NumberFormat('es-EC', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: 'always' } as Intl.NumberFormatOptions).format(v);

/** La unidad va junto a la cifra; si la etiqueta ya la nombra («MWp instalados»), no se repite al lado del número. */
export const statUnit = (unit: string | null, label: string) => {
  const u = unit?.trim();
  if (!u) return null;
  const esc = u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s(])${esc}($|[\\s)])`, 'i').test(label) ? null : u;
};

/** Contador animado al entrar en pantalla. Solo recibe indicadores verificados; nunca altera el valor final. */
export function StatCounter({ value, unit, label }: { value: number; unit: string | null; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      if (reduce) return setV(value);
      const t0 = performance.now();
      const step = (t: number) => { const p = Math.min(1, (t - t0) / 1400); setV(p < 1 ? value * (1 - (1 - p) ** 3) : value); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el); return () => io.disconnect();
  }, [value]);
  const d = statDecimals(value);
  const u = statUnit(unit, label);
  return (
    <div ref={ref} className="min-w-0 border-l-2 border-brand pl-4">
      <p className="font-display whitespace-nowrap text-[clamp(1.35rem,1.75vw,1.9rem)] font-extrabold leading-none tabular-nums">
        {fmtStat(v, d)}{u && <span className="ml-1 text-[0.55em] font-bold text-brand-accent">{u}</span>}
      </p>
      <p className="mt-2 text-xs leading-snug text-muted [overflow-wrap:anywhere]">{label}</p>
    </div>
  );
}
