import 'server-only';
import path from 'node:path';
import React from 'react';
import { Document, Page, Text, View, Image, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { getContact } from '../site-settings';
import type { Study } from '../data/types';
import type { StudyInput } from '../engine/study';
import { SITE } from '../site';
import { investmentLabel, summaryOf } from '@/components/calculator/alternatives';
import { PAYBACK_RATING_LABEL, paybackRating } from '../engine/alternatives';
import { fmtKwh, fmtKwp, fmtNum, fmtPct, fmtUsd, fmtYears, MONTHS_ES } from '../format';

const Y = SITE.brand.yellow, G = SITE.brand.graphite, B = SITE.brand.blue;
const LOGO = path.join(process.cwd(), 'public', 'brand', 'logo.png');
const LOGO_DARK = path.join(process.cwd(), 'public', 'brand', 'logo-dark.png');

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 9.5, color: G, fontFamily: 'Helvetica', lineHeight: 1.4 },
  cover: { padding: 0, backgroundColor: G, color: '#fff', fontFamily: 'Helvetica' },
  h1: { fontSize: 26, fontFamily: 'Helvetica-Bold', lineHeight: 1.15 },
  h2: { fontSize: 14, fontFamily: 'Helvetica-Bold', marginBottom: 8, marginTop: 4 },
  h3: { fontSize: 10.5, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  muted: { color: '#6b6767' },
  row: { flexDirection: 'row' },
  kpi: { flex: 1, padding: 10, borderLeftWidth: 3, borderLeftColor: Y, backgroundColor: '#f6f5f2', marginRight: 6 },
  kpiVal: { fontSize: 15, fontFamily: 'Helvetica-Bold' },
  kpiLab: { fontSize: 8, color: '#6b6767', marginTop: 2 },
  table: { borderTopWidth: 1, borderTopColor: '#ddd' },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#eee', paddingVertical: 4 },
  th: { fontFamily: 'Helvetica-Bold' },
  footer: { position: 'absolute', bottom: 22, left: 40, right: 40, fontSize: 7.5, color: '#888', flexDirection: 'row', justifyContent: 'space-between' },
  note: { fontSize: 8, color: '#6b6767', marginTop: 6 },
  warn: { backgroundColor: '#fff8db', borderLeftWidth: 3, borderLeftColor: Y, padding: 8, marginVertical: 6, fontSize: 8.5 },
});

function Footer({ code, wa }: { code: string; wa: string }) {
  return (
    <View style={s.footer} fixed>
      <Text>{SITE.legalName} · {SITE.domain} · WhatsApp {wa}</Text>
      <Text render={({ pageNumber, totalPages }) => `Estudio ${code} · ${pageNumber}/${totalPages}`} />
    </View>
  );
}

function Kpi({ v, l }: { v: string; l: string }) {
  return <View style={s.kpi}><Text style={s.kpiVal}>{v}</Text><Text style={s.kpiLab}>{l}</Text></View>;
}

function MonthlyChart({ cons, gen, self }: { cons: number[]; gen: number[]; self: number[] }) {
  const max = Math.max(...cons, ...gen) || 1, H = 120;
  return (
    <View>
      <View style={[s.row, { height: H, alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: '#ccc' }]}>
        {cons.map((c, i) => (
          <View key={i} style={[s.row, { flex: 1, alignItems: 'flex-end', justifyContent: 'center' }]}>
            <View style={{ width: 9, height: (c / max) * H, backgroundColor: '#c9c6c3', marginRight: 1 }} />
            <View style={{ width: 9, height: (gen[i] / max) * H, backgroundColor: Y }}>
              <View style={{ position: 'absolute', bottom: 0, width: 9, height: (self[i] / max) * H, backgroundColor: B }} />
            </View>
          </View>
        ))}
      </View>
      <View style={s.row}>{MONTHS_ES.map((m) => <Text key={m} style={{ flex: 1, textAlign: 'center', fontSize: 7, color: '#888' }}>{m}</Text>)}</View>
      <View style={[s.row, { marginTop: 6, fontSize: 7.5 }]}>
        <Legend c="#c9c6c3" t="Consumo" /><Legend c={Y} t="Generación solar" /><Legend c={B} t="Energía autoconsumida" />
      </View>
    </View>
  );
}
const Legend = ({ c, t }: { c: string; t: string }) => (
  <View style={[s.row, { marginRight: 14, alignItems: 'center' }]}><View style={{ width: 8, height: 8, backgroundColor: c, marginRight: 4 }} /><Text>{t}</Text></View>
);

