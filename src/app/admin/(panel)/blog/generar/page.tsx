import Link from 'next/link';
import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth';
import { getStore } from '@/lib/data/store';
import { budgetLeft, ESTIMATED_RUN_USD } from '@/lib/services/blog-ai';
import { blogAiEnabled, loadBlogAi } from '@/lib/services/blog-generator';
import { GenerateForm } from './generate-form';

export const metadata: Metadata = { title: 'Generar artículo con IA', description: 'Borrador del blog generado con IA', alternates: { canonical: '/admin/blog/generar' } };
export const maxDuration = 300; // la acción de generar corre en esta ruta: investigación + redacción

export default async function Page() {
  await requireStaff('blog');
  const store = getStore();
  const [projects, brands, { config, runs }] = await Promise.all([store.listProjects(), store.listBrands(), loadBlogAi(store)]);
  const left = budgetLeft(runs, config, new Date());
  return (
    <div className="max-w-4xl">
      <nav className="mb-2 text-sm text-muted"><Link href="/admin/blog" className="hover:underline">Blog</Link> / Generar con IA</nav>
      <h1 className="text-2xl font-bold">Generar artículo con IA</h1>
      <p className="mt-1 text-sm text-muted">Disponible este mes: USD {left.toFixed(2)} de {config.monthlyBudgetUsd} · <Link href="/admin/blog/automatizacion" className="text-brand-accent hover:underline">Automatización semanal</Link></p>
      {!blogAiEnabled() ? (
        <p role="alert" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">La generación con IA no está activa: falta la variable ANTHROPIC_API_KEY en el servidor.</p>
      ) : left < ESTIMATED_RUN_USD ? (
        <p role="alert" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Se alcanzó el tope mensual de IA. Súbelo en <Link href="/admin/blog/automatizacion" className="underline">Automatización</Link> o espera al próximo mes.</p>
      ) : (
        <GenerateForm projects={projects.filter((p) => p.published).map((p) => ({ slug: p.slug, name: p.title }))}
          brands={brands.filter((b) => b.published).map((b) => ({ slug: b.slug, name: b.name }))}
          defaults={{ projects: config.projects, brands: config.brands, length: config.length }} />
      )}
    </div>
  );
}
