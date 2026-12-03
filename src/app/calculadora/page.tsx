import type { Metadata } from 'next';
import { COVERAGE, DISTRIBUTORS } from '@/content/tarifas/pliego-2026';
import { TARIFF_CHOICES } from '@/lib/services/tariff-select';
import { CalculatorWizard } from '@/components/calculator/wizard';
import { billAiEnabled } from '@/lib/services/bill-extractor';
import { availableCalcImages } from '@/lib/calculator-images';

export const metadata: Metadata = {
  title: 'Calculadora solar Ecuador',
  description: 'Obtén tu propuesta solar personalizada: potencia del sistema, inversión estimada, ahorro mensual y tiempo de recuperación de tu inversión, en solo unos minutos.',
  alternates: { canonical: '/calculadora' },
};
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const seg = ['residencial', 'comercial', 'industrial'].includes(q.segmento ?? '') ? (q.segmento as 'residencial') : undefined;
  return (
    <section className="pb-24 pt-32">
      <div className="container-site">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <p className="eyebrow">Calculadora solar inteligente</p>
          <h1 className="font-display mt-3 text-4xl font-extrabold sm:text-5xl">Descubre cuánto puedes ahorrar</h1>
          <p className="mt-4 text-muted">Descubre cuánto puedes ahorrar con energía solar. Obtén una propuesta personalizada con la inversión estimada, el ahorro mensual y el tiempo de recuperación de tu inversión, en solo unos minutos.</p>
        </div>
        <CalculatorWizard distributors={DISTRIBUTORS.map(({ code, name }) => ({ code, name }))} coverage={COVERAGE} tariffChoices={TARIFF_CHOICES} initialSegment={seg} initialObjective={q.objetivo} billUpload={billAiEnabled()} images={availableCalcImages()} />
      </div>
    </section>
  );
}