function CashflowChart({ cum }: { cum: number[] }) {
  const max = Math.max(...cum.map(Math.abs)) || 1, H = 60;
  return (
    <View style={[s.row, { height: H * 2, alignItems: 'center' }]}>
      {cum.map((v, i) => (
        <View key={i} style={{ flex: 1, height: H * 2, justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ position: 'absolute', top: v >= 0 ? H - (v / max) * H : H, width: 7, height: Math.max(1, (Math.abs(v) / max) * H), backgroundColor: v >= 0 ? B : '#b9b5b2' }} />
        </View>
      ))}
    </View>
  );
}

/** La Helvetica estándar del PDF (WinAnsi) no trae ≈, →, ≤, ≥ ni subíndices: se reemplazan en los textos del motor. */
const pdfSafe = (t: string) => t.replace(/≈/g, 'aprox.').replace(/→/g, 'a').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/₂/g, '2');

const SURFACE_LABEL: Record<string, string> = { techo_metalico: 'Techo metálico', techo_inclinado: 'Techo de teja o fibrocemento', losa: 'Losa de hormigón', terreno: 'Terreno (estructura hincada)' };

type Alt = NonNullable<Study['results']['alternatives']>[number];
function AlternativesTable({ r }: { r: Study['results'] }) {
  const alts = r.alternatives!;
  const rows: [string, (a: Alt) => string][] = [
    ['Potencia', (a) => `${fmtKwp(a.kwp)} (${a.modules} mód.)`],
    ['Inversor', (a) => `${fmtNum(a.inverterKw)} kW`],
    ['Baterías', (a) => (a.battery ? `${fmtNum(a.battery.nominalKwh)} kWh (${fmtNum(a.battery.usableKwh)} útiles)` : 'No')],
    ['Respaldo estimado', (a) => (a.battery?.backupHours != null ? `${fmtNum(a.battery.backupHours, 0)} h` : '—')],
    ['Área requerida', (a) => `${fmtNum(a.areaM2, 0)} m²`],
    ['Generación año 1', (a) => fmtKwh(a.annualGenerationKwh)],
    ['Cobertura del consumo', (a) => fmtPct(a.coverage)],
    [investmentLabel(r), (a) => fmtUsd(summaryOf(a).investmentUsd)],
    ['Factura mensual actual', (a) => fmtUsd(summaryOf(a).currentMonthlyUsd)],
    ['Factura mensual con el sistema', (a) => (a.key === 'offGrid' ? 'Sin conexión' : fmtUsd(summaryOf(a).residualMonthlyUsd))],
    ['Ahorro mensual / anual', (a) => `${fmtUsd(summaryOf(a).savingMonthlyUsd)} / ${fmtUsd(summaryOf(a).savingYearUsd)}`],
    ['Retorno simple (bruto)', (a) => fmtYears(summaryOf(a).paybackYears)],
    ['Clasificación del retorno', (a) => PAYBACK_RATING_LABEL[paybackRating(summaryOf(a).paybackYears)]],
    ['VAN', (a) => fmtUsd(a.scenarios.base.npv)],
    ['TIR', (a) => (a.scenarios.base.irr == null ? 'n/d' : fmtPct(a.scenarios.base.irr))],
    ['Suministro / costo energía', (a) => (a.key === 'offGrid' ? `${a.reliability != null ? fmtPct(a.reliability) : '—'} · $${(a.costOfEnergyUsdPerKwh ?? 0).toFixed(3)}/kWh` : '—')],
  ];
  return (
    <View style={s.table}>
      <View style={[s.tr, s.th]}><Text style={{ flex: 1.3 }}>Indicador</Text>{alts.map((a) => <Text key={a.key} style={{ flex: 1.2, textAlign: 'right' }}>{r.recommended === a.key ? '* ' : ''}{a.name.replace('Energy ', '')}</Text>)}</View>
      <View style={s.tr}><Text style={{ flex: 1.3, color: '#6b6767' }}>Aplica a tu caso</Text>{alts.map((a) => <Text key={a.key} style={{ flex: 1.2, textAlign: 'right' }}>{a.applicable ? 'Sí' : 'No'}</Text>)}</View>
      {rows.map(([k, f]) => (
        <View key={k} style={s.tr}><Text style={{ flex: 1.3, color: '#6b6767' }}>{k}</Text>{alts.map((a) => <Text key={a.key} style={{ flex: 1.2, textAlign: 'right' }}>{a.applicable ? f(a) : '—'}</Text>)}</View>
      ))}
      <View style={s.tr}><Text style={{ flex: 1.3, color: '#6b6767' }}>Destaca por</Text>{alts.map((a) => <Text key={a.key} style={{ flex: 1.2, textAlign: 'right', fontSize: 8 }}>{a.labels.join(', ') || '—'}</Text>)}</View>
    </View>
  );
}

