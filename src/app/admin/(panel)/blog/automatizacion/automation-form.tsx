'use client';
import { useActionState, useId, startTransition } from 'react';
import { runWeeklyBlogNowAction, saveBlogAiConfigAction } from '../../../actions';
import { BLOG_TOPICS, LENGTHS, WEEKDAYS, type BlogAiConfig } from '@/lib/services/blog-ai';
import { Field, Section } from '../../form-ui';

type Option = { slug: string; name: string };

export function AutomationForm({ config, projects, brands }: { config: BlogAiConfig; projects: Option[]; brands: Option[] }) {
  const [state, dispatch, pending] = useActionState(saveBlogAiConfigAction, null);
  const uid = useId();
  const f = (k: string) => `${uid}-${k}`;
  const check = (name: string, value: string, label: string, checked: boolean) => (
    <label key={value} className="mt-1 flex items-start gap-2 text-sm"><input type="checkbox" name={name} value={value} defaultChecked={checked} className="mt-0.5 h-4 w-4" /><span className="min-w-0 [overflow-wrap:anywhere]">{label}</span></label>
  );
  return (
    <form className="mt-6 space-y-6" noValidate onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => dispatch(fd)); }}>
      <Section title="Programación" intro="Un artículo por semana, en hora de Ecuador. Se revisa cada hora: se genera dentro de la hora elegida.">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={config.enabled} className="mt-0.5 h-4 w-4" /><span><b>Generación semanal activa</b></span></label>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field id={f('wd')} label="Día">
            <select id={f('wd')} name="weekday" defaultValue={config.weekday} className="input">{WEEKDAYS.map((d, i) => <option key={d} value={i + 1}>{d[0].toUpperCase() + d.slice(1)}</option>)}</select>
          </Field>
          <Field id={f('h')} label="Hora">
            <select id={f('h')} name="hour" defaultValue={config.hour} className="input">{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, '0')}h00</option>)}</select>
          </Field>
          <Field id={f('len')} label="Extensión">
            <select id={f('len')} name="length" defaultValue={config.length} className="input">{Object.entries(LENGTHS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
          </Field>
        </div>
      </Section>

      <Section title="Categorías de contenido" intro="Rotan semana a semana: se elige la que lleva más tiempo sin artículo. Los temas sobre proyectos y alianzas solo se generan si hay datos publicados.">
        <fieldset><legend className="sr-only">Categorías</legend>
          <div className="grid gap-x-6 sm:grid-cols-2">{BLOG_TOPICS.map((t) => check('topics', t.id, t.label, config.topics.includes(t.id)))}</div>
        </fieldset>
      </Section>

      <Section title="Destacar" intro="Proyectos y marcas que la IA debe considerar con prioridad cuando vengan al caso.">
        <div className="grid gap-6 sm:grid-cols-2">
          <fieldset className="min-w-0"><legend className="label">Proyectos publicados</legend>
            {projects.length ? projects.map((p) => check('projects', p.slug, p.name, config.projects.includes(p.slug))) : <p className="text-sm text-muted">Ninguno.</p>}
          </fieldset>
          <fieldset className="min-w-0"><legend className="label">Marcas publicadas</legend>
            {brands.length ? brands.map((b) => check('brands', b.slug, b.name, config.brands.includes(b.slug))) : <p className="text-sm text-muted">Ninguna.</p>}
          </fieldset>
        </div>
      </Section>

      <Section title="Publicación y costos">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="autoPublish" defaultChecked={config.autoPublish} className="mt-0.5 h-4 w-4" />
          <span><b>Publicar automáticamente</b><span className="block text-muted">Solo si el artículo no tiene observaciones (cifras sin respaldo, enlaces no verificados, falta de fuentes). Si las tiene, queda como borrador.</span></span></label>
        <div className="mt-4 max-w-xs">
          <Field id={f('b')} label="Tope mensual de IA (USD)" hint="Cada artículo cuesta en torno a USD 0,30–0,80. Al llegar al tope no se genera más hasta el mes siguiente.">
            <input id={f('b')} name="monthlyBudgetUsd" type="number" min={1} max={100} step="1" defaultValue={config.monthlyBudgetUsd} className="input" />
          </Field>
        </div>
        {config.next && (
          <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" name="keep_next" defaultChecked className="mt-0.5 h-4 w-4" />
            <span>Tema fijado para la semana {config.next.week}: «{config.next.subject}»</span></label>
        )}
      </Section>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-dark w-full sm:w-auto" disabled={pending}>{pending ? 'Guardando…' : 'Guardar configuración'}</button>
        {!pending && state?.ok && <p role="status" className="text-sm text-green-700">Configuración guardada.</p>}
        {!pending && state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      </div>
    </form>
  );
}

export function RunNowButton() {
  const [state, dispatch, pending] = useActionState(runWeeklyBlogNowAction, null);
  return (
    <form action={dispatch} className="flex flex-wrap items-center gap-3">
      <button className="btn-ghost !py-2 text-sm" disabled={pending}>{pending ? 'Generando… (1 a 3 minutos)' : 'Generar ahora el artículo de esta semana'}</button>
      {!pending && state?.ok && <p role="status" className="text-sm text-green-700">{state.ok}</p>}
      {!pending && state?.info && <p role="status" className="rounded-xl border border-brand-accent/30 bg-brand-accent/5 px-3 py-2 text-sm text-ink">{state.info}</p>}
      {!pending && state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
