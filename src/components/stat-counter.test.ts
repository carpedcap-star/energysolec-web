import { describe, expect, it } from 'vitest';
import { fmtStat, statDecimals, statUnit } from './stat-counter';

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
  it('no repite la unidad si la etiqueta ya la nombra', () => {
    expect(statUnit('MWp', 'MWp instalados')).toBeNull();
    expect(statUnit('MWh', 'Energía generada (MWh)')).toBeNull();
    expect(statUnit('t', 'Toneladas de CO₂ evitadas')).toBe('t');
    expect(statUnit('MW', 'MWp instalados')).toBe('MW');
    expect(statUnit(null, 'Proyectos ejecutados')).toBeNull();
    expect(statUnit('  ', 'Clientes')).toBeNull();
  });
});
