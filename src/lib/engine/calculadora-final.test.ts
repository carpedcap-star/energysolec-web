import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, CalcParams, m2PerKwp } from './params';
import { DAYS_IN_MONTH, roundInverter } from './solar';
import { runStudy, StudyInput } from './study';
import { effectiveCostTariff, selectTariff } from '../services/tariff-select';
import { mapTimeOfUse, segmentFrom, specialCategory, tariffKeyFromBill, voltageFrom } from '../services/bill';

/** Paneles enteros que caben en `area` m² según las dimensiones del panel y el aprovechamiento de la superficie. */
const mods = (area: number, type: 'techo_metalico' | 'techo_inclinado' | 'losa' | 'terreno', p = DEFAULT_PARAMS) => Math.floor(area / m2PerKwp(p.technical, type) / (p.technical.moduleWp / 1000) + 1e-9);
const flat = (annual: number) => ({ source: 'test', notes: [], monthlyYieldPreLoss: DAYS_IN_MONTH.map((d) => (annual * d) / 365) });
/** Parámetros comerciales activos de Gerencia (no los del código). */
const GERENCIA: CalcParams = CalcParams.parse({
  ...DEFAULT_PARAMS, version: 9, isPlaceholder: false,
  technical: { ...DEFAULT_PARAMS.technical, moduleWp: 730 },
  pricing: {
    ...DEFAULT_PARAMS.pricing, engineeringShare: 0, batteryUsdPerKwh: 380,
    pvTiers: [{ upToKwp: 5, usdPerKwp: 950 }, { upToKwp: 20, usdPerKwp: 850 }, { upToKwp: 100, usdPerKwp: 690 }, { upToKwp: 500, usdPerKwp: 625 }, { upToKwp: 1e9, usdPerKwp: 580 }],
    hybridPvTiers: [{ upToKwp: 5, usdPerKwp: 950 }, { upToKwp: 20, usdPerKwp: 850 }, { upToKwp: 100, usdPerKwp: 690 }, { upToKwp: 500, usdPerKwp: 625 }, { upToKwp: 1e9, usdPerKwp: 580 }],
    offGridPvTiers: [{ upToKwp: 5, usdPerKwp: 950 }, { upToKwp: 20, usdPerKwp: 850 }, { upToKwp: 100, usdPerKwp: 690 }, { upToKwp: 500, usdPerKwp: 625 }, { upToKwp: 1e9, usdPerKwp: 580 }],
    batteryTiers: [{ upToKwh: 1e9, usdPerKwh: 380 }],
  },
});

// Caso real: CNEL EP, «MTCGCD12 - MT Bombeo de Agua con Demanda Horaria».
const CAT = 'MTCGCD12 - MT Bombeo de Agua con Demanda Horaria';
const BANDS = [
  { label: 'Punta media', hours: 'L-V 08:00-18:00', kwh: 29366.82 },
  { label: 'Punta', hours: 'L-V 18:00-22:00', kwh: 6334.2 },
  { label: 'Base', hours: '22:00-08:00', kwh: 6975.78 },
];
const realInput = (o: Record<string, unknown> = {}) => StudyInput.parse({
  mode: 'rapida', segment: 'comercial', objective: 'reducir_factura', province: 'Guayas', distributor: 'CNEL EP', monthlyKwh: 42676.8,
  demandKw: 162.04, powerFactor: 0.95, periodKwh: mapTimeOfUse(BANDS)!.kwh, billedMonthlyUsd: 3776.05, billedMonths: 1,
  specialTariff: CAT, serviceUsd: 3482.07, surfaces: [{ type: 'techo_metalico', areaM2: 1330 }], ...o,
});

