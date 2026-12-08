'use client';
import { useActionState, useEffect, useId, useRef, useState, startTransition } from 'react';
import { generatePostAction } from '../../../actions';
import { BLOG_TOPICS, LENGTHS } from '@/lib/services/blog-ai';
import { Field, Section } from '../../form-ui';

type Option = { slug: string; name: string };

export function GenerateForm({ projects, brands, defaults }: { projects: Option[]; brands: Option[]; defaults: { projects: string[]; brands: string[]; length: string } }) {
  const [state, dispatch, pending] = useActionState(generatePostAction, null);
  const [topic, setTopic] = useState('casos');
  const errRef = useRef<HTMLParagraphElement>(null);
  const uid = useId();
  const f = (k: string) => `${uid}-${k}`;
  const error = pending ? '' : state?.error;
  useEffect(() => { if (error) errRef.current?.focus(); }, [error, state]);
  const web = BLOG_TOPICS.find((t) => t.id === topic)?.web;

  return (
    <form className="mt-6 space-y-6" noValidate onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => dispatch(fd)); }}>
      <Section title="Tema" intro="La IA escribe solo con los datos publicados en la plataforma (proyectos, marcas y servicios) y, en temas de actualidad, con fuentes que consulta en la web y cita con su fecha.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={f('topic')} label="Categoría de contenido *">
            <select id={f('topic')} name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="input">
              {BLOG_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </Field>
          <Field id={f('length')} label="Extensión *">
            <select id={f('length')} name="length" defaultValue={defaults.length} className="input">
              {Object.entries(LENGTHS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Field>
          <Field id={f('subject')} label="Enfoque o título sugerido (opcional)" className="sm:col-span-2" hint={web ? 'Este tema consulta fuentes externas en la web.' : 'Este tema usa los datos registrados; puede consultar contexto sectorial si indicas un enfoque.'}>
            <input id={f('subject')} name="subject" maxLength={200} placeholder="Ej.: Cómo la energía solar reduce los costos de una planta camaronera" className="input" />
          </Field>
        </div>
      </Section>

      <Section title="Destacar" intro="Opcional. Solo aparecen proyectos y marcas publicados.">
        <div className="grid gap-6 sm:grid-cols-2">
          <fieldset className="min-w-0">
            <legend className="label">Proyectos</legend>
            {projects.length ? projects.map((p) => (
              <label key={p.slug} className="mt-1 flex items-start gap-2 text-sm"><input type="checkbox" name="projects" value={p.slug} defaultChecked={defaults.projects.includes(p.slug)} className="mt-0.5 h-4 w-4" /><span className="min-w-0 [overflow-wrap:anywhere]">{p.name}</span></label>
            )) : <p className="text-sm text-muted">No hay proyectos publicados.</p>}
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="label">Marcas</legend>
            {brands.length ? brands.map((b) => (
              <label key={b.slug} className="mt-1 flex items-start gap-2 text-sm"><input type="checkbox" name="brands" value={b.slug} defaultChecked={defaults.brands.includes(b.slug)} className="mt-0.5 h-4 w-4" /><span className="min-w-0">{b.name}</span></label>
            )) : <p className="text-sm text-muted">No hay marcas publicadas.</p>}
          </fieldset>
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-5 border-t border-line bg-surface/95 px-5 py-4 backdrop-blur lg:-mx-10 lg:px-10">
        {error && <p ref={errRef} tabIndex={-1} role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 outline-none">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-dark w-full sm:w-auto" disabled={pending}>{pending ? 'Generando…' : 'Generar borrador'}</button>
          <p className="text-sm text-muted" aria-live="polite">{pending ? 'Investigando y redactando: puede tardar de 1 a 3 minutos. No cierres esta página.' : 'Se guarda como borrador para que lo revises, edites y publiques.'}</p>
        </div>
      </div>
    </form>
  );
}
