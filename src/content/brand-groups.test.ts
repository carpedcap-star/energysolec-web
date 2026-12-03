import { describe, expect, it } from 'vitest';
import { brandAppliesTo, brandGroupOf, groupBrands } from './brand-groups';

describe('grupos de marcas', () => {
  it('clasifica las marcas por aplicación', () => {
    expect(brandGroupOf('AE Solar')).toBe('paneles');
    expect(brandGroupOf('KACO New Energy – Siemens')).toBe('inversores');
    expect(brandGroupOf('Pylontech')).toBe('baterias');
    expect(brandGroupOf('Suntree')).toBe('protecciones');
    expect(brandGroupOf('ACESCO Alurack')).toBe('estructuras');
    expect(brandGroupOf('Alumione!')).toBe('estructuras');
    expect(brandGroupOf('MUST')).toBe('inversores');
    expect(brandGroupOf('Marca nueva')).toBe('otras');
    expect(brandGroupOf('Plasma Co')).toBe('otras');
  });
  it('filtra por segmento y omite grupos vacíos', () => {
    expect(brandAppliesTo('Must', 'industrial')).toBe(false);
    expect(brandAppliesTo('KACO', 'industrial')).toBe(true);
    const g = groupBrands([{ name: 'BYD' }, { name: 'AE Solar' }]);
    expect(g.map((x) => x.id)).toEqual(['paneles', 'baterias']);
  });
});