describe('caso real: tarifa especial de bombeo con tres franjas', () => {
  it('las franjas se clasifican por su horario, no por el nombre («punta media» es 08-18)', () => {
    expect(mapTimeOfUse(BANDS)).toEqual({ scheme: 'DIFERENCIADA_4', kwh: { lv_08_18: 29366.82, lv_18_22: 6334.2, base: 6975.78 } });
  });
  it('bombeo de agua es una categoría especial: no se asimila a comercial MV horaria', () => {
    expect(specialCategory(CAT)).toBe(CAT);
    expect(tariffKeyFromBill(segmentFrom(CAT), CAT, voltageFrom(CAT), true, 'DIFERENCIADA_4')).toBeNull();
    expect(specialCategory('COMERCIAL CON DEMANDA BV')).toBeNull();
  });
  it('sin el error 500: franjas incompatibles con una tarifa del pliego se advierten y se usa el perfil tipo', () => {
    const t = selectTariff({ segment: 'comercial', province: 'Guayas', tariffKey: 'COM-MV-H', monthlyKwh: 42676.8, demandKw: 162.04, p: DEFAULT_PARAMS });
    const r = runStudy(realInput({ specialTariff: undefined, serviceUsd: undefined }), flat(1300), t, DEFAULT_PARAMS);
    expect(r.warnings.join(' ')).toMatch(/no coinciden con las de la tarifa/);
  });
  it('estudio preliminar con el costo efectivo y los parámetros de Gerencia', () => {
    const t = effectiveCostTariff({ category: CAT, kwh: 42676.8, serviceUsd: 3482.07, distributor: 'CNEL EP', province: 'Guayas', p: GERENCIA });
    expect(t.effective.usdPerKwh).toBeCloseTo(3482.07 / 42676.8, 4);
    const r = runStudy(realInput(), flat(1300), t, GERENCIA);
    expect(r.criticalWarnings!.join(' ')).toMatch(/PRELIMINAR con el costo efectivo/);
    expect(r.criticalWarnings!.join(' ')).toMatch(/no desglosa el cargo de energía/);
    const on = r.alternatives!.find((a) => a.key === 'onGrid')!;
    const s = on.summary!;
    // 1.330 m² de cubierta metálica: área × 85 % ÷ 3,106 m² por panel.
    expect(on.modules).toBeLessThanOrEqual(mods(1330, 'techo_metalico'));
    expect(on.areaM2).toBeLessThanOrEqual(1330);
    // Precio por kWp del tramo de la potencia TOTAL (≤500 kWp: $625) + IVA 15 %, sin ingeniería ni recargos.
    expect(s.investmentUsd).toBeCloseTo(on.kwp * 625 * 1.15, 0);
    expect(s.currentMonthlyUsd).toBe(3776.05);
    expect(s.residualMonthlyUsd).toBeGreaterThan(3776.05 - 3482.07); // las tasas de terceros siguen
    expect(s.paybackYears).toBeCloseTo(s.investmentUsd / (s.savingMonthlyUsd * 12), 1);
    expect(on.inverterKw).toBe(roundInverter(on.kwp / GERENCIA.technical.dcAcRatio));   // relación CC/CA, tamaño comercial
  });
});

