import type { Segment } from '@/lib/data/types';

/**
 * Aplicación de cada marca para agruparlas en la web (paneles, inversores, baterías…) y mostrar en cada landing las que
 * corresponden. Es solo la categoría de producto del fabricante: la relación comercial, si existe, sale SIEMPRE de
 * `toPublicBrand` (respaldo verificado y vigente). Las marcas se cargan y publican desde /admin/marcas; una marca que no
 * coincide con ninguna regla se muestra en «Otras marcas».
 */
export type BrandGroupId = 'paneles' | 'inversores' | 'baterias' | 'protecciones' | 'estructuras' | 'otras';

export const BRAND_GROUPS: { id: BrandGroupId; title: string; text: string }[] = [
  { id: 'paneles', title: 'Paneles solares', text: 'Módulos fotovoltaicos para cubiertas y plantas en suelo.' },
  { id: 'inversores', title: 'Inversores', text: 'Conexión a red, híbridos y aislados, de vivienda a planta industrial.' },
  { id: 'baterias', title: 'Baterías de litio', text: 'Almacenamiento para respaldo y autoconsumo nocturno.' },
  { id: 'protecciones', title: 'Protecciones eléctricas', text: 'Fusibles, seccionadores y protecciones contra sobretensiones.' },
  { id: 'estructuras', title: 'Estructuras de montaje', text: 'Soportes para cubierta metálica, losa y suelo.' },
  { id: 'otras', title: 'Otras marcas', text: '' },
];

const ALL: Segment[] = ['residencial', 'comercial', 'industrial'];
/** Clave = nombre normalizado (minúsculas, solo letras y números) que contiene la marca. */
const RULES: { key: string; group: BrandGroupId; segments: Segment[] }[] = [
  { key: 'aesolar', group: 'paneles', segments: ALL },
  { key: 'kaco', group: 'inversores', segments: ['comercial', 'industrial'] },
  { key: 'huawei', group: 'inversores', segments: ALL },
  { key: 'goodwe', group: 'inversores', segments: ['residencial', 'comercial'] },
  { key: 'sma', group: 'inversores', segments: ALL },
  { key: 'fronius', group: 'inversores', segments: ['residencial', 'comercial'] },
  { key: 'deye', group: 'inversores', segments: ['residencial', 'comercial'] },
  { key: 'must', group: 'inversores', segments: ['residencial'] },
  { key: 'pylontech', group: 'baterias', segments: ['residencial', 'comercial'] },
  { key: 'byd', group: 'baterias', segments: ALL },
  { key: 'suntree', group: 'protecciones', segments: ALL },
  { key: 'acesco', group: 'estructuras', segments: ALL },
  { key: 'alurack', group: 'estructuras', segments: ALL },
  { key: 'alumione', group: 'estructuras', segments: ALL },
];

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function brandRule(name: string) {
  const n = norm(name);
  // «sma» exige coincidencia exacta o al inicio para no confundirse con otros nombres que la contengan.
  return RULES.find((r) => (r.key === 'sma' ? n === 'sma' || n.startsWith('smasolar') : n.includes(r.key))) ?? null;
}

export const brandGroupOf = (name: string): BrandGroupId => brandRule(name)?.group ?? 'otras';
export const brandAppliesTo = (name: string, segment: Segment) => brandRule(name)?.segments.includes(segment) ?? false;

/** Agrupa en el orden de BRAND_GROUPS y omite los grupos vacíos. */
export function groupBrands<T extends { name: string }>(brands: T[]) {
  return BRAND_GROUPS.map((g) => ({ ...g, brands: brands.filter((b) => brandGroupOf(b.name) === g.id) })).filter((g) => g.brands.length > 0);
}
