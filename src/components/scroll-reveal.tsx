'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Aparición progresiva al desplazarse: los elementos con `data-reveal` entran con un desvanecido suave (globals.css);
 * `data-reveal-delay="0.1"` escalona elementos vecinos. Se revela todo lo que ya está a la vista o por encima de ella,
 * así un desplazamiento rápido (tecla Fin, enlace a una sección) nunca deja secciones ocultas. Lo visible al cargar
 * aparece sin espera; sin JS o con prefers-reduced-motion todo queda visible.
 */
export function ScrollReveal() {
  const path = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.92;
      document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-revealed])').forEach((el) => {
        if (el.getBoundingClientRect().top < limit) {
          const d = el.dataset.revealDelay; if (d) el.style.setProperty('--rd', `${d}s`);
          el.dataset.revealed = '';
        }
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    // Primera pasada antes de activar la clase: lo que ya está en pantalla no parpadea.
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) el.dataset.revealed = ''; });
    root.classList.add('js-reveal');
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const mo = new MutationObserver(schedule);
    mo.observe(document.getElementById('contenido') ?? document.body, { childList: true, subtree: true });
    return () => { window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); mo.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, [path]);
  return null;
}