describe('superficies combinadas', () => {
  const study = (surfaces: { type: 'techo_metalico' | 'losa' | 'terreno'; areaM2: number | null }[], p = GERENCIA) =>
    runStudy(StudyInput.parse({ mode: 'rapida', segment: 'comercial', objective: 'reducir_factura', province: 'Guayas', monthlyKwh: 30000, surfaces }), flat(1300), selectTariff({ segment: 'comercial', province: 'Guayas', monthlyKwh: 30000, p }), p);
  const modKw = 0.73;
  it('solo techo: limitado por su área y con todos los paneles en el techo', () => {
    const r = study([{ type: 'techo_metalico', areaM2: 300 }]);
    const ps = r.surfaces!.perSurface;
    expect(ps[0].modules).toBe(mods(300, 'techo_metalico'));
    expect(r.sizing.modules).toBe(ps[0].modules);
  });
  it('solo terreno: usa el factor de ocupación del terreno', () => {
    const ps = study([{ type: 'terreno', areaM2: 600 }]).surfaces!.perSurface;
    expect(ps[0].modules).toBe(mods(600, 'terreno'));
  });
  it('techo y terreno: primero el techo aunque el cliente marque el terreno antes', () => {
    const r = study([{ type: 'terreno', areaM2: 2000 }, { type: 'techo_metalico', areaM2: 300 }]);
    const ps = r.surfaces!.perSurface;
    expect(ps.map((x) => x.type)).toEqual(['techo_metalico', 'terreno']);
    expect(ps[0].modules).toBe(mods(300, 'techo_metalico'));       // techo lleno
    expect(ps[0].modules! + ps[1].modules!).toBe(r.sizing.modules);   // el resto en el terreno
    // El precio es el del tramo de la potencia TOTAL, no por superficie.
    const on = r.alternatives!.find((a) => a.key === 'onGrid')!;
    const tier = GERENCIA.pricing.pvTiers.find((t) => on.kwp <= t.upToKwp)!;
    expect(on.summary!.investmentUsd).toBeCloseTo(on.kwp * tier.usdPerKwp * 1.15, 0);
  });
  it('las tres superficies: techo y losa antes que el terreno; sin superar ninguna', () => {
    const r = study([{ type: 'terreno', areaM2: 5000 }, { type: 'losa', areaM2: 240 }, { type: 'techo_metalico', areaM2: 180 }]);
    const ps = r.surfaces!.perSurface;
    expect(ps.at(-1)!.type).toBe('terreno');
    for (const x of ps) if (x.areaM2 != null) expect(x.usedAreaM2!).toBeLessThanOrEqual(x.areaM2);
    expect(ps.reduce((a, x) => a + x.modules!, 0)).toBe(r.sizing.modules);
  });
  it('con área desconocida se puede calcular igual', () => {
    const r = study([{ type: 'techo_metalico', areaM2: null }]);
    expect(r.sizing.modules).toBeGreaterThan(0);
  });
  it('Gerencia puede desactivar la prioridad: se respeta el orden del cliente', () => {
    const p = CalcParams.parse({ ...GERENCIA, technical: { ...GERENCIA.technical, groundLast: false } });
    const ps = study([{ type: 'terreno', areaM2: 2000 }, { type: 'techo_metalico', areaM2: 300 }], p).surfaces!.perSurface;
    expect(ps[0].type).toBe('terreno');
  });
});

describe('parámetros activos de Gerencia', () => {
  it('prevalecen sobre los del código: precio por kWp, panel de 730 Wp, baterías e ingeniería 0 %', () => {
    const r = runStudy(StudyInput.parse({ mode: 'rapida', segment: 'residencial', objective: 'respaldo', province: 'Pichincha', monthlyKwh: 400, backup: 'esencial' }), flat(1300), selectTariff({ segment: 'residencial', province: 'Pichincha', p: GERENCIA }), GERENCIA);
    const on = r.alternatives!.find((a) => a.key === 'onGrid')!;
    expect(on.kwp).toBeCloseTo(on.modules * 0.73, 2);
    const tier = GERENCIA.pricing.pvTiers.find((t) => on.kwp <= t.upToKwp)!;
    expect(on.scenarios.base.capex.engineering).toBe(0);
    expect(on.scenarios.base.capex.total).toBeCloseTo(Math.max(GERENCIA.pricing.minimumProjectUsd, on.kwp * tier.usdPerKwp) * 1.15, 2);
    const hy = r.alternatives!.find((a) => a.key === 'hybrid')!;
    expect(hy.scenarios.base.capex.storage).toBeCloseTo(hy.battery!.nominalKwh * 380, 6);
  });
});

