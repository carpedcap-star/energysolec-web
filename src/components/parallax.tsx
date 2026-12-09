'use client';
import { useEffect, useRef } from 'react';

/**
 * Parallax sutil para la foto de una portada: la capa se desplaza más lento que la página. Solo en escritorio
 * (≥ 1024 px) y sin prefers-reduced-motion; en móvil y tableta queda fija. La capa se amplía para no dejar bordes.
 */
export function Parallax({ children, speed = 0.2 }: { children: React.ReactNode; speed?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.parentElement!.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      el.style.transform = mq.matches ? `translate3d(0, ${Math.round(-r.top * speed)}px, 0) scale(1.12)` : '';
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    mq.addEventListener('change', schedule);
    return () => { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); mq.removeEventListener('change', schedule); if (frame) cancelAnimationFrame(frame); };
  }, [speed]);
  return <div ref={ref} aria-hidden className="parallax-layer absolute inset-0 -z-10">{children}</div>;
}
