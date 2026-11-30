import type { StudyResult } from '@/lib/engine/study';
import { PAYBACK_RATING_LABEL, paybackRating, type Alternative, type AlternativeSummary } from '@/lib/engine/alternatives';
import { fmtKwp, fmtNum, fmtUsd, fmtYears } from '@/lib/format';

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

/** Lo que el cliente necesita ver: hoy, con solar, ahorro, inversión y retorno; luego las tres alternativas. */
export function AlternativesComparison({ r }: { r: StudyResult }) {
  const alts = r.alternatives ?? [];
  if (!alts.length) return null;
  const rec = alts.find((a) => a.key === r.recommended && a.applicable) ?? alts.find((a) => a.applicable);
  const s = rec ? summaryOf(rec) : null;
  return (
    <section className="space-y-5" aria-labelledby="alt-h">
      {rec && s && (
        <div className="card overflow-hidden">
          <div className="bg-brand-dark p-5 text-white sm:p-6">
            <p className="text-sm text-white/70">Tu sistema recomendado: {rec.name}</p>
            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Big l="Potencia recomendada" v={fmtKwp(rec.kwp)} />
              <Big l="Paneles" v={String(rec.modules)} />
              <Big l={investmentLabel(r)} v={fmtUsd(s.investmentUsd)} />
              <Big l="Retorno simple" v={fmtYears(s.paybackYears)} accent sub={PAYBACK_RATING_LABEL[paybackRating(s.paybackYears)]} />
              <Big l="Ahorro mensual" v={fmtUsd(s.savingMonthlyUsd)} accent />
              <Big l="Ahorro anual" v={fmtUsd(s.savingYearUsd)} accent />
              <Big l="Factura estimada después" v={rec.key === 'offGrid' ? 'Sin planilla' : `${fmtUsd(s.residualMonthlyUsd)}/mes`} />
              <Big l="Hoy pagas" v={`${fmtUsd(s.currentMonthlyUsd)}/mes`} />
            </div>
          </div>
          {r.netBalanceOption && rec.key === 'onGrid' && r.netBalanceOption.savingMonthlyUsd > s.savingMonthlyUsd + 0.5 && (
            <p className="border-b border-line bg-sky-50 px-5 py-3 text-sm text-ink sm:px-6">
              <b>Con balance neto (Regulación ARCONEL-005/24):</b> si registras tu sistema con la distribuidora, tus excedentes se acreditan en kWh. Con {fmtKwp(r.netBalanceOption.kwp)} ({r.netBalanceOption.modules} paneles) ahorrarías {fmtUsd(r.netBalanceOption.savingMonthlyUsd)} al mes, pagarías unos {fmtUsd(r.netBalanceOption.residualMonthlyUsd)} y recuperarías la inversión de {fmtUsd(r.netBalanceOption.investmentUsd)} en {fmtYears(r.netBalanceOption.paybackYears)} ({PAYBACK_RATING_LABEL[paybackRating(r.netBalanceOption.paybackYears)].toLowerCase()}). El trámite lo gestiona tu asesor.
            </p>
          )}
          {r.paybackOptimization?.improves && (
            <p className="border-b border-line bg-amber-50 px-5 py-3 text-sm text-amber-950 sm:px-6">
              Con {fmtKwp(r.paybackOptimization.kwp)} ({r.paybackOptimization.modules} paneles) el retorno bajaría a {fmtYears(r.paybackOptimization.paybackYears)}: inversión {fmtUsd(r.paybackOptimization.investmentUsd)} y ahorro de {fmtUsd(r.paybackOptimization.savingMonthlyUsd)} al mes. Tu asesor puede ajustar la propuesta.
            </p>
          )}
          <p className="px-5 py-3 text-xs text-muted sm:px-6">Lo que pagas hoy: {SOURCE[r.billing?.source ?? 'estimada']}. Retorno simple = inversión ÷ ahorro anual, sin descontar mantenimiento; el ahorro no incluye los cargos que seguirás pagando.</p>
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
                  <Row k="Potencia" v={fmtKwp(a.kwp)} />
                  <Row k="Paneles" v={String(a.modules)} />
                  <Row k={investmentLabel(r)} v={fmtUsd(x.investmentUsd)} strong />
                  <Row k="Ahorro mensual" v={fmtUsd(x.savingMonthlyUsd)} strong />
                  <Row k="Ahorro anual" v={fmtUsd(x.savingYearUsd)} />
                  <Row k="Factura después" v={a.key === 'offGrid' ? 'Sin planilla eléctrica' : `${fmtUsd(x.residualMonthlyUsd)}/mes`} />
                  <Row k="Retorno simple" v={`${fmtYears(x.paybackYears)} · ${PAYBACK_RATING_LABEL[paybackRating(x.paybackYears)]}`} strong />
                </dl>
              )}
            </article>
          );
        })}
      </div>
      <p className="text-xs text-muted">Superficie utilizada, distribución de paneles, baterías, VAN, TIR, flujo de caja y supuestos técnicos están en el informe PDF.</p>
    </section>
  );
}

const Big = ({ l, v, accent, sub }: { l: string; v: string; accent?: boolean; sub?: string }) => (
  <div className="min-w-0"><p className="text-xs text-white/60">{l}</p><p className={`font-display mt-1 text-xl font-extrabold tabular-nums [overflow-wrap:anywhere] sm:text-2xl ${accent ? 'text-brand' : ''}`}>{v}</p>{sub && <p className="mt-0.5 text-xs text-white/70">{sub}</p>}</div>
);
const Row = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
  <div className="flex min-w-0 justify-between gap-3 border-b border-line/70 pb-1"><dt className="text-muted">{k}</dt><dd className={`min-w-0 text-right tabular-nums [overflow-wrap:anywhere] ${strong ? 'font-semibold' : 'font-medium'}`}>{v}</dd></div>
);