describe('retorno: clasificación comercial y búsqueda de una potencia mejor', () => {
  it('clasificación por años', async () => {
    const { paybackRating } = await import('./alternatives');
    expect([2.9, 3, 3.1, 5, 5.1, 7, 7.1, null].map(paybackRating)).toEqual(['excelente', 'excelente', 'atractivo', 'atractivo', 'moderado', 'moderado', 'optimizar', 'optimizar']);
  });
  it('con retorno > 5 años se evalúan otras potencias con los mismos datos, sin forzar el resultado', () => {
    const t = effectiveCostTariff({ category: CAT, kwh: 42676.8, serviceUsd: 3482.07, energyUsd: 2804, distributor: 'CNEL EP', province: 'Guayas', p: GERENCIA });
    const r = runStudy(realInput({ energyChargesUsd: 2804, surfaces: [{ type: 'techo_metalico', areaM2: 250 }, { type: 'terreno', areaM2: 930 }] }), flat(1242), t, GERENCIA);
    const on = r.alternatives!.find((a) => a.key === 'onGrid')!;
    expect(on.modules).toBe(mods(250, 'techo_metalico') + mods(930, 'terreno'));   // 250 m² de techo y 930 m² de terreno
    expect(r.paybackRating).toBe(paybackOf(on.summary!.paybackYears));
    const o = r.paybackOptimization!;
    expect(o.paybackYears).toBeLessThanOrEqual(on.summary!.paybackYears! + 1e-9);
    expect(o.kwp).toBeLessThanOrEqual(on.kwp);
    const tier = GERENCIA.pricing.pvTiers.find((x) => o.kwp <= x.upToKwp)!;
    expect(o.investmentUsd).toBeCloseTo(Math.max(GERENCIA.pricing.minimumProjectUsd, o.kwp * tier.usdPerKwp) * 1.15, 0);
  });
  it('valoración por franjas: precio de la energía en las horas de sol con los cargos de cada franja', async () => {
    const { solarHourPrice } = await import('../services/tariff-select');
    const kwh = { lv_08_18: 29366.82, lv_18_22: 6334.2, base: 6975.78 };
    const usd = { lv_08_18: 1800, lv_18_22: 600, base: 404 };
    const p = solarHourPrice(kwh, usd)!;
    // Las horas de sol caen en L-V 08-18 y en la base (fines de semana y 06-08): el precio queda entre ambos.
    expect(p).toBeGreaterThan(404 / 6975.78);
    expect(p).toBeLessThan(1800 / 29366.82);
    expect(solarHourPrice(kwh, { lv_08_18: 1800 })).toBeNull();   // falta el precio de una franja con sol: no se inventa
  });
});
const paybackOf = (y: number | null) => (y == null || y > 7 ? 'optimizar' : y > 5 ? 'moderado' : y > 3 ? 'atractivo' : 'excelente');

describe('caso residencial ESE-2026-000010: $189 al mes y 50 m² de techo', () => {
  const P0 = CalcParams.parse({ ...GERENCIA, pricing: { ...GERENCIA.pricing, vatOnCapex: 0, minimumProjectUsd: 0 } });
  const run = (p: CalcParams, kwh: number) => runStudy(StudyInput.parse({ mode: 'rapida', segment: 'residencial', objective: 'reducir_factura', province: 'Guayas', monthlyKwh: kwh, billedMonthlyUsd: 189, billedMonths: 1, surfaces: [{ type: 'techo_metalico', areaM2: 50 }] }), flat(1242), selectTariff({ segment: 'residencial', province: 'Guayas', monthlyKwh: kwh, p }), p);
  it('sin compensación: mismo sistema al 100 % y se evalúa además el balance neto 005/24', () => {
    const r = run(P0, 1300);
    const on = r.alternatives!.find((a) => a.key === 'onGrid')!;
    expect(on.modules).toBe(mods(50, 'techo_metalico'));               // el techo limita: 11 paneles
    const nb = r.netBalanceOption!;
    expect(nb.modules).toBe(on.modules);
    expect(nb.savingMonthlyUsd).toBeGreaterThan(on.summary!.savingMonthlyUsd);
    expect(nb.residualMonthlyUsd).toBeGreaterThan(0);                  // la factura nunca llega a cero
    expect(nb.investmentUsd).toBeCloseTo(nb.kwp * 850, 0);             // tramo hasta 20 kWp, IVA 0 %
    expect(nb.exportedShareNoComp).toBeGreaterThan(0);
  });
  it('con balance neto configurado por Gerencia ya no se calcula la opción aparte', () => {
    const p = CalcParams.parse({ ...P0, financial: { ...P0.financial, exportCompensation: 'net_balance' } });
    const r = run(p, 1300);
    expect(r.netBalanceOption).toBeNull();
    expect(r.alternatives!.find((a) => a.key === 'onGrid')!.modules).toBe(mods(50, 'techo_metalico'));
  });
  it('rótulo de la inversión según el IVA configurado', async () => {
    const { investmentLabel } = await import('../../components/calculator/alternatives');
    expect(investmentLabel({ vatRate: 0 })).toBe('Inversión (IVA 0 %)');
    expect(investmentLabel({ vatRate: 0.15 })).toBe('Inversión (IVA 15 % incl.)');
    expect(run(P0, 1300).vatRate).toBe(0);
  });
});

