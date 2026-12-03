'use client';
import { useSiteContact } from '../site-contact';
import { useState } from 'react';
import Image from 'next/image';
import type { CalcImageSet } from '@/lib/calculator-images';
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

/** Resultados para el cliente: propuesta comercial (100 % del consumo), soluciones, medidor bidireccional y contacto. */
export function StudyResults({ r, code, token, clientName, images = {} }: { r: StudyResult; code: string; token: string; clientName?: string; images?: CalcImageSet }) {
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
  const [alt, setAlt] = useState<'onGrid' | 'hybrid' | 'offGrid'>('onGrid');
  const [battery, setBattery] = useState<number | 'asesor'>(10);

  if (!c) return <LegacyResults r={r} code={code} pdfUrl={pdfUrl} pdf={pdf} downloadPdf={downloadPdf} />;

  const hy = battery === 'asesor' ? null : c.hybrid.find((h) => h.kwh === battery) ?? c.hybrid[0];
  const sel = alt === 'onGrid' ? c.onGrid : alt === 'hybrid' ? hy : null;
  const invLabel = investmentLabel(r);
  const kwp = `${fmtNum(c.kwp, 2)} kWp`;
  const saving = c.savingMonthlyUsd ?? 0;
  const message = [
    `Hola, quisiera hablar con un asesor sobre mi estudio solar ${code}.`,
    clientName ? `Nombre: ${clientName}.` : '',
    `Consumo mensual: ${fmtNum(c.monthlyKwh, 0)} kWh. Factura mensual: ${fmtUsd(c.currentMonthlyUsd)}.`,
    `Sistema: ${kwp} con ${c.modules} paneles de ${c.moduleWp} W.`,
    `Alternativa: ${alt === 'onGrid' ? 'Energy On Grid' : alt === 'hybrid' ? `Energy Hybrid con baterías de ${battery === 'asesor' ? 'capacidad personalizada (a definir con el asesor)' : `${battery} kWh`}` : 'Energy Off Grid (dimensionamiento personalizado)'}.`,
    sel ? `Inversión estimada: ${fmtUsd(sel.investmentUsd)}.` : '',
    alt !== 'offGrid' && saving > 0 ? `Ahorro estimado: ${fmtUsd(saving)} al mes.` : '',
    sel?.paybackYears != null ? `Retorno simple estimado: ${fmtNum(sel.paybackYears, 1)} años.` : '',
  ].filter(Boolean).join(' ');
  const wa = waLink(message, company.whatsapp);
  const sourceNote = c.billSource === 'planillas_12' ? 'promedio de tus últimas 12 planillas' : c.billSource === 'planilla' ? 'según tu planilla (referencia preliminar)' : c.billSource === 'declarada' ? 'valor que indicaste' : 'estimado con la tarifa oficial';
  const pb = c.onGrid.paybackYears;

  return (
    <div className="space-y-8">
      <header className="min-w-0">
        <p className="eyebrow">Propuesta solar · Estudio {code}</p>
        <h2 className="font-display mt-2 text-3xl font-extrabold [overflow-wrap:anywhere] sm:text-4xl">{clientName ? `${clientName.split(' ')[0]}, tu` : 'Tu'} sistema solar ideal: {kwp}</h2>
        <p className="mt-2 max-w-3xl text-muted">Diseñado para generar el <b className="text-ink">100 % de tu consumo energético</b>. Hoy pagas <b className="text-ink">{fmtUsd(c.currentMonthlyUsd)} al mes</b> ({sourceNote}).</p>
      </header>

      <section aria-label="Indicadores de tu propuesta" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Indicator img={images.consumo} label="Tu consumo" value={`${fmtNum(c.monthlyKwh, 0)} kWh/mes`} sub={`Hoy pagas ${fmtUsd(c.currentMonthlyUsd)} al mes`} />
        <Indicator img={images.potencia} label="Potencia instalada" value={kwp} sub={`${c.modules} paneles de ${c.moduleWp} W`} />
        <Indicator img={images.superficie} label="Superficie requerida" value={`${fmtNum(c.areaRequiredM2, 0)} m²`}
          sub={c.areaAvailableM2 != null ? (c.areaAdditionalM2 > 0 ? `Disponible ${fmtNum(c.areaAvailableM2, 0)} m² · faltan ${fmtNum(c.areaAdditionalM2, 0)} m²` : `Cabe en tus ${fmtNum(c.areaAvailableM2, 0)} m²`) : 'Tu asesor confirmará el espacio'} />
        <Indicator img={images.generacion} label="Generación comercial estimada" value={`${fmtNum(c.generationMonthlyKwh ?? c.generationKwh / 12, 0)} kWh/mes`} sub={`${fmtNum(c.generationKwh, 0)} kWh al año`} />
        <Indicator img={images.ahorro} label="Ahorro estimado" value={`${fmtUsd(saving)}/mes`} sub={`${fmtUsd(c.savingYearUsd ?? saving * 12)} al año · factura estimada ${fmtUsd(c.residualMonthlyUsd ?? c.currentMonthlyUsd - saving)}/mes`} accent />
        <Indicator img={images.retorno} label="Retorno simple estimado" value={pb != null ? `${fmtNum(pb, 1)} años` : '—'} sub={pb != null ? `Recuperas tu inversión en unos ${yearsMonths(pb)} (On Grid)` : 'Tu asesor lo calculará contigo'} accent />
      </section>

      <section aria-labelledby="sol-h">
        <h3 id="sol-h" className="font-display text-2xl font-extrabold">Elige tu solución</h3>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Solution img={images['on-grid']} active={alt === 'onGrid'} onSelect={() => setAlt('onGrid')} title="Energy On Grid"
            benefit="Máximo aprovechamiento de la energía solar para reducir tus costos de electricidad.">
            <Money label={invLabel} value={fmtUsd(c.onGrid.investmentUsd)} />
            <Money label="Ahorro estimado" value={`${fmtUsd(saving)}/mes`} />
            <Money label="Retorno simple estimado" value={c.onGrid.paybackYears != null ? `${fmtNum(c.onGrid.paybackYears, 1)} años` : '—'} />
          </Solution>
          <Solution img={images.hybrid} active={alt === 'hybrid'} onSelect={() => setAlt('hybrid')} title="Energy Hybrid"
            benefit="Ahorro y respaldo eléctrico con baterías ante cortes de luz, según la capacidad contratada.">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Capacidad de baterías">
              {c.hybrid.map((h) => (
                <button key={h.kwh} type="button" role="radio" aria-checked={battery === h.kwh} onClick={() => { setBattery(h.kwh); setAlt('hybrid'); }}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${battery === h.kwh ? 'border-brand-dark bg-brand-dark text-white' : 'border-line bg-white'}`}>{h.kwh} kWh</button>
              ))}
              <button type="button" role="radio" aria-checked={battery === 'asesor'} onClick={() => { setBattery('asesor'); setAlt('hybrid'); }}
                className={`rounded-lg border px-3 py-1.5 text-sm ${battery === 'asesor' ? 'border-brand-dark bg-brand-dark text-white' : 'border-line bg-white'}`}>Personalizada</button>
            </div>
            {hy ? <>
              <Money label={invLabel} value={fmtUsd(hy.investmentUsd)} />
              <Money label="Ahorro estimado" value={`${fmtUsd(saving)}/mes`} />
              <Money label="Retorno simple estimado" value={hy.paybackYears != null ? `${fmtNum(hy.paybackYears, 1)} años` : '—'} />
            </> : <p className="text-sm text-muted">Un asesor definirá contigo la capacidad según los equipos que quieres respaldar.</p>}
            <p className="text-xs text-muted">Las baterías te dan respaldo y autonomía durante los cortes; no necesariamente más ahorro económico.</p>
          </Solution>
          <Solution img={images['off-grid']} active={alt === 'offGrid'} onSelect={() => setAlt('offGrid')} title="Energy Off Grid"
            benefit="Independencia energética con generación solar y almacenamiento, sin depender de la red.">
            <p className="text-sm text-muted">Requiere un dimensionamiento a la medida de tus cargas y de la autonomía que necesitas. Tu asesor te preparará la propuesta.</p>
          </Solution>
        </div>
      </section>

      {alt !== 'offGrid' && (
        <section aria-labelledby="bi-h" className="card overflow-hidden bg-brand-dark text-white">
          <div className="grid gap-0 lg:grid-cols-[1fr_1.1fr]">
            <Slot img={images.medidor} className="aspect-[3/2] lg:aspect-auto lg:min-h-full" dark />
            <div className="p-6 sm:p-8">
              <p className="eyebrow !text-brand">Beneficio exclusivo</p>
              <h3 id="bi-h" className="font-display mt-2 text-2xl font-extrabold sm:text-3xl">¡Nosotros nos encargamos de todo!</h3>
              <p className="mt-1 font-semibold text-brand">Tu trámite de medidor bidireccional, incluido.</p>
              <p className="mt-3 text-sm text-white/80">Al adquirir tu sistema fotovoltaico con Energy Solutions Ecuador, nos encargamos de la gestión del trámite de solicitud, documentación técnica y coordinación ante tu distribuidora eléctrica para la instalación del medidor bidireccional, sin costo adicional por nuestra gestión.</p>
              <p className="mt-2 text-sm text-white/80">Nuestro equipo especializado te acompaña durante todo el proceso, desde el diseño e instalación de tu sistema solar hasta la gestión de su conexión a la red eléctrica.</p>
              <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                {['Gestión de trámites incluida', 'Documentación técnica', 'Coordinación con la distribuidora', 'Acompañamiento especializado', 'Solución integral llave en mano'].map((b) => (
                  <li key={b} className="flex items-center gap-2"><span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-brand-dark">✓</span>{b}</li>
                ))}
              </ul>
              <p className="mt-4 font-semibold">Tú disfrutas los beneficios de la energía solar. Nosotros nos encargamos del proceso.</p>
              <p className="mt-3 text-xs text-white/55">La aprobación, la instalación del medidor y los plazos de atención están sujetos a los procedimientos de la distribuidora eléctrica correspondiente.</p>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="cta-h" className="card overflow-hidden">
        <div className="grid items-center gap-0 md:grid-cols-[1.2fr_1fr]">
          <div className="p-6 sm:p-8">
            <h3 id="cta-h" className="font-display text-2xl font-extrabold sm:text-3xl">¡Empieza a ahorrar con tu propia energía!</h3>
            <p className="mt-2 text-muted">Da el siguiente paso hacia una energía más eficiente, rentable y sostenible con Energy Solutions Ecuador.</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href={wa} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white" onClick={() => track('whatsapp_click', { from: 'study', alternative: alt })}><IconWhatsapp className="h-5 w-5" /> Contactar a un asesor especializado</a>
              <a href={pdfUrl} download={`Estudio-${code}.pdf`} className="btn-ghost" aria-disabled={pdf === 'loading'} onClick={downloadPdf}>{pdf === 'loading' ? 'Preparando tu propuesta…' : 'Descargar propuesta PDF'}</a>
            </div>
            {pdf !== 'idle' && pdf !== 'loading' && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{pdf}</p>}
            <p className="mt-4 text-sm text-muted">WhatsApp {company.whatsappDisplay} · www.energysolec.com</p>
            <p className="mt-1 text-xs text-muted">Equipos, marcas, autonomía, diseño definitivo, financiamiento y cotización formal: tu asesor te acompaña.</p>
          </div>
          <Slot img={images['llave-en-mano']} className="aspect-[3/2] md:aspect-auto md:h-full" />
        </div>
      </section>

      <p className="text-xs leading-relaxed text-muted">{NOTE} El ahorro estimado solo considera la energía que tu sistema compensa: la comercialización, la demanda y las tasas de terceros se mantienen en tu factura.</p>
    </div>
  );
}

type Img = CalcImageSet[keyof CalcImageSet];
/** Espacio gráfico: la imagen si existe; si no, un fondo neutro con el acento corporativo. */
function Slot({ img, className = '', dark }: { img?: Img; className?: string; dark?: boolean }) {
  if (img) return <div className={`relative overflow-hidden ${className}`}><Image src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" /></div>;
  return <div aria-hidden className={`relative ${dark ? 'bg-white/5' : 'bg-surface'} ${className}`}><span className="absolute bottom-4 left-4 h-1 w-10 rounded-full bg-brand" /></div>;
}
function Indicator({ img, label, value, sub, accent }: { img?: Img; label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className="card flex min-w-0 items-center gap-4 p-4">
      <Slot img={img} className="h-20 w-20 shrink-0 rounded-xl sm:h-24 sm:w-24" />
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
        <p className={`font-display mt-0.5 text-xl font-extrabold tabular-nums [overflow-wrap:anywhere] sm:text-2xl ${accent ? 'text-brand-accent' : ''}`}>{value}</p>
        <p className="mt-0.5 text-xs text-muted">{sub}</p>
      </div>
    </div>
  );
}
function Solution({ img, active, onSelect, title, benefit, children }: { img?: Img; active: boolean; onSelect: () => void; title: string; benefit: string; children: React.ReactNode }) {
  return (
    <article className={`card flex min-w-0 flex-col overflow-hidden transition ${active ? 'ring-2 ring-brand' : ''}`}>
      <button type="button" onClick={onSelect} aria-pressed={active} className="text-left">
        <Slot img={img} className="aspect-[3/2] w-full" />
        <div className="px-5 pt-4">
          <h4 className="font-semibold">{title}</h4>
          <p className="mt-1 text-sm text-muted">{benefit}</p>
        </div>
      </button>
      <div className="mt-auto grid gap-2 p-5">{children}</div>
    </article>
  );
}
const Money = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-line/70 pb-1 text-sm"><span className="text-muted">{label}</span><span className="font-display font-extrabold tabular-nums">{value}</span></div>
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
