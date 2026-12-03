'use client';
import { useSiteContact } from '../site-contact';
import { useState } from 'react';
import type { StudyResult } from '@/lib/engine/study';
import { fmtKwh, fmtKwp, fmtNum, fmtUsd, fmtYears } from '@/lib/format';
import { waLink } from '@/lib/site';
import { IconWhatsapp } from '../icons';
import { track } from '../consent';
import { AlternativesComparison, investmentLabel } from './alternatives';

const NOTE = 'Estimación comercial preliminar, sujeta a validación técnica y condiciones de la distribuidora. La generación solar puede compensar el consumo energético, pero pueden permanecer cargos no energéticos en la factura.';

/** «3 años y 4 meses» a partir de años decimales. */
export function yearsMonths(y: number) {
  let a = Math.floor(y), m = Math.round((y - a) * 12);
  if (m === 12) { a += 1; m = 0; }
  const ys = a === 1 ? '1 año' : `${a} años`, ms = m === 1 ? '1 mes' : `${m} meses`;
  return a === 0 ? ms : m === 0 ? ys : `${ys} y ${ms}`;
}

/** Resultados para el cliente: estimación comercial (100 % del consumo), On Grid frente a Hybrid y contacto con un asesor. */
export function StudyResults({ r, code, token, clientName }: { r: StudyResult; code: string; token: string; clientName?: string }) {
  // Descarga del informe: se pide con fetch para mostrar el motivo exacto si falla y se guarda como archivo.
  const pdfUrl = `/api/study/${code}/pdf?t=${token}&descargar=1`;
  const [pdf, setPdf] = useState<'idle' | 'loading' | string>('idle');
  async function downloadPdf(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (pdf === 'loading') return;
    track('report_download', { code });
    setPdf('loading');
    try {
      const res = await fetch(pdfUrl, { credentials: 'same-origin', cache: 'no-store' });
      const type = res.headers.get('content-type') ?? '';
      if (!res.ok || !type.includes('application/pdf')) {
        const text = (await res.text().catch(() => '')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
        throw new Error(`HTTP ${res.status}${text ? ` · ${text}` : ''}`);
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url; a.download = `Estudio-${code}.pdf`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setPdf('idle');
    } catch (err) {
      setPdf(`No pudimos descargar tu informe (${(err as Error).message || 'sin conexión con el servidor'}). Tu estudio está guardado: contacta a un asesor y te lo enviamos.`);
    }
  }
  const company = useSiteContact();
  const c = r.commercial;
  const [alt, setAlt] = useState<'onGrid' | 'hybrid'>('onGrid');
  const [battery, setBattery] = useState<number | 'asesor'>(10);

  if (!c) return <LegacyResults r={r} code={code} pdfUrl={pdfUrl} pdf={pdf} downloadPdf={downloadPdf} />;

  const hy = battery === 'asesor' ? null : c.hybrid.find((h) => h.kwh === battery) ?? c.hybrid[0];
  const selInv = alt === 'onGrid' ? c.onGrid.investmentUsd : hy?.investmentUsd ?? null;
  const selYears = alt === 'onGrid' ? c.onGrid.years : hy?.years ?? null;
  const invLabel = investmentLabel(r);
  const message = [
    `Hola, quisiera hablar con un asesor sobre mi estudio solar ${code}.`,
    clientName ? `Nombre: ${clientName}.` : '',
    `Consumo mensual: ${fmtNum(c.monthlyKwh, 0)} kWh. Factura mensual: ${fmtUsd(c.currentMonthlyUsd)}.`,
    `Sistema: ${fmtKwp(c.kwp)} con ${c.modules} paneles de ${c.moduleWp} W.`,
    `Alternativa: ${alt === 'onGrid' ? 'Energy On Grid' : `Energy Hybrid con baterías de ${battery === 'asesor' ? 'capacidad personalizada (a definir con el asesor)' : `${battery} kWh`}`}.`,
    selInv != null ? `Inversión estimada: ${fmtUsd(selInv)}.` : '',
  ].filter(Boolean).join(' ');
  const wa = waLink(message, company.whatsapp);
  const sourceNote = c.billSource === 'planillas_12' ? 'promedio de tus últimas 12 planillas' : c.billSource === 'planilla' ? 'según tu planilla (referencia preliminar)' : c.billSource === 'declarada' ? 'valor que indicaste' : 'estimado con la tarifa oficial';

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <p className="eyebrow">Estudio {code}</p>
        <h2 className="font-display mt-2 text-3xl font-extrabold [overflow-wrap:anywhere] sm:text-4xl">Tu sistema solar ideal: {fmtKwp(c.kwp)}</h2>
        <p className="mt-2 text-muted">Hoy pagas <b className="text-ink">{fmtUsd(c.currentMonthlyUsd)} al mes</b> ({sourceNote}) por un consumo de <b className="text-ink">{fmtNum(c.monthlyKwh, 0)} kWh al mes</b>.</p>
      </div>

      <section className="card overflow-hidden" aria-labelledby="c-ideal">
        <div className="bg-brand-dark p-5 text-white sm:p-7">
          <h3 id="c-ideal" className="text-sm text-white/70">Objetivo: generar el 100 % de tu consumo energético anual</h3>
          <dl className="mt-4 grid grid-cols-2 gap-5 sm:grid-cols-4">
            <Fig k="Sistema solar" v={fmtKwp(c.kwp)} />
            <Fig k={`Paneles de ${c.moduleWp} W`} v={String(c.modules)} />
            <Fig k="Superficie requerida" v={`${fmtNum(c.areaRequiredM2, 0)} m²`} />
            <Fig k="Generación comercial estimada" v={`${fmtKwh(c.generationKwh)}/año`} />
          </dl>
          {selYears != null && (
            <div className="mt-6 rounded-2xl bg-white/10 p-5">
              <p className="text-sm text-white/70">Equivale a</p>
              <p className="font-display mt-1 text-3xl font-extrabold text-brand sm:text-4xl">{fmtNum(selYears, 2)} años de tu factura</p>
              <p className="mt-2 text-white/85">En aproximadamente {yearsMonths(selYears)} pagarías a la distribuidora el equivalente al valor de tu sistema fotovoltaico.</p>
            </div>
          )}
        </div>
        {c.areaAvailableM2 != null && c.areaAdditionalM2 > 0 && (
          <p className="border-b border-line bg-amber-50 px-5 py-3 text-sm text-amber-950 sm:px-7">
            Superficie requerida {fmtNum(c.areaRequiredM2, 0)} m² · disponible {fmtNum(c.areaAvailableM2, 0)} m² · <b>adicional necesaria {fmtNum(c.areaAdditionalM2, 0)} m²</b>. Tu asesor revisará la mejor distribución.
          </p>
        )}

        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
          <button type="button" onClick={() => setAlt('onGrid')} aria-pressed={alt === 'onGrid'}
            className={`rounded-2xl border p-5 text-left transition ${alt === 'onGrid' ? 'border-brand-dark ring-2 ring-brand' : 'border-line hover:border-ink'}`}>
            <p className="font-semibold">Energy On Grid</p>
            <p className="mt-1 text-sm text-muted">Conectado a la red: compensa tu consumo energético.</p>
            <p className="mt-3 text-xs text-muted">{invLabel}</p>
            <p className="font-display text-2xl font-extrabold tabular-nums">{fmtUsd(c.onGrid.investmentUsd)}</p>
            {c.onGrid.years != null && <p className="mt-1 text-sm">Equivale a {fmtNum(c.onGrid.years, 2)} años de tu factura</p>}
          </button>
          <div className={`rounded-2xl border p-5 transition ${alt === 'hybrid' ? 'border-brand-dark ring-2 ring-brand' : 'border-line'}`}>
            <button type="button" onClick={() => setAlt('hybrid')} aria-pressed={alt === 'hybrid'} className="w-full text-left">
              <p className="font-semibold">Energy Hybrid</p>
              <p className="mt-1 text-sm text-muted">El mismo sistema solar con baterías.</p>
            </button>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Capacidad de baterías">
              {c.hybrid.map((h) => (
                <button key={h.kwh} type="button" role="radio" aria-checked={battery === h.kwh} onClick={() => { setBattery(h.kwh); setAlt('hybrid'); }}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${battery === h.kwh ? 'border-brand-dark bg-brand-dark text-white' : 'border-line'}`}>{h.kwh} kWh</button>
              ))}
              <button type="button" role="radio" aria-checked={battery === 'asesor'} onClick={() => { setBattery('asesor'); setAlt('hybrid'); }}
                className={`rounded-lg border px-3 py-1.5 text-sm ${battery === 'asesor' ? 'border-brand-dark bg-brand-dark text-white' : 'border-line'}`}>Personalizada</button>
            </div>
            {hy ? <>
              <p className="mt-3 text-xs text-muted">{invLabel}</p>
              <p className="font-display text-2xl font-extrabold tabular-nums">{fmtUsd(hy.investmentUsd)}</p>
              {hy.years != null && <p className="mt-1 text-sm">Equivale a {fmtNum(hy.years, 2)} años de tu factura</p>}
            </> : <p className="mt-3 text-sm text-muted">Un asesor definirá contigo la capacidad según los equipos que quieres respaldar.</p>}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-line p-5 sm:flex-row sm:items-center sm:p-7">
          <a href={wa} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white" onClick={() => track('whatsapp_click', { from: 'study', alternative: alt })}><IconWhatsapp className="h-5 w-5" /> Contactar a un asesor especializado</a>
          <a href={pdfUrl} download={`Estudio-${code}.pdf`} className="btn-ghost" aria-disabled={pdf === 'loading'} onClick={downloadPdf}>{pdf === 'loading' ? 'Preparando tu informe…' : 'Descargar informe PDF'}</a>
        </div>
        {pdf !== 'idle' && pdf !== 'loading' && <p role="alert" className="mx-5 mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-7">{pdf}</p>}
        <p className="border-t border-line px-5 py-4 text-sm text-muted sm:px-7">Para conocer equipos, marcas, autonomía, diseño definitivo, financiamiento o una cotización formal, contacta a un asesor.</p>
      </section>

      <p className="text-xs leading-relaxed text-muted">{NOTE}</p>
    </div>
  );
}

const Fig = ({ k, v }: { k: string; v: string }) => (
  <div className="min-w-0"><dt className="text-xs text-white/60">{k}</dt><dd className="font-display mt-1 text-xl font-extrabold tabular-nums [overflow-wrap:anywhere] sm:text-2xl">{v}</dd></div>
);

/** Estudios anteriores (sin estimación comercial): se muestran como se calcularon. */
function LegacyResults({ r, code, pdfUrl, pdf, downloadPdf }: { r: StudyResult; code: string; pdfUrl: string; pdf: string; downloadPdf: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  const z = r.sizing, f = r.scenarios.base;
  const company = useSiteContact();
  const wa = waLink(`Hola, quisiera hablar con un asesor sobre mi estudio solar ${code} (${fmtKwp(z.kwp)}).`, company.whatsapp);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Estudio {code}</p>
          <h2 className="font-display mt-2 text-3xl font-extrabold [overflow-wrap:anywhere] sm:text-4xl">Tu sistema recomendado: {fmtKwp(z.kwp)}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={wa} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white"><IconWhatsapp className="h-5 w-5" /> Contactar a un asesor especializado</a>
          <a href={pdfUrl} download={`Estudio-${code}.pdf`} className="btn-dark" onClick={downloadPdf}>{pdf === 'loading' ? 'Preparando tu informe…' : 'Descargar informe PDF'}</a>
        </div>
      </div>
      {pdf !== 'idle' && pdf !== 'loading' && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{pdf}</p>}
      {r.alternatives?.length ? <AlternativesComparison r={r} /> : (
        <div className="card grid gap-px overflow-hidden bg-line sm:grid-cols-2 lg:grid-cols-4">
          {([
            [fmtKwp(z.kwp), 'Potencia'], [String(z.modules), 'Paneles'], [fmtUsd(f.capex.total), investmentLabel(r)], [fmtYears(f.simplePayback), 'Retorno simple'],
          ] as [string, string][]).map(([v, l]) => <div key={l} className="bg-white p-5"><p className="font-display text-xl font-bold tabular-nums">{v}</p><p className="mt-1 text-xs text-muted">{l}</p></div>)}
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted">{NOTE}</p>
    </div>
  );
}