describe('dimensionamiento al 100 % del consumo y equivalente en años de factura', () => {
  const NB = CalcParams.parse({ ...GERENCIA, financial: { ...GERENCIA.financial, exportCompensation: 'net_balance' }, pricing: { ...GERENCIA.pricing, vatOnCapex: 0, minimumProjectUsd: 0 } });
  it('residencial $189 y 50 m²: ideal al 100 % con su superficie, viable con 11 paneles y años de factura', () => {
    const r = runStudy(StudyInput.parse({ mode: 'rapida', segment: 'residencial', objective: 'reducir_factura', province: 'Guayas', monthlyKwh: 1300, billedMonthlyUsd: 189, billedMonths: 1, surfaces: [{ type: 'techo_metalico', areaM2: 50 }] }), flat(1242), selectTariff({ segment: 'residencial', province: 'Guayas', monthlyKwh: 1300, p: NB }), NB);
    const id = r.idealSystem!;
    const yieldNet = r.sizing.specificYieldYear1;
    expect(id.kwp * yieldNet).toBeGreaterThan(1300 * 12 * 0.97);       // 100 % del consumo anual (± un panel)
    expect(id.kwp * yieldNet).toBeLessThan(1300 * 12 * 1.04);
    expect(id.limitedByArea).toBe(true);
    expect(id.areaM2).toBeGreaterThan(50);                               // superficie total necesaria, no se oculta
    const on = r.alternatives!.find((a) => a.key === 'onGrid')!;
    expect(on.modules).toBe(mods(50, 'techo_metalico'));                 // viable con 50 m²
    expect(on.coverage).toBeLessThan(id.coverage);
    expect(id.investmentUsd).toBeCloseTo(id.kwp * 850, 0);               // ≤ 20 kWp: $850/kWp, IVA 0 %
    expect(r.billYearsEquivalent!.ideal).toBeCloseTo(id.investmentUsd / (189 * 12), 2);
    expect(r.billYearsEquivalent!.viable).toBeCloseTo(on.summary!.investmentUsd / (189 * 12), 2);
    expect(r.billYearsEquivalent!.preliminary).toBe(true);
    expect(on.summary!.residualMonthlyUsd).toBeGreaterThan(0);           // comercialización y tasas se mantienen
  });
  it('ejemplo del pedido: $6.825,50 con $189 al mes equivalen a 3,01 años de factura', () => {
    expect(Math.round((6825.5 / (189 * 12)) * 100) / 100).toBe(3.01);
  });
  it('bombeo con techo, losa y terreno: ideal al 100 % y viable con las tres superficies', () => {
    const t = effectiveCostTariff({ category: CAT, kwh: 42676.8, serviceUsd: 3482.07, energyUsd: 2804, distributor: 'CNEL EP', province: 'Guayas', p: NB });
    const r = runStudy(realInput({ energyChargesUsd: 2804, surfaces: [{ type: 'terreno', areaM2: 930 }, { type: 'losa', areaM2: 120 }, { type: 'techo_metalico', areaM2: 250 }] }), flat(1242), t, NB);
    const id = r.idealSystem!;
    expect(id.kwp * r.sizing.specificYieldYear1).toBeGreaterThan(42676.8 * 12 * 0.97);
    expect(id.limitedByArea).toBe(true);
    const on = r.alternatives!.find((a) => a.key === 'onGrid')!;
    const ps = r.surfaces!.perSurface;
    expect(ps.at(-1)!.type).toBe('terreno');                             // techo y losa antes que el terreno
    expect(on.modules).toBe(ps.reduce((a, x) => a + x.modules!, 0));
    for (const x of ps) expect(x.usedAreaM2!).toBeLessThanOrEqual(x.areaM2!);
    expect(r.billYearsEquivalent!.ideal).toBeCloseTo(id.investmentUsd / (3776.05 * 12), 2);
  });
});

