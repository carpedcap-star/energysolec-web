import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { CALC_IMAGES, CALC_IMAGES_DIR, type CalcImageId } from '@/content/calculator-images';

export type CalcImageSet = Partial<Record<CalcImageId, { src: string; width: number; height: number; alt: string }>>;

/** Imágenes de la propuesta que ya existen en `public/calculadora/` (las que faltan se muestran como espacio gráfico). */
export function availableCalcImages(): CalcImageSet {
  const out: CalcImageSet = {};
  for (const [id, img] of Object.entries(CALC_IMAGES) as [CalcImageId, (typeof CALC_IMAGES)[CalcImageId]][]) {
    if (existsSync(path.join(process.cwd(), 'public', CALC_IMAGES_DIR, img.file)))
      out[id] = { src: `/${CALC_IMAGES_DIR}/${img.file}`, width: img.width, height: img.height, alt: img.alt };
  }
  return out;
}

/** Ruta absoluta de una imagen para el PDF, o null si todavía no existe. */
export function calcImagePath(id: CalcImageId): string | null {
  const p = path.join(process.cwd(), 'public', CALC_IMAGES_DIR, CALC_IMAGES[id].file);
  return existsSync(p) ? p : null;
}
