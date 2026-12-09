import Image from 'next/image';

/**
 * Capas de fondo de una tarjeta fotográfica (.photo-card en globals.css): foto con zoom al pasar el cursor,
 * degradado oscuro para que el texto se lea y luz suave que sigue al puntero (PointerGlow).
 * Sin foto, un fondo grafito con los colores de la marca. La foto es decorativa (alt vacío): el texto la acompaña.
 */
export function PhotoLayers({ src, sizes, priority, shade = 'bottom' }: {
  src: string | null; sizes: string; priority?: boolean;
  /** bottom: texto abajo (tarjetas altas); full: oscurece pareja (recuadros pequeños con texto sobre toda la foto). */
  shade?: 'bottom' | 'full';
}) {
  return (
    <>
      {src
        ? <Image src={src} alt="" fill sizes={sizes} priority={priority} className="photo-card__img -z-10 object-cover" />
        : <div aria-hidden className="absolute inset-0 -z-10 bg-brand-dark bg-[radial-gradient(ellipse_at_85%_0%,rgb(var(--brand)/.28),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgb(var(--accent)/.45),transparent_60%)]" />}
      <div aria-hidden className={`absolute inset-0 -z-10 ${shade === 'bottom'
        ? 'bg-gradient-to-t from-brand-dark/90 via-brand-dark/35 to-transparent'
        : 'bg-gradient-to-t from-brand-dark/85 via-brand-dark/45 to-brand-dark/15'}`} />
      <div aria-hidden className="photo-card__glow absolute inset-0 -z-10" />
    </>
  );
}
