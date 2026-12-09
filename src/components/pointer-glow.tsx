'use client';
import { useEffect } from 'react';

/** La luz de las tarjetas fotográficas sigue al puntero (variables --gx/--gy). Solo con mouse o lápiz; nada en táctil. */
export function PointerGlow() {
  useEffect(() => {
    if (!matchMedia('(hover: hover)').matches) return;
    let frame = 0; let ev: PointerEvent | null = null;
    const apply = () => {
      frame = 0;
      const card = (ev?.target as Element | null)?.closest<HTMLElement>('.photo-card');
      if (!card || !ev) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--gx', `${((ev.clientX - r.left) / r.width) * 100}%`);
      card.style.setProperty('--gy', `${((ev.clientY - r.top) / r.height) * 100}%`);
    };
    const onMove = (e: PointerEvent) => { ev = e; if (!frame) frame = requestAnimationFrame(apply); };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => { document.removeEventListener('pointermove', onMove); if (frame) cancelAnimationFrame(frame); };
  }, []);
  return null;
}
