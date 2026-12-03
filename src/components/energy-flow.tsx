'use client';
import { useEffect, useRef, useState } from 'react';

type Scene = 'day' | 'night' | 'outage';
const SCENES: { id: Scene; label: string; title: string; text: string }[] = [
  { id: 'day', label: 'De día', title: 'De día: el sol abastece tu casa y carga las baterías', text: 'Los paneles alimentan tus equipos a través del inversor y cargan las baterías. Si sobra energía, se registra en el medidor bidireccional.' },
  { id: 'night', label: 'De noche', title: 'De noche: tus baterías toman el relevo', text: 'Las baterías alimentan tu casa con la energía que guardaste durante el día. Si hace falta, la red complementa.' },
  { id: 'outage', label: 'Apagón', title: 'En un apagón: tu casa sigue funcionando', text: 'El inversor se aísla de la red automáticamente y las baterías, con ayuda de los paneles si es de día, mantienen encendidas las cargas respaldadas.' },
];

// Trayectorias de los flujos (coordenadas del viewBox 0 0 760 430).
const P = {
  solar: 'M170 128 C 250 140, 300 200, 352 214',
  house: 'M438 226 C 510 240, 560 290, 606 306',
  battery: 'M395 262 L395 322',
  grid: 'M622 132 C 560 150, 490 190, 438 210',
};

/**
 * Ilustración animada del flujo de energía de un sistema híbrido (paneles, inversor, baterías, casa y red) en tres
 * escenarios. Cambia sola cada 6 s mientras está a la vista, se detiene al elegir un escenario y respeta
 * prefers-reduced-motion (sin movimiento de flujos ni cambio automático). Solo transform/opacity/stroke-dashoffset.
 */
