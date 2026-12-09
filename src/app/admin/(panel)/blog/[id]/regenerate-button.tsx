'use client';
import { useActionState } from 'react';
import { regenerateDraftAction } from '../../../actions';

/** Reescribe este mismo borrador con los datos actuales de proyectos y marcas (misma URL, sin duplicar). */
export function RegenerateButton({ postId }: { postId: string }) {
  const [state, dispatch, pending] = useActionState(regenerateDraftAction.bind(null, postId), null);
  return (
    <form action={dispatch} className="mt-3 flex flex-wrap items-center gap-3">
      <button className="btn-ghost !py-2 text-sm" disabled={pending}
        onClick={(e) => { if (!confirm('Se reemplazará el contenido de este borrador por una versión nueva con los datos actuales. ¿Continuar?')) e.preventDefault(); }}>
        {pending ? 'Regenerando… (1 a 3 minutos)' : 'Regenerar borrador con datos actualizados'}
      </button>
      {!pending && state?.ok && <p role="status" className="text-sm text-green-700">{state.ok}</p>}
      {!pending && state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