describe('auditoría de precios por tramo', () => {
  it('8,03 kWp: con la tabla «hasta 5 kWp $950 · hasta 20 kWp $850» corresponde $850; con «hasta 10 kWp $950», $7.628,50 y 3,36 años de factura', async () => {
    const { capex } = await import('./finance');
    const p0 = CalcParams.parse({ ...GERENCIA, pricing: { ...GERENCIA.pricing, vatOnCapex: 0, minimumProjectUsd: 0 } });
    expect(capex(p0, 8.03, 0, 1, { system: 'onGrid' }).total).toBeCloseTo(8.03 * 850, 6);          // $6.825,50
    const tiers = [{ upToKwp: 10, usdPerKwp: 950 }, ...p0.pricing.pvTiers.slice(1)];
    const p1 = CalcParams.parse({ ...p0, pricing: { ...p0.pricing, pvTiers: tiers } });
    const inv = capex(p1, 8.03, 0, 1, { system: 'onGrid' }).total;
    expect(inv).toBeCloseTo(7628.5, 6);                                                             // 8,03 × $950, IVA 0 %
    expect(Math.round((inv / (189 * 12)) * 100) / 100).toBe(3.36);
    // Sin recargos: ingeniería 0 %, estructura 0 y mínimo 0 → inversión = kWp × precio del tramo.
    expect(capex(p1, 8.03, 0, 1, { system: 'onGrid', mountingKwp: { cubierta_metalica: 8.03 } }).total).toBeCloseTo(7628.5, 6);
  });
  it('panel de 730 W: 2,384 × 1,303 m; 50 m² de techo metálico al 85 % → 13 paneles', () => {
    expect(mods(50, 'techo_metalico')).toBe(13);
    expect(mods(50, 'techo_inclinado')).toBe(12);
    expect(mods(50, 'losa')).toBe(12);
    expect(mods(50, 'terreno')).toBe(11);
  });
});