export function EnergyFlow() {
  const [scene, setScene] = useState<Scene>('day');
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!auto || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let visible = false, timer = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    if (ref.current) io.observe(ref.current);
    timer = window.setInterval(() => { if (visible) setScene((s) => SCENES[(SCENES.findIndex((x) => x.id === s) + 1) % SCENES.length].id); }, 6000);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [auto]);

  const cur = SCENES.find((s) => s.id === scene)!;
  const sun = scene !== 'night';
  const gridUp = scene !== 'outage';
  // Flujo activo: [trayectoria, color, sentido inverso]
  const flows: [string, string, boolean][] = [];
  if (scene === 'day') flows.push([P.solar, 'rgb(var(--brand))', false], [P.house, 'rgb(var(--brand))', false], [P.battery, 'rgb(var(--brand))', false], [P.grid, 'rgb(var(--accent))', true]);
  if (scene === 'night') flows.push([P.battery, 'rgb(var(--accent))', true], [P.house, 'rgb(var(--accent))', false], [P.grid, 'rgb(var(--accent))', false]);
  if (scene === 'outage') flows.push([P.solar, 'rgb(var(--brand))', false], [P.battery, 'rgb(var(--accent))', true], [P.house, 'rgb(var(--brand))', false]);

  return (
    <div ref={ref} className="overflow-hidden rounded-3xl border border-white/10 bg-brand-dark text-white shadow-2xl shadow-black/20">
      <div role="tablist" aria-label="Escenario" className="flex gap-1 border-b border-white/10 p-2">
        {SCENES.map((s) => (
          <button key={s.id} role="tab" aria-selected={scene === s.id} onClick={() => { setScene(s.id); setAuto(false); }}
            className={`flex-1 rounded-full px-3 py-2.5 text-sm font-semibold transition sm:text-[15px] ${scene === s.id ? (s.id === 'outage' ? 'bg-white text-brand-dark' : 'bg-brand text-brand-dark') : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="relative">
        <svg viewBox="0 0 760 430" className="block h-auto w-full" role="img" aria-label={cur.title}>
          <defs>
            <radialGradient id="ef-sky" cx="20%" cy="0%" r="90%"><stop offset="0" stopColor={sun ? 'rgba(253,201,19,.28)' : 'rgba(0,130,170,.25)'} /><stop offset="1" stopColor="rgba(0,0,0,0)" /></radialGradient>
          </defs>
          <rect width="760" height="430" fill="url(#ef-sky)" className="transition-all duration-700" />
          {/* Sol o luna */}
          <g className="transition-opacity duration-700" style={{ opacity: sun ? 1 : 0 }}>
            <circle cx="70" cy="58" r="24" fill="rgb(var(--brand))" className="ef-sun" />
          </g>
          <g className="transition-opacity duration-700" style={{ opacity: sun ? 0 : 1 }}>
            <path d="M82 40 a24 24 0 1 0 14 40 a19 19 0 1 1 -14 -40Z" fill="#cfe9f2" />
          </g>

          {/* Flujos: base tenue y trazo animado encima */}
          {Object.values(P).map((d) => <path key={d} d={d} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" strokeLinecap="round" />)}
          {flows.map(([d, c, rev]) => <path key={scene + d} d={d} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeDasharray="4 14" className={`ef-flow ${rev ? 'ef-rev' : ''}`} />)}

          {/* Paneles */}
          <g transform="translate(70 92)">
            {[0, 1, 2].map((i) => <path key={i} d={`M${i * 34} 44 L${i * 34 + 10} 0 L${i * 34 + 40} 0 L${i * 34 + 30} 44 Z`} fill={sun ? '#0e5f7a' : '#163847'} stroke="#7fd3ea" strokeOpacity=".5" className="transition-colors duration-700" />)}
            <text x="55" y="76" textAnchor="middle" className="ef-label">Paneles</text>
          </g>

          {/* Red eléctrica */}
          <g transform="translate(622 52)" className="transition-opacity duration-500" style={{ opacity: gridUp ? 1 : 0.45 }}>
            <path d="M30 0 L14 90 M30 0 L46 90 M8 22 H52 M12 44 H48 M20 66 H40 M14 90 L46 66 M46 90 L14 66" stroke="#cfd8dc" strokeWidth="3" fill="none" />
            {!gridUp && <g stroke="#ff6b6b" strokeWidth="5" strokeLinecap="round"><path d="M10 26 L50 66" /><path d="M50 26 L10 66" /></g>}
            <text x="30" y="118" textAnchor="middle" className="ef-label">{gridUp ? 'Red eléctrica' : 'Red sin servicio'}</text>
          </g>

          {/* Inversor */}
          <g transform="translate(352 178)">
            <rect width="86" height="84" rx="12" fill="#2f3a40" stroke="rgba(255,255,255,.35)" />
            <path d="M22 44 q10 -16 20 0 t20 0" stroke="rgb(var(--brand))" strokeWidth="4" fill="none" />
            <circle cx="70" cy="16" r="4" fill={scene === 'outage' ? 'rgb(var(--brand))' : '#4ade80'} />
            <text x="43" y="-12" textAnchor="middle" className="ef-label">Inversor híbrido</text>
          </g>

          {/* Baterías: el nivel sube al cargar y baja al descargar */}
          <g transform="translate(355 322)">
            <rect width="80" height="70" rx="10" fill="#2f3a40" stroke="rgba(255,255,255,.35)" />
            <rect x="32" y="-7" width="16" height="7" rx="2" fill="rgba(255,255,255,.35)" />
            <rect x="8" y="8" width="64" height="54" rx="5" fill="rgba(255,255,255,.06)" />
            <rect x="8" y="8" width="64" height="54" rx="5" fill={scene === 'day' ? 'rgb(var(--brand))' : 'rgb(var(--accent))'} className={`ef-level ${scene === 'day' ? 'ef-charge' : 'ef-discharge'}`} />
            <text x="40" y="96" textAnchor="middle" className="ef-label">Baterías de litio</text>
          </g>

          {/* Casa: ventanas encendidas mientras tiene energía */}
          <g transform="translate(606 262)">
            <path d="M0 50 L60 4 L120 50 V128 H0 Z" fill="#39454b" stroke="rgba(255,255,255,.35)" />
            {[[18, 62], [72, 62]].map(([x, y]) => <rect key={x} x={x} y={y} width="30" height="26" rx="3" fill="rgb(var(--brand))" className="ef-window" />)}
            <rect x="46" y="96" width="26" height="32" rx="3" fill="#2a3337" />
            <text x="60" y="152" textAnchor="middle" className="ef-label">Tu casa</text>
          </g>
        </svg>
      </div>
      <div className="border-t border-white/10 p-5 sm:p-6" aria-live="polite">
        <p className="font-display text-lg font-bold">{cur.title}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-white/75">{cur.text}</p>
      </div>
    </div>
  );
}
