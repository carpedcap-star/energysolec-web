'use client';
import { useEffect, useRef, useState } from 'react';

type Box = { x: number; y: number; w: number; h: number }; // fracciones de la imagen

/**
 * Logo de marca que ocupa todo su contenedor sin deformarse ni recortarse. Si el archivo trae márgenes vacíos
 * (blancos o transparentes) se detectan en el navegador y solo se muestra el área con contenido; el archivo
 * cargado en el panel no cambia. Si la imagen no se puede leer, se muestra completa con object-contain.
 */
// Va dentro de una casilla con `relative` (y tamaño propio, p. ej. aspect-ratio); `inset` fija el margen interior.
export function BrandLogoFit({ src, alt, className = '', inset = 'inset-[4%]' }: { src: string; alt: string; className?: string; inset?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [cors, setCors] = useState(true);
  const [box, setBox] = useState<Box | null>(null);
  const [size, setSize] = useState<{ W: number; H: number; nw: number; nh: number } | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize((s) => (s ? { ...s, W: e.contentRect.width, H: e.contentRect.height } : s)));
    ro.observe(el);
    // La imagen pudo terminar de cargar antes de que React se active: en ese caso onLoad no llega.
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth) onLoad(img);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function onLoad(img: HTMLImageElement) {
    const nw = img.naturalWidth, nh = img.naturalHeight;
    const el = wrap.current;
    if (!nw || !nh || !el) return;
    setSize({ W: el.clientWidth, H: el.clientHeight, nw, nh });
    try { setBox(cors ? contentBox(img, nw, nh) : null); } catch { setBox(null); }
  }

  // Posición del área con contenido, ajustada (contain) y centrada en el contenedor.
  let style: React.CSSProperties | undefined;
  if (box && size && size.W && size.H) {
    const cw = box.w * size.nw, ch = box.h * size.nh;
    const s = Math.min(size.W / cw, size.H / ch);
    style = {
      position: 'absolute', maxWidth: 'none', width: size.nw * s, height: size.nh * s,
      left: (size.W - cw * s) / 2 - box.x * size.nw * s, top: (size.H - ch * s) / 2 - box.y * size.nh * s,
    };
  }
  return (
    <div ref={wrap} className={`absolute overflow-hidden ${inset} ${className}`}>
      {/* crossOrigin: el almacenamiento público responde con CORS abierto y así el lienzo puede leer los píxeles. */}
      <img ref={imgRef} src={src} alt={alt} loading="lazy" decoding="async" crossOrigin={cors ? 'anonymous' : undefined}
        onLoad={(e) => onLoad(e.currentTarget)} onError={() => { if (cors) { setCors(false); setBox(null); } }}
        style={style} className={style ? '' : 'h-full w-full object-contain'} />
    </div>
  );
}

/** Rectángulo con contenido: excluye los bordes del color de la esquina (blanco o transparente). Null si no hay margen que quitar. */
function contentBox(img: HTMLImageElement, nw: number, nh: number): Box | null {
  const k = Math.min(1, 240 / Math.max(nw, nh));
  const w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const bg = [d[0], d[1], d[2], d[3]];
  const transparentBg = bg[3] < 16;
  const lightBg = bg[0] > 225 && bg[1] > 225 && bg[2] > 225;
  if (!transparentBg && !lightBg) return null; // fondo de color propio: el logo se muestra completo
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const empty = d[i + 3] < 16 || (!transparentBg && Math.abs(d[i] - bg[0]) < 24 && Math.abs(d[i + 1] - bg[1]) < 24 && Math.abs(d[i + 2] - bg[2]) < 24);
    if (!empty) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  const pad = 1; // un píxel de holgura para no rozar el trazo
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const b = { x: x0 / w, y: y0 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h };
  return b.w > 0.97 && b.h > 0.97 ? null : b;
}