export type ReportContact = { name: string; email: string; company: string | null; phone: string | null };

function StudyDoc({ study, contact, company }: { study: Study; contact: ReportContact; company: { whatsappDisplay: string; email: string } }) {
  const r = study.results, z = r.sizing, b = r.scenarios.base;
  const input = study.inputs as StudyInput;
  const date = new Date(study.created_at).toLocaleDateString('es-EC', { day: '2-digit', month: 'long', year: 'numeric' });
  const sc = [r.scenarios.conservador, r.scenarios.base, r.scenarios.optimista];
  const scName = ['Conservador', 'Base', 'Optimista'];
  const onAlt = r.alternatives?.find((a) => a.key === 'onGrid');
  const onSum = onAlt ? summaryOf(onAlt) : null;
  const cover = (
      <Page size="A4" style={s.cover}>
        <View style={{ padding: 48, flex: 1, justifyContent: 'space-between' }}>
          <Image src={LOGO_DARK} style={{ width: 190 }} />
          <View>
            <View style={{ width: 48, height: 4, backgroundColor: Y, marginBottom: 16 }} />
            <Text style={[s.h1, { color: '#fff' }]}>Estudio de prefactibilidad{'\n'}solar fotovoltaica</Text>
            <Text style={{ marginTop: 12, fontSize: 12, color: '#d9d6d3' }}>{contact.company || contact.name}</Text>
            <Text style={{ fontSize: 10, color: '#a9a5a2', marginTop: 4 }}>{input.city ? `${input.city}, ` : ''}{input.province} · {date}</Text>
          </View>
          <View style={[s.row, { justifyContent: 'space-between', fontSize: 9, color: '#a9a5a2' }]}>
            <Text>Código del estudio: {study.code}</Text>
            <Text>{SITE.domain}</Text>
          </View>
        </View>
      </Page>
  );
  // Estudios con estimación comercial: informe comercial de una página (sin VAN, TIR ni escenarios).
  if (r.commercial) {
    const c = r.commercial;
    const yrs = (y: number | null) => (y == null ? '—' : `${fmtNum(y, 2)} años`);
    return (
      <Document title={`Estudio solar ${study.code}`} author={SITE.legalName} language="es">
        {cover}
        <Page size="A4" style={s.page}>
          <View style={[s.row, { justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }]}>
            <Image src={LOGO} style={{ width: 110 }} />
            <Text style={s.muted}>Estudio {study.code} · {date}</Text>
          </View>
          <Text style={s.h2}>Tu consumo</Text>
          <View style={[s.row, { marginBottom: 6 }]}>
            <Kpi v={fmtUsd(c.currentMonthlyUsd)} l="Pagas al mes" />
            <Kpi v={`${fmtNum(c.monthlyKwh, 0)} kWh`} l="Consumo mensual" />
            <Kpi v={`${fmtNum(c.annualKwh, 0)} kWh`} l="Consumo anual" />
          </View>
          <Text style={[s.h2, { marginTop: 14 }]}>Sistema solar ideal: 100 % de tu consumo energético anual</Text>
          <View style={[s.row, { marginBottom: 6 }]}>
            <Kpi v={fmtKwp(c.kwp)} l={`${c.modules} paneles de ${c.moduleWp} W`} />
            <Kpi v={`${fmtNum(c.areaRequiredM2, 0)} m²`} l="Superficie requerida" />
            <Kpi v={`${fmtNum(c.generationKwh, 0)} kWh`} l={`Generación comercial estimada al año (${fmtNum(c.generationMonthlyKwh ?? c.generationKwh / 12, 0)} kWh/mes)`} />
          </View>
          {c.areaAvailableM2 != null && c.areaAdditionalM2 > 0 && (
            <Text style={s.warn}>Superficie disponible {fmtNum(c.areaAvailableM2, 0)} m²; superficie adicional necesaria {fmtNum(c.areaAdditionalM2, 0)} m². La distribución definitiva la define el asesor técnico.</Text>
          )}
          <Text style={[s.h2, { marginTop: 14 }]}>Alternativas</Text>
          <View style={s.table}>
            <View style={[s.tr, s.th]}><Text style={{ flex: 2 }}>Alternativa</Text><Text style={{ flex: 1.2, textAlign: 'right' }}>{investmentLabel(r)}</Text><Text style={{ flex: 1.2, textAlign: 'right' }}>Equivale a</Text></View>
            <View style={s.tr}><Text style={{ flex: 2 }}>Energy On Grid</Text><Text style={{ flex: 1.2, textAlign: 'right' }}>{fmtUsd(c.onGrid.investmentUsd)}</Text><Text style={{ flex: 1.2, textAlign: 'right' }}>{yrs(c.onGrid.years)} de factura</Text></View>
            {c.hybrid.map((h) => (
              <View key={h.kwh} style={s.tr}><Text style={{ flex: 2 }}>Energy Hybrid · baterías de {h.kwh} kWh</Text><Text style={{ flex: 1.2, textAlign: 'right' }}>{fmtUsd(h.investmentUsd)}</Text><Text style={{ flex: 1.2, textAlign: 'right' }}>{yrs(h.years)} de factura</Text></View>
            ))}
          </View>
          <Text style={s.note}>«Equivale a» = inversión ÷ (factura mensual promedio × 12): años de factura que equivalen al valor del sistema. No es un retorno financiero ni una garantía de recuperación de la inversión.</Text>
          <View style={{ marginTop: 18, padding: 12, backgroundColor: '#f6f5f2' }}>
            <Text>Estimación comercial preliminar, sujeta a validación técnica y condiciones de la distribuidora. La generación solar puede compensar el consumo energético, pero pueden permanecer cargos no energéticos en la factura. Generación comercial estimada con {fmtNum(c.psh ?? 4.5, 1)} horas solares pico × 30 días, sin ajustes por pérdidas: no es una producción garantizada. Referencia técnica complementaria de tu ubicación: {fmtNum(c.yieldKwhPerKwp, 0)} kWh por kWp al año ({pdfSafe(r.resource.source)}).</Text>
          </View>
          <View style={{ marginTop: 18, padding: 14, backgroundColor: G, color: '#fff' }}>
            <Text style={[s.h3, { color: Y }]}>Siguiente paso: habla con un asesor especializado</Text>
            <Text>Equipos, marcas, autonomía de baterías, diseño definitivo, financiamiento y cotización formal.</Text>
            <Text style={{ marginTop: 6 }}>WhatsApp {company.whatsappDisplay} · {company.email} · {SITE.domain}</Text>
          </View>
          <Footer code={study.code} wa={company.whatsappDisplay} />
        </Page>
      </Document>
    );
  }
  return (
    <Document title={`Estudio solar ${study.code}`} author={SITE.legalName} language="es">
      {cover}


      {/* Resumen */}
      <Page size="A4" style={s.page}>
        <View style={[s.row, { justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }]}>
          <Image src={LOGO} style={{ width: 110 }} />
          <Text style={s.muted}>Estudio {study.code} · {date}</Text>
        </View>
        <Text style={s.h2}>Datos del cliente</Text>
        <View style={s.table}>
          {[['Nombre', contact.name], ['Empresa', contact.company], ['Correo', contact.email], ['WhatsApp', contact.phone],
            ['Ubicación', `${input.city ? input.city + ', ' : ''}${input.province}`], ['Segmento', input.segment], ['Modalidad', input.mode === 'rapida' ? 'Calculadora rápida' : 'Calculadora profesional']]
            .filter(([, v]) => v).map(([k, v]) => <View key={k} style={s.tr}><Text style={{ width: 120, color: '#6b6767' }}>{k}</Text><Text>{v}</Text></View>)}
        </View>

        <Text style={[s.h2, { marginTop: 14 }]}>{r.idealSystem?.limitedByArea ? 'Sistema viable con la superficie disponible' : 'Sistema recomendado'}</Text>
        <View style={[s.row, { marginBottom: 6 }]}>
          <Kpi v={fmtKwp(z.kwp)} l="Potencia fotovoltaica" />
          <Kpi v={`${z.modules}`} l={`Módulos de referencia`} />
          <Kpi v={`${fmtNum(z.inverterKw)} kW`} l="Potencia de inversores" />
          <Kpi v={`${fmtNum(z.areaM2, 0)} m²`} l="Superficie requerida" />
        </View>
        <View style={s.row}>
          <Kpi v={fmtKwh(z.annualGeneration)} l="Generación año 1" />
          <Kpi v={fmtPct(z.coverage)} l="Cobertura del consumo" />
          <Kpi v={`${fmtNum(z.specificYieldYear1, 0)}`} l="kWh/kWp/año (rend. específico)" />
          <Kpi v={z.battery ? `${z.battery.kwh} kWh` : 'No'} l="Almacenamiento" />
        </View>

        <Text style={[s.h2, { marginTop: 14 }]}>Análisis de consumo frente a generación</Text>
        <Text style={[s.muted, { marginBottom: 6 }]}>Consumo anual: {fmtKwh(r.consumption.annualKwh)}{r.consumption.estimatedFromBill ? ' (estimado a partir de la factura)' : ''}. Autoconsumo de la generación: {fmtPct(z.selfConsumptionRatio)}.</Text>
        <MonthlyChart cons={r.consumption.monthlyKwh} gen={z.monthlyGeneration} self={z.monthlySelfConsumed} />

        {r.idealSystem && (
          <View wrap={false}>
            <Text style={[s.h2, { marginTop: 14 }]}>Sistema ideal: 100 % del consumo energético anual</Text>
            <View style={[s.row, { marginBottom: 6 }]}>
              <Kpi v={fmtKwp(r.idealSystem.kwp)} l={`${r.idealSystem.modules} paneles de 730 W · inversor ${fmtNum(r.idealSystem.inverterKw)} kW`} />
              <Kpi v={`${fmtNum(r.idealSystem.areaM2, 0)} m²`} l="Superficie requerida" />
              <Kpi v={fmtUsd(r.idealSystem.investmentUsd)} l={investmentLabel(r)} />
              <Kpi v={fmtPct(Math.min(1, r.idealSystem.coverage))} l="Cobertura energética" />
            </View>
            <View style={s.row}>
              <Kpi v={fmtUsd(r.idealSystem.residualMonthlyUsd)} l="Factura mensual después" />
              <Kpi v={fmtUsd(r.idealSystem.savingMonthlyUsd)} l="Ahorro mensual" />
              <Kpi v={fmtYears(r.idealSystem.paybackYears)} l="Retorno simple (bruto)" />
              <Kpi v={r.billYearsEquivalent?.ideal != null ? `${fmtNum(r.billYearsEquivalent.ideal, 2)} años` : '—'} l="Equivalente en años de factura" />
            </View>
            <Text style={s.note}>«Equivalente en años de factura» = inversión ÷ (factura mensual total promedio × 12){r.billYearsEquivalent?.preliminary ? ', con una sola factura (estimación preliminar)' : ''}. Es un indicador comercial: no es el retorno de la inversión, que se calcula con el ahorro real (retorno simple, VAN y TIR).{r.idealSystem.limitedByArea ? ' La superficie indicada no alcanza para el sistema ideal: los resultados siguientes corresponden al sistema viable con esa superficie.' : ''}</Text>
          </View>
        )}

        <Text style={[s.h2, { marginTop: 14 }]}>Resultados económicos{onSum ? (r.idealSystem?.limitedByArea ? ' (sistema viable con la superficie disponible)' : ' (sistema conectado a la red)') : ' (escenario base)'}</Text>
        {onSum ? (<>
          <View style={[s.row, { marginBottom: 6 }]}>
            <Kpi v={fmtUsd(onSum.currentMonthlyUsd)} l="Factura mensual actual" />
            <Kpi v={fmtUsd(onSum.residualMonthlyUsd)} l="Factura mensual con el sistema" />
            <Kpi v={fmtUsd(onSum.savingMonthlyUsd)} l="Ahorro mensual" />
          </View>
          <View style={s.row}>
            <Kpi v={fmtUsd(onSum.investmentUsd)} l={investmentLabel(r)} />
            <Kpi v={fmtUsd(onSum.savingYearUsd)} l="Ahorro anual" />
            <Kpi v={fmtYears(onSum.paybackYears)} l={`Retorno simple (bruto) · ${PAYBACK_RATING_LABEL[paybackRating(onSum.paybackYears)]}`} />
          </View>
          {r.netBalanceOption && (
            <Text style={s.note}>{`Balance neto (Regulación ARCONEL-005/24): sin compensación se exporta el ${fmtPct(r.netBalanceOption.exportedShareNoComp)} de la generación y vale $0. Si el cliente registra su sistema con la distribuidora (créditos en kWh), con ${fmtKwp(r.netBalanceOption.kwp)} (${r.netBalanceOption.modules} paneles) el ahorro sería ${fmtUsd(r.netBalanceOption.savingMonthlyUsd)}/mes y el retorno simple ${fmtYears(r.netBalanceOption.paybackYears)} (inversión ${fmtUsd(r.netBalanceOption.investmentUsd)}).`}</Text>
          )}
          {r.paybackOptimization && (
            <Text style={s.note}>{r.paybackOptimization.improves
              ? `Optimización evaluada: con ${fmtKwp(r.paybackOptimization.kwp)} (${r.paybackOptimization.modules} paneles) el retorno simple sería ${fmtYears(r.paybackOptimization.paybackYears)} (inversión ${fmtUsd(r.paybackOptimization.investmentUsd)}, ahorro ${fmtUsd(r.paybackOptimization.savingMonthlyUsd)}/mes).`
              : 'Optimización evaluada: ninguna otra potencia dentro del espacio y del consumo reduce el retorno simple con los precios y la tarifa actuales.'}</Text>
          )}
        </>) : (
          <View style={s.row}>
            <Kpi v={fmtUsd(b.capex.total)} l={investmentLabel(r)} />
            <Kpi v={fmtUsd(b.savingMonthYear1)} l="Ahorro mensual promedio" />
            <Kpi v={fmtUsd(b.savingYear1)} l="Ahorro año 1" />
            <Kpi v={fmtYears(b.simplePayback)} l="Retorno simple" />
          </View>
        )}
        <Footer code={study.code} wa={company.whatsappDisplay} />
      </Page>

      {/* Alternativas */}
      {r.alternatives?.length ? (
        <Page size="A4" style={s.page}>
          <Text style={s.h2}>Alternativas evaluadas</Text>
          <Text style={[s.muted, { marginBottom: 8 }]}>Dimensionamiento preliminar con el escenario base. La alternativa recomendada se marca con *. La propuesta final se confirma con la visita técnica.</Text>
          <AlternativesTable r={r} />
          {r.surfaces && (
            <View style={{ marginTop: 12 }}>
              <Text style={s.h3}>Espacio disponible</Text>
              <Text>Potencia ideal para el consumo: {fmtKwp(r.surfaces.idealKwp)} · recomendada: {fmtKwp(r.surfaces.recommendedKwp)} · área necesaria: {fmtNum(r.surfaces.requiredAreaM2, 0)} m².</Text>
              <Text>Máximo instalable en el espacio indicado: {r.surfaces.maxKwp == null ? 'sin dato de área (se confirma en la visita)' : fmtKwp(r.surfaces.maxKwp)}{r.surfaces.coverageReachable != null ? ` · cobertura alcanzable ${fmtPct(r.surfaces.coverageReachable)}` : ''}.</Text>
              {r.surfaces.perSurface.length > 0 && (
                <View style={[s.table, { marginTop: 6 }]}>
                  <View style={[s.tr, s.th]}><Text style={{ flex: 1.6 }}>Superficie (en orden de uso)</Text><Text style={{ flex: 1, textAlign: 'right' }}>Disponible</Text><Text style={{ flex: 1, textAlign: 'right' }}>Paneles</Text><Text style={{ flex: 1, textAlign: 'right' }}>Potencia</Text><Text style={{ flex: 1, textAlign: 'right' }}>Área usada</Text></View>
                  {r.surfaces.perSurface.map((p, i) => (
                    <View key={i} style={s.tr}>
                      <Text style={{ flex: 1.6 }}>{SURFACE_LABEL[p.type] ?? p.type}</Text>
                      <Text style={{ flex: 1, textAlign: 'right' }}>{p.areaM2 == null ? 'por confirmar' : `${fmtNum(p.areaM2, 0)} m²`}</Text>
                      <Text style={{ flex: 1, textAlign: 'right' }}>{p.modules ?? '—'}</Text>
                      <Text style={{ flex: 1, textAlign: 'right' }}>{fmtKwp(p.usedKwp)}</Text>
                      <Text style={{ flex: 1, textAlign: 'right' }}>{p.usedAreaM2 != null ? `${fmtNum(p.usedAreaM2, 0)} m²` : '—'}</Text>
                    </View>
                  ))}
                </View>
              )}
              {r.surfaces.additionalKwp > 0 && <Text style={s.warn}>Para cubrir el consumo ideal faltarían {fmtKwp(r.surfaces.additionalKwp)} (unos {fmtNum(r.surfaces.additionalAreaM2, 0)} m² adicionales).</Text>}
            </View>
          )}
          {r.alternatives.filter((a) => a.warnings.length || (!a.applicable && a.reason)).map((a) => (
            <View key={a.key} style={{ marginTop: 8 }} wrap={false}>
              <Text style={s.h3}>{a.name}</Text>
              {!a.applicable && a.reason && <Text>• {pdfSafe(a.reason)}</Text>}
              {a.warnings.map((w, i) => <Text key={i} style={{ fontSize: 8.5 }}>• {pdfSafe(w)}</Text>)}
            </View>
          ))}
          <Footer code={study.code} wa={company.whatsappDisplay} />
        </Page>
      ) : null}

      {/* Finanzas */}
      <Page size="A4" style={s.page}>
        <Text style={s.h2}>Escenarios financieros{r.alternatives?.length ? ' — sistema conectado a la red' : ''}</Text>
        {r.alternatives?.length ? <Text style={[s.muted, { marginBottom: 6 }]}>Análisis de sensibilidad con la factura que calcula la tarifa (no con tu factura real): sirve para comparar escenarios. El retorno simple comercial es el de la página anterior.</Text> : null}
        <View style={s.table}>
          <View style={[s.tr, s.th]}><Text style={{ flex: 2 }}>Indicador</Text>{scName.map((n) => <Text key={n} style={{ flex: 1, textAlign: 'right' }}>{n}</Text>)}</View>
          {([
            ['Inversión estimada', (x) => fmtUsd(x.capex.total)],
            ['Ahorro año 1', (x) => fmtUsd(x.savingYear1)],
            ['Reducción de la factura', (x) => fmtPct(x.billReduction)],
            ['Retorno simple bruto (factura estimada con la tarifa)', (x) => fmtYears(x.simplePayback)],
            ['Retorno neto de mantenimiento y reemplazos', (x) => fmtYears(x.netPayback ?? null)],
            ['Retorno descontado', (x) => fmtYears(x.discountedPayback)],
            ['VAN', (x) => fmtUsd(x.npv)],
            ['TIR', (x) => (x.irr == null ? 'n/d' : fmtPct(x.irr))],
            ['LCOE (USD/kWh)', (x) => `$${x.lcoe.toFixed(3)}`],
            ['Ahorro acumulado 25 años', (x) => fmtUsd(x.savings25)],
            ['Rentabilidad neta acumulada', (x) => fmtPct(x.roi)],
          ] as [string, (x: typeof b) => string][]).map(([k, f]) => (
            <View key={k} style={s.tr}><Text style={{ flex: 2 }}>{k}</Text>{sc.map((x, i) => <Text key={i} style={{ flex: 1, textAlign: 'right' }}>{f(x)}</Text>)}</View>
          ))}
        </View>
        <Text style={s.note}>Factura anual actual estimada: {fmtUsd(b.billBeforeYear)}. Factura anual con el sistema (año 1): {fmtUsd(b.billAfterYear)}. Los cargos fijos y, salvo indicación, el cargo por demanda se mantienen.</Text>

        <Text style={[s.h2, { marginTop: 14 }]}>Recuperación de la inversión — flujo de caja acumulado (base)</Text>
        <CashflowChart cum={b.cumulative} />
        <View style={[s.row, { justifyContent: 'space-between', fontSize: 7, color: '#888' }]}><Text>Año 0</Text><Text>Año {b.cumulative.length - 1}</Text></View>

        <Text style={[s.h3, { marginTop: 12 }]}>Flujo de caja proyectado (base)</Text>
        <View style={[s.row, { flexWrap: 'wrap' }]}>
          {b.cashflows.map((cf, y) => (
            <View key={y} style={{ width: '16.66%', paddingVertical: 2 }}><Text style={{ fontSize: 7.5 }}>Año {y}: {fmtUsd(cf)}</Text></View>
          ))}
        </View>

        <Text style={[s.h2, { marginTop: 14 }]}>Beneficios ambientales</Text>
        <View style={s.row}>
          <Kpi v={`${fmtNum(r.environment.co2TonsYear)} t`} l="CO2 evitado por año" />
          <Kpi v={`${fmtNum(r.environment.co2Tons25, 0)} t`} l="CO2 evitado en 25 años" />
          <Kpi v={fmtNum(r.environment.treesEquivalent, 0)} l="Árboles equivalentes / año" />
        </View>
        <Footer code={study.code} wa={company.whatsappDisplay} />
      </Page>

      {/* Supuestos */}
      <Page size="A4" style={s.page}>
        <Text style={s.h2}>Supuestos técnicos y fuentes de información</Text>
        {r.warnings.map((w, i) => <Text key={i} style={s.warn}>{pdfSafe(w)}</Text>)}
        {z.assumptions.map((a, i) => <Text key={i} style={{ marginBottom: 3 }}>• {pdfSafe(a)}</Text>)}
        <Text style={[s.h3, { marginTop: 10 }]}>Pérdidas del sistema consideradas</Text>
        {z.lossItems.map((l) => <Text key={l.label}>• {l.label}: {fmtNum(l.loss * 100)} %</Text>)}
        <Text style={[s.h3, { marginTop: 10 }]}>Fuentes</Text>
        <Text>• Recurso solar: {r.resource.source}.{r.resource.candidates?.length ? ` Valores comparados, ANTES de las pérdidas del sistema: ${r.resource.candidates.map((c) => `${c.source}${c.period ? ` (${c.period})` : ''} ${c.annual} kWh/kWp`).join('; ')}. Rendimiento neto del año 1, con pérdidas y degradación aplicadas una sola vez: ${fmtNum(z.specificYieldYear1, 0)} kWh/kWp.` : ''}</Text>
        {r.billing && <Text>• Factura actual de referencia: {fmtUsd(r.billing.currentMonthlyUsd)}/mes ({({ planillas_12: 'promedio de 12 planillas', planilla: 'una planilla, referencia preliminar', declarada: 'valor indicado por el cliente', estimada: 'estimada con la tarifa oficial' } as Record<string, string>)[r.billing.source]}). Retorno simple = inversión / [(factura actual − factura residual) × 12].</Text>}
        {r.resource.notes?.map((n, i) => <Text key={i}>• {n}</Text>)}
        <Text>• Tarifa aplicada: {r.tariff.name} ({r.tariff.code}). {r.tariff.sourceNote}</Text>
        <Text>• Parámetros técnico-económicos: versión {r.paramsVersion}{r.paramsPlaceholder ? ' (provisional)' : ''}.</Text>
        <Text>• Los excedentes exportados a la red no se valoran económicamente salvo que el cliente se acoja al balance neto de la Regulación ARCONEL-005/24 y así esté configurado; en ese caso se acreditan en kWh, nunca en dinero.</Text>

        <View style={{ marginTop: 18, padding: 12, backgroundColor: '#f6f5f2' }}>
          <Text style={s.h3}>Importante</Text>
          <Text>{r.disclaimer}</Text>
        </View>

        <View style={{ marginTop: 18, padding: 14, backgroundColor: G, color: '#fff' }}>
          <Text style={[s.h3, { color: Y }]}>Siguiente paso: visita técnica</Text>
          <Text>Agenda una inspección para validar la cubierta, el tablero eléctrico, las sombras y tu curva de consumo real.</Text>
          <Text style={{ marginTop: 6 }}>WhatsApp {company.whatsappDisplay} · {company.email} · {SITE.domain}</Text>
        </View>
        <Footer code={study.code} wa={company.whatsappDisplay} />
      </Page>
    </Document>
  );
}

export async function renderStudyPdf(study: Study, contact: ReportContact): Promise<Buffer> {
  return renderToBuffer(<StudyDoc study={study} contact={contact} company={await getContact()} />);
}
