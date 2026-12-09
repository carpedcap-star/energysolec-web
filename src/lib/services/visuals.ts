import disponibles from '@/content/fondos-disponibles.json';

/**
 * Fondo de una tarjeta: la imagen cargada en el panel; si no, el fondo ilustrativo public/fondos/<clave>.webp si ya se
 * cargó (lista en fondos-disponibles.json, generada por scripts/optimizar-fondos.mjs); si no, null → fondo gráfico de
 * la marca. Nunca se toman fotos de proyectos como fondo (esas son contenido documental de /proyectos y del blog).
 */
export function fondo(panel: string | null | undefined, clave: string, available: readonly string[] = disponibles as string[]): string | null {
  if (panel) return panel;
  return available.includes(clave) ? `/fondos/${clave}.webp` : null;
}

export const VENTAJAS = ['ahorro-medible', 'continuidad-operativa', 'capacidad-epc', 'respaldo-tecnologico'] as const;
export const ETAPAS = ['factibilidad', 'ingenieria', 'procura', 'construccion', 'puesta-en-marcha', 'operacion'] as const;
