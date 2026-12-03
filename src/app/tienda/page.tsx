import type { Metadata } from 'next';
import { getStore } from '@/lib/data/store';
import { PRODUCT_CATEGORIES } from '@/lib/data/seed';
import { Catalog } from '@/components/store/catalog';
import Link from 'next/link';
import { getTradeAccount } from '@/lib/trade-auth';
import { tierLabel } from '@/lib/services/trade';
import { PageHero } from '@/components/page-hero';
import { IconBolt, IconCart, IconShield } from '@/components/icons';

export const metadata: Metadata = { title: 'Tienda solar: paneles, inversores y baterías en Ecuador', description: 'Paneles solares, inversores on grid, híbridos y off grid, baterías de litio, BESS, estructuras y accesorios.', alternates: { canonical: '/tienda' } };
// Dinámica: con sesión de cuenta comercial muestra precios de su nivel, que nunca deben quedar en una caché compartida.
export const dynamic = 'force-dynamic';

export default async function Page() {
  const trade = await getTradeAccount();
  const products = await getStore().listProducts({ tier: trade?.tier });
  const placeholders = products.some((p) => p.is_placeholder);
  return (
    <>
      <PageHero
        eyebrow="Tienda solar"
        title="Equipos solares y de almacenamiento"
        lead="Arma tu pedido y confírmalo con un asesor por WhatsApp. Precios referenciales sujetos a confirmación de disponibilidad."
        aside={
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {([['Pedido guiado', 'Agrega productos al carrito y envía tu pedido por WhatsApp.', IconCart], ['Asesoría técnica', 'Confirmamos compatibilidad y disponibilidad antes de cerrar.', IconShield], ['Para profesionales', 'Instaladores y distribuidores con precios de su nivel.', IconBolt]] as const).map(([t, d, Icon]) => (
              <li key={t} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-dark"><Icon className="h-5 w-5" /></span>
                <span><span className="block font-semibold">{t}</span><span className="mt-0.5 block text-sm leading-snug text-white/75">{d}</span></span>
              </li>
            ))}
          </ul>
        }
      />
      <section className="pb-24 pt-10">
        <div className="container-site">
          {placeholders && <p className="rounded-xl border-l-4 border-brand bg-amber-50 px-4 py-3 text-sm text-amber-950">Entorno de desarrollo: se muestran productos de EJEMPLO para probar la tienda. En producción la base de datos impide publicarlos; Compras debe cargar el catálogo real desde el panel.</p>}
          {trade
            ? <p className="mt-5 rounded-xl border-l-4 border-brand-accent bg-sky-50 px-4 py-3 text-sm" role="status">Precios de <b>{tierLabel(trade.tier).toLowerCase()}</b> para {trade.company}. <Link href="/cuenta" className="underline">Mi cuenta</Link></p>
            : <p className="mt-5 text-[15px] text-muted">¿Eres instalador o distribuidor? <Link href="/profesionales" className="font-semibold text-ink underline">Solicita tu cuenta comercial</Link> o <Link href="/cuenta/ingresar?next=/tienda" className="font-semibold text-ink underline">ingresa</Link> para ver tus precios.</p>}
          <div className="mt-8"><Catalog products={products} categories={PRODUCT_CATEGORIES} /></div>
        </div>
      </section>
    </>
  );
}
