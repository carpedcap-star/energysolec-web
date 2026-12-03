/**
 * Ilustración pedagógica (sin cifras) de un día típico de un negocio: consumo frente a generación solar. La zona
 * común es el autoconsumo. Las curvas se dibujan al entrar en pantalla (data-reveal + globals.css .sc-*).
 */
export function SelfConsumptionChart({ dark = false }: { dark?: boolean }) {
  const ink = dark ? 'rgba(255,255,255,.8)' : 'rgb(var(--brand-dark) / .75)';
  const grid = dark ? 'rgba(255,255,255,.12)' : 'rgb(var(--brand-dark) / .1)';
  // Consumo: base nocturna, sube en la jornada comercial y baja al cierre. Solar: campana de 6 h a 18 h.
  const load = 'M20 190 C 80 190, 110 185, 140 150 C 170 112, 200 100, 260 98 C 330 96, 370 104, 420 112 C 460 120, 480 150, 520 168 C 560 184, 600 188, 640 190';
  const solar = 'M140 230 C 200 230, 230 70, 330 64 C 430 70, 460 230, 520 230 Z';
  return (
    <figure data-reveal className="sc-chart">
      <svg viewBox="0 0 660 270" className="block h-auto w-full" role="img" aria-label="Curva típica de consumo de un negocio y generación solar durante el día">
        <defs>
          <clipPath id="sc-clip"><path d={solar} /></clipPath>
          <linearGradient id="sc-sun" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgb(var(--brand))" stopOpacity=".85" /><stop offset="1" stopColor="rgb(var(--brand))" stopOpacity=".2" /></linearGradient>
        </defs>
        {[70, 120, 170, 230].map((y) => <line key={y} x1="20" x2="640" y1={y} y2={y} stroke={grid} />)}
        <path d={solar} fill="url(#sc-sun)" className="sc-solar" />
        <path d={`${load} L640 230 L20 230 Z`} fill="rgb(var(--accent) / .35)" clipPath="url(#sc-clip)" className="sc-solar" />
        <path d={load} fill="none" stroke="rgb(var(--accent))" strokeWidth="4" strokeLinecap="round" pathLength={1} className="sc-line" />
        {['0 h', '6 h', '12 h', '18 h', '24 h'].map((t, i) => <text key={t} x={20 + i * 155} y="256" textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'} fill={ink} fontSize="15">{t}</text>)}
      </svg>
      <figcaption className={`mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm ${dark ? 'text-white/80' : 'text-muted'}`}>
        <span className="inline-flex items-center gap-2"><span className="h-1 w-5 rounded-full bg-brand-accent" /> Consumo del negocio</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-5 rounded bg-brand/70" /> Generación solar</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-5 rounded bg-brand-accent/40" /> Autoconsumo: energía que dejas de comprar</span>
      </figcaption>
    </figure>
  );
}
