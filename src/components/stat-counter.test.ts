import { describe, expect, it } from 'vitest';
import { fmtStat, splitStat, statDecimals } from './stat-counter';

describe('indicadores corporativos', () => {
  it('muestra el valor exacto, sin redondear sus decimales', () => {
    expect(fmtStat(1.25, statDecimals(1.25))).toBe('1,25');
    expect(fmtStat(12.5, statDecimals(12.5))).toBe('12,5');
    expect(fmtStat(148, statDecimals(148))).toBe('148');
  });
  it('separador de miles uniforme (también con 4 cifras)', () => {
    expect(fmtStat(1200, 0)).toBe('1.200');
    expect(fmtStat(23450, 0)).toBe('23.450');
  });
  it('separa cifra, unidad y descripción sin repetir la unidad', () => {
    expect(splitStat(null, 'MWp instalados')).toEqual({ unit: 'MWp', description: 'Potencia instalada' });
    expect(splitStat(null, 'Energía generada (MWh)')).toEqual({ unit: 'MWh', description: 'Energía generada' });
    expect(splitStat(null, 'Toneladas de CO₂ evitadas')).toEqual({ unit: 't CO₂', description: 'Emisiones de CO₂ evitadas' });
    expect(splitStat(null, 'Proyectos ejecutados')).toEqual({ unit: null, description: 'Proyectos ejecutados' });
    expect(splitStat('t', 'Toneladas de CO₂ evitadas')).toEqual({ unit: 't CO₂', description: 'Emisiones de CO₂ evitadas' });
    expect(splitStat('MWh', 'Energía generada (MWh)')).toEqual({ unit: 'MWh', description: 'Energía generada' });
    expect(splitStat('MWp', 'MWp instalados')).toEqual({ unit: 'MWp', description: 'Potencia instalada' });
    expect(splitStat('kWp', 'Potencia instalada')).toEqual({ unit: 'kWp', description: 'Potencia instalada' });
    expect(splitStat('  ', 'Clientes atendidos')).toEqual({ unit: null, description: 'Clientes atendidos' });
  });
});
