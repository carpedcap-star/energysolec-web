import Link from 'next/link';
import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth';
import { getStore } from '@/lib/data/store';
import { monthSpend, slotOf, topicById, WEEKDAYS, weekKey } from '@/lib/services/blog-ai';
import { blogAiEnabled, loadBlogAi } from '@/lib/services/blog-generator';
import { AutomationForm, RunNowButton } from './automation-form';

export const metadata: Metadata = { title: 'Automatización del blog', description: 'Generación semanal de artículos con IA', alternates: { canonical: '/admin/blog/automatizacion' } };
export const maxDuration = 300;
export const dynamic = 'force-dynamic';

const fmt = (iso: string) => new Date(iso).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short' });
const STATUS = { ok: ['Generado', 'bg-green-100 text-green-900'], error: ['Error', 'bg-red-100 text-red-900'], omitido: ['Omitido', 'bg-surface text-muted'], en_curso: ['En curso', 'bg-amber-100 text-amber-900'] } as const;

export default async function Page() {
  await requireStaff('blog');
  const store = getStore();
  const now = new Date();
  const [projects, brands, { config, runs }] = await Promise.all([store.listProjects(), store.listBrands(), loadBlogAi(store)]);
  const slot = slotOf(now, config);
  const thisWeekDone = runs.some((r) => r.kind === 'semanal' && r.week === weekKey(now) && r.status === 'ok');
  const next = slot > now || !thisWeekDone ? slot : new Date(slot.getTime() + 7 * 86400_000);
  const spent = monthSpend(runs, now);
  return (
    <div className="max-w-4xl">
      <nav className="mb-2 text-sm text-muted"><Link href="/admin/blog" className="hover:underline">Blog</Link> / Automatización</nav>
      <h1 className="text-2xl font-bold">Automatización del blog</h1>
      <div className="card mt-6 grid gap-4 p-5 text-sm sm:grid-cols-3">
        <div><p className="text-muted">Próxima generación</p><p className="font-semibold">{config.enabled ? `${WEEKDAYS[config.weekday - 1]} ${fmt(next.toISOString())}` : 'Desactivada'}</p></div>
        <div><p className="text-muted">Modo</p><p className="font-semibold">{config.autoPublish ? 'Publicación automática' : 'Borrador para aprobación'}</p></div>
        <div><p className="text-muted">Gasto de IA este mes</p><p className="font-semibold">USD {spent.toFixed(2)} de {config.monthlyBudgetUsd}</p></div>
        <div className="sm:col-span-3">{blogAiEnabled() ? <RunNowButton /> : <p role="alert" className="text-amber-900">Falta ANTHROPIC_API_KEY en el servidor: la generación no está activa.</p>}</div>
      </div>

      <AutomationForm config={config}
        projects={projects.filter((p) => p.published).map((p) => ({ slug: p.slug, name: p.title }))}
        brands={brands.filter((b) => b.published).map((b) => ({ slug: b.slug, name: b.name }))} />

      <h2 className="mt-10 text-lg font-semibold">Historial</h2>
      <div className="card relative mt-3 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr><th className="p-3">Fecha</th><th className="p-3">Tipo</th><th className="p-3">Artículo</th><th className="p-3">Estado</th><th className="p-3 text-right">Costo</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {runs.slice(0, 20).map((r) => (
              <tr key={r.id} className="align-top">
                <td className="whitespace-nowrap p-3">{fmt(r.at)}</td>
                <td className="p-3">{r.kind === 'semanal' ? `Semanal (${r.week})` : `Manual${r.actor ? ` · ${r.actor}` : ''}`}</td>
                <td className="p-3">
                  {r.post_id ? <Link href={`/admin/blog/${r.post_id}`} className="text-brand-accent hover:underline">{r.title}</Link> : <span className="text-muted">{topicById(r.topic)?.label}</span>}
                  {r.error && <span className="block text-xs text-red-700">{r.error}</span>}
                  {r.notes.length > 0 && <span className="block text-xs text-amber-900">{r.notes.length} observación(es) por revisar</span>}
                </td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs ${STATUS[r.status][1]}`}>{r.status === 'ok' && r.published ? 'Publicado' : STATUS[r.status][0]}</span></td>
                <td className="whitespace-nowrap p-3 text-right">USD {r.cost_usd.toFixed(2)}</td>
              </tr>
            ))}
            {!runs.length && <tr><td colSpan={5} className="p-6 text-center text-muted">Aún no hay generaciones.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