describe('estimación comercial pública (orden definitiva)', () => {
  const TABLA = [{ upToKwp: 10, usdPerKwp: 950 }, { upToKwp: 20, usdPerKwp: 850 }, { upToKwp: 100, usdPerKwp: 690 }, { upToKwp: 500, usdPerKwp: 625 }, { upToKwp: 1e9, usdPerKwp: 580 }];
  const PC = CalcParams.parse({ ...GERENCIA, pricing: { ...GERENCIA.pricing, vatOnCapex: 0, minimumProjectUsd: 0, pvTiers: TABLA, hybridPvTiers: TABLA, batteryTiers: [{ upToKwh: 1e9, usdPerKwh: 380 }] } });
  const est = async (o: { kwh: number; usd: number; surfaces?: { type: 'techo_metalico' | 'techo_inclinado' | 'losa' | 'terreno'; areaM2: number | null }[] }) => {
    const { commercialEstimate } = await import('./study');
    return commercialEstimate({ monthlyKwh: Array(12).fill(o.kwh), yieldPreLossPerKwp: DAYS_IN_MONTH.map((d) => (1300 * d) / 365), currentMonthlyUsd: o.usd, billSource: 'planilla', surfaces: o.surfaces ?? [], p: PC });
  };
  it('criterio comercial: kWp = kWh/mes ÷ (4,5 HSP × 30); paneles hacia arriba; precio del tramo; años de factura', async () => {
    const c = await est({ kwh: 900, usd: 200 });
    expect(c.psh).toBe(4.5);
    expect(c.requiredKwp).toBeCloseTo(900 / 135, 2);                  // 6,67 kWp
    expect(c.modules).toBe(Math.ceil(900 / 135 / 0.73));              // 10 paneles
    expect(c.kwp).toBeCloseTo(10 * 0.73, 6);                          // 7,30 kWp
    expect(c.generationMonthlyKwh).toBe(Math.round(7.3 * 135));
    expect(c.generationKwh).toBe(Math.round(7.3 * 135 * 12));
    expect(c.onGrid.investmentUsd).toBeCloseTo(7.3 * 950, 2);         // tramo hasta 10 kWp, IVA 0 %, sin recargos
    expect(c.onGrid.years).toBeCloseTo((7.3 * 950) / 2400, 2);
  });
  it('casos de validación de Gerencia (4,5 HSP, 30 días, panel de 730 W)', async () => {
    for (const [kwh, paneles, kwp] of [[1000, 11, 8.03], [10000, 102, 74.46], [100000, 1015, 740.95]] as const) {
      const c = await est({ kwh, usd: 200 });
      expect(c.modules).toBe(paneles);
      expect(c.kwp).toBe(kwp);
      expect(c.generationMonthlyKwh).toBe(Math.round(kwp * 135));
      expect(c.generationKwh).toBe(Math.round(kwp * 135 * 12));
    }
  });
  it('las HSP son editables y PVGIS/NASA no cambian el dimensionamiento comercial', async () => {
    const { commercialEstimate } = await import('./study');
    const base = { monthlyKwh: Array(12).fill(1000), currentMonthlyUsd: 200, billSource: 'planilla', surfaces: [] };
    const a = commercialEstimate({ ...base, yieldPreLossPerKwp: DAYS_IN_MONTH.map((d) => (1100 * d) / 365), p: PC });
    const b = commercialEstimate({ ...base, yieldPreLossPerKwp: DAYS_IN_MONTH.map((d) => (1600 * d) / 365), p: PC });
    expect(a.modules).toBe(b.modules);
    const p5 = CalcParams.parse({ ...PC, technical: { ...PC.technical, commercialPsh: 5 } });
    expect(commercialEstimate({ ...base, yieldPreLossPerKwp: DAYS_IN_MONTH.map(() => 100), p: p5 }).modules).toBe(Math.ceil(1000 / 150 / 0.73));
  });
  it('híbrido: mismo sistema solar + baterías al precio configurado', async () => {
    const c = await est({ kwh: 900, usd: 200 });
    expect(c.hybrid.map((h) => h.kwh)).toEqual([5, 10, 15, 20]);
    for (const h of c.hybrid) expect(h.investmentUsd).toBeCloseTo(c.kwp * 950 + h.kwh * 380, 2);
  });
  it('superficies combinadas: no reduce la potencia; informa requerida, disponible y adicional', async () => {
    const all = await est({ kwh: 900, usd: 200 });
    const lim = await est({ kwh: 900, usd: 200, surfaces: [{ type: 'terreno', areaM2: 10 }, { type: 'techo_metalico', areaM2: 20 }, { type: 'losa', areaM2: 5 }] });
    expect(lim.modules).toBe(all.modules);                            // la potencia no se recorta
    expect(lim.areaAvailableM2).toBe(35);
    expect(lim.areaAdditionalM2).toBeGreaterThan(0);
    expect(lim.areaRequiredM2).toBeGreaterThan(35);
    const ok = await est({ kwh: 900, usd: 200, surfaces: [{ type: 'techo_metalico', areaM2: 200 }] });
    expect(ok.areaAdditionalM2).toBe(0);
    const unknown = await est({ kwh: 900, usd: 200, surfaces: [{ type: 'techo_metalico', areaM2: null }] });
    expect(unknown.areaAvailableM2).toBeNull();
  });
  it('ejemplo de la orden: $8.000 con $200 al mes = 3,33 años ≈ 3 años y 4 meses', async () => {
    const { yearsMonths } = await import('../../components/calculator/results');
    expect(Math.round((8000 / 2400) * 100) / 100).toBe(3.33);
    expect(yearsMonths(8000 / 2400)).toBe('3 años y 4 meses');
    expect(yearsMonths(1.02)).toBe('1 año');
  });
});

