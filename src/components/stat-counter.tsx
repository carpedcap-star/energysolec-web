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

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ENERGY_UNIT = /^(GWp|MWp|kWp|GWh|MWh|kWh|GW|MW|kW)\s+(.+)$/i;
const PARTICIPLE: Record<string, string> = { instalados: 'Potencia instalada', instalada: 'Potencia instalada', generados: 'Energía generada', generada: 'Energía generada' };

/**
 * Separa la unidad de la descripción para mostrar siempre cifra · unidad · descripción, sin tocar el valor.
 * - Con unidad cargada: se quita de la descripción si la etiqueta también la nombra.
 * - Sin unidad: se toma de la etiqueta, entre paréntesis al final («Energía generada (MWh)»), como unidad eléctrica
 *   inicial («MWp instalados» → MWp · Potencia instalada) o «Toneladas de CO₂ evitadas» → t CO₂ · Emisiones de CO₂ evitadas.
 * Los conteos («Proyectos ejecutados») no llevan unidad.
 */
export function splitStat(unit: string | null, label: string): { unit: string | null; description: string } {
  const l = label.trim().replace(/\s+/g, ' ');
  const u = unit?.trim() || null;
  const tons = l.match(/^toneladas de (\S+)\s+(.+)$/i);
  if (tons && (!u || /^(t|ton|toneladas)\.?$/i.test(u))) return { unit: `t ${tons[1]}`, description: `Emisiones de ${tons[1]} ${tons[2]}` };
  if (u) {
    const d = l.replace(new RegExp(`\\s*\\(${esc(u)}\\)\\s*$`, 'i'), '').replace(new RegExp(`^${esc(u)}\\s+`, 'i'), '').trim();
    return { unit: u, description: d && d !== l ? PARTICIPLE[d.toLowerCase()] ?? cap(d) : cap(l) };
  }
  const paren = l.match(/^(.+?)\s*\(([^()]{1,12})\)$/);
  if (paren) return { unit: paren[2].trim(), description: cap(paren[1].trim()) };
  const energy = l.match(ENERGY_UNIT);
  if (energy) {
    const rest = energy[2].trim();
    return { unit: energy[1], description: PARTICIPLE[rest.toLowerCase()] ?? cap(rest) };
  }
  return { unit: null, description: cap(l) };
}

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
  const { unit: u, description } = splitStat(unit, label);
  // Tres líneas fijas en todos los indicadores: cifra, unidad (espacio reservado aunque no tenga) y descripción.
  return (
    <div ref={ref} className="min-w-0 border-l-2 border-brand pl-4">
      <p className="font-display whitespace-nowrap text-[clamp(1.35rem,1.75vw,1.9rem)] font-extrabold leading-none tabular-nums">{fmtStat(v, d)}</p>
      <p className="mt-1.5 min-h-[1rem] text-xs font-bold uppercase leading-4 tracking-[0.12em] text-brand-accent">{u ? <span className="normal-case">{u}</span> : <span aria-hidden>&nbsp;</span>}</p>
      <p className="mt-1 text-xs leading-snug text-muted [overflow-wrap:anywhere]">{description}</p>
    </div>
  );
}
