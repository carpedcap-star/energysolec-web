import { getStore } from '@/lib/data/store';
import { checkStudyToken } from '@/lib/token';
import { renderStudyPdf } from '@/lib/pdf/report';

export const runtime = 'nodejs';
// Generar el PDF en una función fría (cargar el motor de PDF, consultar la base y dibujar 6 páginas) puede superar el
// límite predeterminado de una función serverless: se da el mismo margen que a la lectura de planillas.
export const maxDuration = 60;

const page = (status: number, title: string, body: string) => new Response(
  `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>` +
  `<body style="font-family:Arial,sans-serif;max-width:560px;margin:48px auto;padding:0 16px;color:#282626"><h1 style="font-size:20px">${title}</h1><p>${body}</p></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } },
);

/**
 * Informe PDF de un estudio desbloqueado. Acceso solo con el token del estudio (HMAC de su código): nadie puede pedir el
 * informe de otro estudio. `?descargar=1` lo entrega como archivo (botón «Descargar»); sin él se abre en el navegador.
 */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const url = new URL(req.url);
  if (!/^ESE-\d{4}-\d{6}$/.test(code) || !checkStudyToken(code, url.searchParams.get('t')))
    return page(403, 'Enlace no válido', 'Este enlace de informe no es válido. Abre el enlace que te enviamos por correo o genera tu estudio de nuevo.');
  try {
    const store = getStore();
    const study = await store.getStudyByCode(code);
    if (!study?.unlocked || !study.lead_id) return page(404, 'Informe no disponible', 'Este estudio todavía no está disponible. Registra tus datos para verlo.');
    const lead = await store.getLead(study.lead_id);
    const t0 = Date.now();
    const pdf = await renderStudyPdf(study, { name: lead?.full_name ?? '', email: lead?.email ?? '', company: lead?.company ?? null, phone: lead?.phone ?? null });
    console.log(`[informe] ${code}: ${pdf.length} bytes en ${Date.now() - t0} ms`);
    const disposition = url.searchParams.get('descargar') === '1' ? 'attachment' : 'inline';
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="Estudio-${code}.pdf"`, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex',
      },
    });
  } catch (e) {
    console.error(`[informe] no se pudo generar el PDF de ${code}`, e);
    return page(500, 'No pudimos generar tu informe', 'Inténtalo de nuevo en un momento. Si persiste, escríbenos por WhatsApp y te lo enviamos.');
  }
}
