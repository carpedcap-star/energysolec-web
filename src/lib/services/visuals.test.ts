import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EPC_STEPS } from '@/content/landings';
import { FONDOS } from '@/content/fondos';
import { SEGMENTS, SERVICES } from '@/content/segments';
import { ETAPAS, VENTAJAS, fondo } from './visuals';

describe('fondos de las tarjetas', () => {
  it('prioridad: panel, luego el archivo cargado, luego el fondo gráfico (null); nunca fotos de proyectos', () => {
    expect(fondo('https://x.supabase.co/a.webp', 'unidades/residencial', ['unidades/residencial'])).toBe('https://x.supabase.co/a.webp');
    expect(fondo(null, 'unidades/residencial', ['unidades/residencial'])).toBe('/fondos/unidades/residencial.webp');
    expect(fondo(undefined, 'unidades/comercial', ['unidades/residencial'])).toBeNull();
    expect(readFileSync('src/lib/services/visuals.ts', 'utf8')).not.toMatch(/listProjects|gallery|\/calculadora\//);
  });
  it('hay un fondo distinto por cada unidad, servicio, ventaja y etapa', () => {
    const keys = [
      ...SEGMENTS.map((s) => `unidades/${s.slug}`), ...SERVICES.map((s) => `servicios/${s.slug}`),
      ...VENTAJAS.map((v) => `ventajas/${v}`), ...ETAPAS.map((e) => `etapas/${e}`), 'servicios/portada',
    ];
    expect(ETAPAS).toHaveLength(EPC_STEPS.length);
    expect(new Set(keys).size).toBe(keys.length);
    expect(Object.keys(FONDOS).sort()).toEqual([...keys].sort());
  });
  it('la lista de archivos disponibles coincide con public/fondos', async () => {
    const { existsSync } = await import('node:fs');
    const disponibles: string[] = JSON.parse(readFileSync('src/content/fondos-disponibles.json', 'utf8'));
    for (const k of disponibles) { expect(FONDOS[k]).toBeDefined(); expect(existsSync(`public/fondos/${k}.webp`)).toBe(true); }
  });
});
