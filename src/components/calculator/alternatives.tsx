import type { StudyResult } from '@/lib/engine/study';
import type { Alternative, AlternativeSummary } from '@/lib/engine/alternatives';
import { fmtKwp, fmtNum, fmtPct, fmtUsd } from '@/lib/format';

/** Resumen comercial de una alternativa; los estudios anteriores (sin `summary`) se resumen con la factura del motor. */
export function summaryOf(a: Alternative): AlternativeSummary {
  if (a.summary) return a.summary;
  const cur = a.billBeforeYear / 12, res = a.key === 'offGrid' ? 0 : a.billAfterYear / 12, inv = a.scenarios.base.capex.total;
  const sav = Math.max(0, cur - res);
  return { currentMonthlyUsd: cur, residualMonthlyUsd: res, savingMonthlyUsd: sav, savingYearUsd: sav * 12, investmentUsd: inv, paybackYears: sav > 0 ? inv / (sav * 12) : null };
}

/** Rótulo de la inversión: «IVA incl.» solo si el IVA configurado es mayor que 0 %. */
export function investmentLabel(r: Pick<StudyResult, 'vatRate'>) {
  const v = r.vatRate;
  if (v == null) return 'Inversión (IVA incl.)';   // estudios anteriores: siempre se calcularon con IVA
  return v > 0 ? `Inversión (IVA ${Math.round(v * 1000) / 10} % incl.)` : 'Inversión (IVA 0 %)';
}

const SOURCE: Record<string, string> = {
  planillas_12: 'promedio de tus últimas 12 planillas', planilla: 'tu planilla (referencia preliminar)', declarada: 'el valor que indicaste', estimada: 'estimado con la tarifa oficial',
};

type Shown = { kwp: number; modules: number; areaM2: number; investmentUsd: number; coverage: number; residualMonthlyUsd: number; savingMonthlyUsd: number; savingYearUsd: number; offGrid?: boolean };
const years = (y: number | null) => (y == null ? '—' : `${fmtNum(y, y < 10 ? 2 : 1)} años`);

/**
 * Resultado principal: lo que paga hoy, el sistema ideal (100 % del consumo) y, si el espacio no alcanza, el sistema
 * viable. «Equivalente a años de tu factura» = inversión ÷ (factura total promedio × 12); no es el retorno financiero.
 */
