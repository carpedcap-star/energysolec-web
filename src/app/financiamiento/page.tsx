import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { FinanceSimulator } from '@/components/finance-sim';
import { LeadForm } from '@/components/lead-form';
import { PageHero } from '@/components/page-hero';
import { IconArrow, IconBuilding, IconCalc, IconChart, IconFactory, IconShield, IconSun } from '@/components/icons';
export const metadata = { title: 'Financiamiento y modelos de inversión solar', description: 'Compra directa, financiamiento, proyectos llave en mano y contratos PPA para sistemas solares en Ecuador.', alternates: { canonical: '/financiamiento' } };
export const dynamic = 'force-dynamic';
const MODELS = [
  ['Compra directa', 'Inversión propia con el mayor retorno a largo plazo.', IconSun],
  ['Financiamiento', 'Cuotas mensuales que pueden compensarse con el ahorro energético.', IconChart],
  ['Proyectos llave en mano', 'Un solo contrato desde la ingeniería hasta la puesta en marcha.', IconFactory],
  ['Contratos PPA', 'Compra de energía a precio pactado, sujeta a evaluación y disponibilidad.', IconBuilding],
  ['Sin inversión inicial', 'Soluciones para empresas, sujetas a evaluación técnica y financiera.', IconShield],
] as const;
const STEPS = [
  ['Estima tu sistema', 'La calculadora te da la potencia recomendada y la inversión referencial.'],
  ['Simula tu cuota', 'Prueba monto, entrada, plazo y tasa en el simulador.'],
  ['Solicita la precalificación', 'Te contactamos para revisar tu caso y las alternativas disponibles.'],
];
export default async function Page() {
  const p = await getStore().getActiveParams();
  return (
    <>
      <PageHero
        eyebrow="Financiamiento"
        title="Modelos de inversión a tu medida"
        lead="Elige cómo invertir en tu sistema solar: con recursos propios, en cuotas o con modelos para empresas sujetos a evaluación."
        aside={
          <ol className="grid gap-3">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-sm font-extrabold text-brand-dark">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0"><span className="block font-semibold">{t}</span><span className="block text-sm text-white/70">{d}</span></span>
              </li>
            ))}
          </ol>
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"><a href="#simulador" className="btn-primary justify-center">Simular mi cuota <IconArrow className="h-4 w-4" /></a><a href="#precalificacion" className="btn-ghost-dark justify-center">Solicitar precalificación</a></div>
      </PageHero>

      <section className="py-16 lg:py-20">
        <div className="container-site">
          <div data-reveal className="max-w-3xl">
            <p className="eyebrow">Modelos de inversión</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Una alternativa para cada proyecto</h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {MODELS.map(([t, d, Icon], i) => (
              <div key={t} data-reveal data-reveal-delay={String((i % 5) * 0.05)} className="flex min-w-0 flex-col rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-dark text-brand"><Icon className="h-5 w-5" /></span>
                <p className="font-display mt-5 text-lg font-bold">{t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="simulador" className="scroll-mt-24 bg-surface py-16 lg:py-20">
        <div className="container-site">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div className="max-w-2xl"><p className="eyebrow">Simulador</p><h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Simula tu cuota mensual</h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">Cambia el monto, la entrada, el plazo y la tasa para ver una cuota referencial.</p></div>
            <Link href="/calculadora" className="inline-flex items-center gap-2 font-semibold text-brand-accent hover:underline"><IconCalc className="h-5 w-5" /> ¿No sabes el monto? Calcula tu sistema</Link>
          </div>
          <div data-reveal className="mt-8"><FinanceSimulator rate={p.financial.financing.annualRate} years={p.financial.financing.years} /></div>
        </div>
      </section>

      <section id="precalificacion" className="scroll-mt-24 py-16 lg:py-24">
        <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start">
          <div data-reveal className="min-w-0">
            <p className="eyebrow">Precalificación</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Solicita tu precalificación</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">Déjanos tus datos y un asesor revisará contigo el modelo de inversión que mejor se ajusta a tu proyecto.</p>
            <p className="mt-6 rounded-2xl border border-line p-5 text-sm leading-relaxed text-muted">Las condiciones de financiamiento dependen de la evaluación de cada caso y de la entidad que lo otorgue. Ningún resultado de esta página constituye una oferta de crédito.</p>
          </div>
          <div data-reveal className="card min-w-0 p-6 sm:p-8"><LeadForm source="financiamiento" topic="Precalificación de financiamiento" submitLabel="Solicitar precalificación" /></div>
        </div>
      </section>
    </>
  );
}
