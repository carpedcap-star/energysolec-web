import { LeadForm } from '@/components/lead-form';
import { waLink } from '@/lib/site';
import { getContact } from '@/lib/site-settings';
import { SocialLinks } from '@/components/social-links';
import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
export const metadata = { title: 'Contacto', description: 'Cotiza tu proyecto solar o solicita una asesoría con Energy Solutions Ecuador.', alternates: { canonical: '/contacto' } };
export default async function Page({ searchParams }: { searchParams: Promise<{ tema?: string }> }) {
  const { tema } = await searchParams;
  const quote = tema === 'cotizacion';
  const c = await getContact();
  const title = quote ? 'Cotiza tu proyecto' : tema === 'asesoria' ? 'Solicita una asesoría' : 'Hablemos de tu proyecto';
  return (
    <>
      <PageHero
        eyebrow="Contacto"
        title={title}
        lead="Respondemos por correo y WhatsApp. Si tienes tu planilla eléctrica a mano, el análisis es más rápido."
        aside={
          <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-6 sm:p-7">
            <a href={waLink('Hola, quisiera una asesoría.', c.whatsapp)} className="btn w-full justify-center bg-[#25D366] text-white" target="_blank" rel="noopener">WhatsApp {c.whatsappDisplay}</a>
            <dl className="mt-6 space-y-4 text-[15px]">
              <div><dt className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Correo</dt><dd className="mt-1"><a href={`mailto:${c.email}`} className="underline decoration-white/30 underline-offset-4 hover:decoration-brand">{c.email}</a></dd></div>
              {c.phone && <div><dt className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Teléfono</dt><dd className="mt-1"><a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} className="underline decoration-white/30 underline-offset-4 hover:decoration-brand">{c.phone}</a></dd></div>}
              {(c.address || c.city) && <div><dt className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Ubicación</dt><dd className="mt-1 text-white/85">{[c.address, c.city].filter(Boolean).join(' · ')}{c.mapsUrl && <> · <a href={c.mapsUrl} target="_blank" rel="noopener" className="underline decoration-white/30 underline-offset-4">Ver en el mapa</a></>}</dd></div>}
            </dl>
            {c.hours && <p className="mt-4 text-[15px] text-white/75">Horario: {c.hours}</p>}
            <SocialLinks socials={c.socials} className="mt-5 text-white" />
          </div>
        }
      />
      <section className="py-16 lg:py-20">
        <div className="container-site grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
          <div data-reveal>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">¿Qué pasa después?</h2>
            <ol className="mt-8 space-y-6">
              {[['Revisamos tu solicitud', 'Un asesor analiza tu consumo, tu ubicación y lo que necesitas.'], ['Te contactamos', 'Por WhatsApp o correo, para aclarar dudas y pedir tu planilla si hace falta.'], ['Recibes tu propuesta', 'Con el sistema recomendado, la inversión y el ahorro estimado.']].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-sm font-extrabold text-brand-dark">{i + 1}</span>
                  <div><p className="text-lg font-semibold">{t}</p><p className="mt-1 text-[15px] leading-relaxed text-muted">{d}</p></div>
                </li>
              ))}
            </ol>
            <p className="mt-10 text-[15px] text-muted">¿Prefieres un número al instante? <Link href="/calculadora" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">Usa la calculadora solar</Link>.</p>
          </div>
          <div className="card p-6 sm:p-8"><LeadForm source={quote ? 'cotizacion' : 'contacto'} topic={quote ? 'Cotización de proyecto' : tema === 'asesoria' ? 'Asesoría' : undefined} /></div>
        </div>
      </section>
    </>
  );
}