export function AlternativesComparison({ r }: { r: StudyResult }) {
  const alts = r.alternatives ?? [];
  if (!alts.length) return null;
  const on = alts.find((a) => a.key === 'onGrid');
  const rec = alts.find((a) => a.key === r.recommended && a.applicable) ?? alts.find((a) => a.applicable);
  const cur = r.billing?.currentMonthlyUsd ?? (rec ? summaryOf(rec).currentMonthlyUsd : 0);
  const yearsOf = (inv: number) => (cur > 0 ? inv / (cur * 12) : null);
  const fromAlt = (a: Alternative): Shown => { const x = summaryOf(a); return { kwp: a.kwp, modules: a.modules, areaM2: a.areaM2, investmentUsd: x.investmentUsd, coverage: a.coverage, residualMonthlyUsd: x.residualMonthlyUsd, savingMonthlyUsd: x.savingMonthlyUsd, savingYearUsd: x.savingYearUsd, offGrid: a.key === 'offGrid' }; };
  const ideal: Shown | null = r.idealSystem ?? (rec ? fromAlt(rec) : null);
  const limited = !!r.idealSystem?.limitedByArea && on?.applicable;
  const viable = limited && on ? fromAlt(on) : null;
  const headline = ideal ? yearsOf(ideal.investmentUsd) : null;
  const preliminary = r.billing?.source !== 'planillas_12';
  const areaAvail = r.surfaces?.perSurface.reduce((a, x) => a + (x.areaM2 ?? 0), 0) ?? 0;
  return (
    <section className="space-y-5" aria-labelledby="alt-h">
      {ideal && (
        <div className="card overflow-hidden">
          <div className="bg-brand-dark p-5 text-white sm:p-6">
            <p className="text-sm text-white/70">Hoy pagas <b className="text-white">{fmtUsd(cur)} al mes</b> ({SOURCE[r.billing?.source ?? 'estimada']})</p>
            <h3 className="font-display mt-3 text-xl font-extrabold sm:text-2xl">{r.idealSystem ? 'Sistema ideal: genera el 100 % de tu consumo anual' : 'Tu sistema recomendado'}</h3>
            {r.idealSystem && ideal.coverage < 0.95 && <p className="mt-1 text-sm text-white/70">Sin balance neto aprovechas directamente el {fmtPct(ideal.coverage)}; el resto se exporta a la red sin compensación.</p>}
            <Metrics m={ideal} invLabel={investmentLabel(r)} years={headline} dark />
          </div>
          {viable && (
            <div className="border-b border-line p-5 sm:p-6">
              <h3 className="font-semibold">Sistema viable con tu superficie ({fmtNum(areaAvail, 0)} m²)</h3>
              <p className="mt-1 text-sm text-muted">El sistema ideal necesita {fmtNum(ideal.areaM2, 0)} m²{r.surfaces?.additionalAreaM2 ? ` (te faltan unos ${fmtNum(r.surfaces.additionalAreaM2, 0)} m²)` : ''}. Con tu espacio cubres el {fmtPct(viable.coverage)} de tu consumo de energía.</p>
              <Metrics m={viable} invLabel={investmentLabel(r)} years={yearsOf(viable.investmentUsd)} />
            </div>
          )}
          {headline != null && (
            <p className="border-b border-line bg-amber-50 px-5 py-3 text-sm text-amber-950 sm:px-6">
              En aproximadamente <b>{fmtNum(headline, 0)} {Math.round(headline) === 1 ? 'año' : 'años'}</b>, pagarías a la distribuidora un importe equivalente al valor de tu sistema fotovoltaico{viable ? ' ideal' : ''}.{preliminary ? ' Estimación preliminar con una sola factura.' : ''} No es el retorno de la inversión: el ahorro real, el retorno simple, el VAN y la TIR están en tu informe PDF.
            </p>
          )}
          {r.netBalanceOption && r.netBalanceOption.savingMonthlyUsd > (viable ?? ideal).savingMonthlyUsd + 0.5 && (
            <p className="border-b border-line bg-sky-50 px-5 py-3 text-sm text-ink sm:px-6">
              <b>Con balance neto (Regulación ARCONEL-005/24):</b> si registras tu sistema con la distribuidora, tus excedentes se acreditan en kWh y ahorrarías {fmtUsd(r.netBalanceOption.savingMonthlyUsd)} al mes; pagarías unos {fmtUsd(r.netBalanceOption.residualMonthlyUsd)}. El trámite lo gestiona tu asesor.
            </p>
          )}
          <p className="px-5 py-3 text-xs text-muted sm:px-6">La factura después conserva los cargos que la energía solar no elimina: comercialización, demanda y tasas de terceros.</p>
        </div>
      )}
      <h3 id="alt-h" className="font-display text-2xl font-extrabold">Compara tus alternativas</h3>
      <div className="grid gap-4 lg:grid-cols-3">
        {alts.map((a) => {
          const x = summaryOf(a);
          const isRec = r.recommended === a.key;
          return (
            <article key={a.key} className={`card flex min-w-0 flex-col p-5 ${isRec ? 'ring-2 ring-brand' : ''} ${a.applicable ? '' : 'opacity-80'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-semibold [overflow-wrap:anywhere]">{a.name}</h4>
                {isRec && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-brand-dark">Recomendada</span>}
              </div>
              {a.applicable && a.battery && <p className="mt-1 text-xs text-muted">Con baterías de {fmtNum(a.battery.nominalKwh, 0)} kWh</p>}
              {!a.applicable ? <p className="mt-3 text-sm text-muted">{a.reason ?? 'No aplica para tu caso.'}</p> : (
                <dl className="mt-4 grid gap-2 text-sm">
                  <Row k="Potencia" v={`${fmtKwp(a.kwp)} · ${a.modules} paneles`} />
                  <Row k={investmentLabel(r)} v={fmtUsd(x.investmentUsd)} strong />
                  <Row k="Cobertura de tu consumo" v={fmtPct(a.coverage)} />
                  <Row k="Factura después" v={a.key === 'offGrid' ? 'Sin planilla eléctrica' : `${fmtUsd(x.residualMonthlyUsd)}/mes`} />
                  <Row k="Ahorro mensual" v={fmtUsd(x.savingMonthlyUsd)} strong />
                  <Row k="Ahorro anual" v={fmtUsd(x.savingYearUsd)} />
                  <Row k="Equivale a" v={`${years(yearsOf(x.investmentUsd))} de tu factura`} />
                </dl>
              )}
            </article>
          );
        })}
      </div>
      <p className="text-xs text-muted">Retorno simple, VAN, TIR, mantenimiento, flujo de caja, distribución de paneles por superficie y supuestos técnicos están en el informe PDF.</p>
    </section>
  );
}

function Metrics({ m, invLabel, years: y, dark }: { m: Shown; invLabel: string; years: number | null; dark?: boolean }) {
  const items: [string, string, boolean?][] = [
    ['Potencia', fmtKwp(m.kwp)], ['Paneles de 730 W', String(m.modules)], ['Superficie requerida', `${fmtNum(m.areaM2, 0)} m²`],
    [invLabel, fmtUsd(m.investmentUsd)], ['Cobertura energética', fmtPct(Math.min(1, m.coverage))],
    ['Factura después', m.offGrid ? 'Sin planilla' : `${fmtUsd(m.residualMonthlyUsd)}/mes`, true],
    ['Ahorro mensual', fmtUsd(m.savingMonthlyUsd), true], ['Ahorro anual', fmtUsd(m.savingYearUsd), true],
    ['Equivale a', `${years(y)} de tu factura`, true],
  ];
  return (
    <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
      {items.map(([k, v, accent]) => (
        <div key={k} className="min-w-0">
          <dt className={`text-xs ${dark ? 'text-white/60' : 'text-muted'}`}>{k}</dt>
          <dd className={`font-display mt-1 text-lg font-extrabold tabular-nums [overflow-wrap:anywhere] sm:text-xl ${accent ? (dark ? 'text-brand' : 'text-brand-accent') : ''}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const Row = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
  <div className="flex min-w-0 justify-between gap-3 border-b border-line/70 pb-1"><dt className="text-muted">{k}</dt><dd className={`min-w-0 text-right tabular-nums [overflow-wrap:anywhere] ${strong ? 'font-semibold' : 'font-medium'}`}>{v}</dd></div>
);