describe('ahorro comercial y retorno simple', () => {
  const TABLA = [{ upToKwp: 10, usdPerKwp: 950 }, { upToKwp: 20, usdPerKwp: 850 }, { upToKwp: 100, usdPerKwp: 690 }, { upToKwp: 500, usdPerKwp: 625 }, { upToKwp: 1e9, usdPerKwp: 580 }];
  const PC = CalcParams.parse({ ...GERENCIA, pricing: { ...GERENCIA.pricing, vatOnCapex: 0, minimumProjectUsd: 0, pvTiers: TABLA, hybridPvTiers: TABLA } });
  const study = (kwh: number, usd: number) => runStudy(StudyInput.parse({ mode: 'rapida', segment: 'residencial', objective: 'reducir_factura', province: 'Guayas', monthlyKwh: kwh, billedMonthlyUsd: usd, billedMonths: 1 }), flat(1242), selectTariff({ segment: 'residencial', province: 'Guayas', monthlyKwh: kwh, p: PC }), PC);
  it('residencial: el ahorro se limita al consumo compensable y la factura conserva los cargos no energéticos', () => {
    const c = study(1000, 189).commercial!;
    expect(c.generationMonthlyKwh).toBeGreaterThanOrEqual(1000);           // 8,03 kWp × 135 = 1.084 kWh
    expect(c.compensableMonthlyKwh).toBe(1000);                           // nunca más que el consumo
    expect(c.savingMonthlyUsd).toBeGreaterThan(0);
    expect(c.residualMonthlyUsd).toBeGreaterThan(0);                       // comercialización y tasas se mantienen
    expect(c.savingMonthlyUsd + c.residualMonthlyUsd).toBeCloseTo(189, 2);
    expect(c.onGrid.paybackYears).toBeCloseTo(c.onGrid.investmentUsd / (c.savingMonthlyUsd * 12), 1);
    for (const h of c.hybrid) expect(h.paybackYears).toBeCloseTo(h.investmentUsd / (c.savingMonthlyUsd * 12), 1);   // baterías: respaldo, no más ahorro
    expect(c.kwp).toBe(8.03);
  });
  it('bombeo con tarifa especial: solo baja la energía (costo efectivo), no la demanda', () => {
    const t = effectiveCostTariff({ category: CAT, kwh: 42676.8, serviceUsd: 3482.07, energyUsd: 2804, distributor: 'CNEL EP', province: 'Guayas', p: PC });
    const c = runStudy(realInput({ energyChargesUsd: 2804, surfaces: [] }), flat(1242), t, PC).commercial!;
    expect(c.compensableMonthlyKwh).toBeCloseTo(42677, -1);
    expect(c.savingMonthlyUsd).toBeCloseTo(2804, 0);                        // energía compensada al costo efectivo
    expect(c.residualMonthlyUsd).toBeCloseTo(3776.05 - 2804, 0);            // demanda, comercialización y tasas
  });
});
