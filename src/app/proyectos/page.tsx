import type { Metadata } from 'next';
import Link from 'next/link';
import { getStore } from '@/lib/data/store';
import { ProjectsBrowser } from '@/components/projects-browser';
import { ProjectShowcase } from '@/components/project-card';
import { PageHero } from '@/components/page-hero';
import { IconArrow } from '@/components/icons';

export const metadata: Metadata = { title: 'Proyectos fotovoltaicos ejecutados en Ecuador', description: 'Portafolio de proyectos solares residenciales, comerciales e industriales de Energy Solutions Ecuador.', alternates: { canonical: '/proyectos' } };
export const revalidate = 300;

export default async function Page() {
  const projects = await getStore().listProjects();
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  return (
    <>
      <PageHero eyebrow="Portafolio" title="Proyectos ejecutados" lead="Sistemas residenciales, comerciales e industriales diseñados e instalados por nuestro equipo. Solo publicamos información, ubicaciones y cifras autorizadas por cada cliente.">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"><Link href="/contacto?tema=cotizacion" className="btn-primary justify-center">Cotizar mi proyecto <IconArrow className="h-4 w-4" /></Link><Link href="/calculadora" className="btn-ghost-dark justify-center">Calcular mi ahorro</Link></div>
      </PageHero>

      {featured.length > 0 && (
        <section className="bg-surface py-16 lg:py-20">
          <div className="container-site">
            <h2 data-reveal className="font-display text-3xl font-bold sm:text-4xl">Proyectos destacados</h2>
            <div className="mt-8"><ProjectShowcase projects={featured} /></div>
          </div>
        </section>
      )}

      <section className="py-16 lg:py-20">
        <div className="container-site">
          <h2 data-reveal className="font-display text-3xl font-bold sm:text-4xl">Todos los proyectos</h2>
          <div className="mt-8">
            {projects.length ? <ProjectsBrowser projects={projects} /> : <div className="card p-10 text-center text-muted">Estamos documentando nuestros proyectos con la autorización de cada cliente. Muy pronto podrás verlos aquí.</div>}
          </div>
        </div>
      </section>
    </>
  );
}
