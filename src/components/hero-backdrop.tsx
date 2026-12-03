import type React from 'react';

/**
 * Destellos eléctricos sutiles (amarillo corporativo y azul eléctrico) sobre el fondo de paneles: cada uno aparece un
 * instante, alternando un color cada 10 s (dentro del rango pedido de 8 a 12 s). Solo opacidad y transformaciones (sin repintar la página);
 * se desactivan con prefers-reduced-motion (globals.css).
 */
export function HeroSparks() {
  // Dos eventos alternos (amarillo y azul): ciclo de 20 s cada uno, desfasados 10 s → un destello cada 10 s.
  // Los retrasos negativos hacen que el primero aparezca ~2 s después de cargar la página.
  const Y = 'rgba(253,201,19,.8)', B = 'rgba(56,198,255,.75)';
  const sparks: { cls: string; style: React.CSSProperties }[] = [
    { cls: 'hero-spark hero-glow', style: { left: '64%', top: '60%', '--c': Y, '--delay': '-15.6s' } as React.CSSProperties },
    { cls: 'hero-spark hero-streak', style: { left: '52%', top: '70%', '--c': Y, '--delay': '-15.4s' } as React.CSSProperties },
    { cls: 'hero-spark hero-glow', style: { left: '22%', top: '78%', '--c': B, '--delay': '-5.6s' } as React.CSSProperties },
    { cls: 'hero-spark hero-streak', style: { left: '8%', top: '86%', '--c': B, '--delay': '-5.4s' } as React.CSSProperties },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {sparks.map((s, i) => <span key={i} className={s.cls} style={s.style} />)}
    </div>
  );
}

/** Geometría de los módulos en perspectiva del fondo (la comparten el fondo y los pulsos de luz). */
const PANELS = Array.from({ length: 9 }).flatMap((_, r) => Array.from({ length: 14 }).map((_, c) => {
  const y = 120 + r * r * 5 + r * 20, h = 8 + r * 4.5, w = 60 + r * 9, x = c * (w + 6) - r * 40 + 30;
  return `M${x} ${y + h} L${x + w * 0.12} ${y} L${x + w} ${y} L${x + w * 0.88} ${y + h} Z`;
}));

/**
 * Fondo abstracto de módulos solares en perspectiva, ligero (SVG) hasta cargar fotografía real. Dos pulsos de luz
 * (amarillo y azul) recorren los paneles periódicamente: una banda con degradado, recortada a la forma de los módulos,
 * que solo se desplaza con transform (globals.css .panel-pulse); sin animación con prefers-reduced-motion.
 */
export function HeroBackdrop() {
  return (
    <div className="absolute inset-0 -z-10" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,rgba(253,201,19,.22),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(0,130,170,.25),transparent_50%)]" />
      <svg className="absolute bottom-0 left-0 h-[60%] w-full opacity-[0.22]" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice">
        <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0082AA" stopOpacity="0" /><stop offset="1" stopColor="#0082AA" /></linearGradient></defs>
        {PANELS.map((d, i) => <path key={i} d={d} fill="url(#g)" stroke="#5fc3e0" strokeOpacity=".35" strokeWidth=".6" />)}
      </svg>
      <svg className="absolute bottom-0 left-0 h-[60%] w-full" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice">
        <defs>
          <clipPath id="panel-clip">{PANELS.map((d, i) => <path key={i} d={d} />)}</clipPath>
          <linearGradient id="pulse-y" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#FDC913" stopOpacity="0" /><stop offset=".5" stopColor="#FDC913" stopOpacity=".55" /><stop offset="1" stopColor="#FDC913" stopOpacity="0" /></linearGradient>
          <linearGradient id="pulse-b" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#00AEEF" stopOpacity="0" /><stop offset=".5" stopColor="#38C6FF" stopOpacity=".6" /><stop offset="1" stopColor="#00AEEF" stopOpacity="0" /></linearGradient>
        </defs>
        <g clipPath="url(#panel-clip)">
          <rect className="panel-pulse" x="-420" y="0" width="300" height="500" fill="url(#pulse-y)" style={{ animationDelay: '1s' } as React.CSSProperties} />
          <rect className="panel-pulse" x="-420" y="0" width="240" height="500" fill="url(#pulse-b)" style={{ animationDelay: '5.5s' } as React.CSSProperties} />
        </g>
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-brand-dark to-transparent" />
    </div>
  );
}
