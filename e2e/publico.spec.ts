import { db, expect, expectNoOverflow, isMobile, staffLogin, tag, test } from './helpers';

const PAGES = ['/', '/tienda', '/calculadora', '/proyectos', '/servicios', '/marcas', '/blog', '/nosotros', '/contacto', '/financiamiento', '/profesionales', '/cotizacion-industrial', '/privacidad', '/soluciones/residencial', '/soluciones/comercial', '/soluciones/industrial'];

test.describe('sitio público', () => {
  for (const path of PAGES) {
    test(`${path} carga con título y sin desborde`, async ({ page }) => {
      const r = await page.goto(path, { waitUntil: 'networkidle' });
      expect(r?.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
      await expectNoOverflow(page);
    });
  }

  test('landings de soluciones: títulos, flujo de energía y preguntas frecuentes', async ({ page }) => {
    await page.goto('/soluciones/residencial');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu hogar sigue funcionando');
    // El flujo de energía cambia de escenario y explica el respaldo en un apagón.
    await page.getByRole('tab', { name: 'Apagón' }).click();
    await expect(page.getByRole('tab', { name: 'Apagón' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('En un apagón: tu casa sigue funcionando')).toBeVisible();
    await expect(page.getByText(/Importante: el respaldo requiere un inversor híbrido/)).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.filter((t) => t.includes('"FAQPage"'))).toHaveLength(1);
    await expect(page.getByRole('link', { name: 'Reducir mi factura' })).toHaveAttribute('href', /objetivo=reducir_factura/);
    await page.goto('/soluciones/comercial');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Reduce tus costos operativos');
    await page.goto('/soluciones/industrial');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Ingeniería energética a gran escala');
    await expect(page.locator('main').getByRole('link', { name: /Solicitar estudio de factibilidad/ }).first()).toHaveAttribute('href', '/cotizacion-industrial');
  });

  test('la calculadora entrega el estudio tras el registro', async ({ page }, info) => {
    await page.goto('/calculadora');
    await page.getByLabel('Factura mensual promedio (USD) *').fill('85');
    await page.getByLabel('Provincia *').selectOption('Guayas');
    await page.getByRole('button', { name: 'Calcular mi ahorro' }).click();
    // Sin acceso a PVGIS/NASA el motor usa el respaldo regional: el flujo debe completarse igual.
    await expect(page.getByText('Tu estudio de ahorro está listo.')).toBeVisible({ timeout: 60_000 });
    await page.getByLabel('Nombre *').fill('Cliente E2E');
    await page.getByLabel('Correo electrónico *').fill(`calc-${tag(info)}@example.com`);
    await page.getByRole('checkbox', { name: /Acepto la política de privacidad/ }).check();
    await page.getByRole('button', { name: 'Ver mi estudio y recibirlo por correo' }).click();
    await page.waitForURL(/\/calculadora\/estudio\/ESE-\d{4}-\d{6}\?t=/);
    await expect(page.getByText(/kWp/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /tu sistema solar ideal/i })).toBeVisible();
    await expectNoOverflow(page);
  });

  test('desbloqueo con UTM guardadas: WhatsApp vacío, nacional e internacional y consentimiento comercial', async ({ page }, info) => {
    test.skip(isMobile(info), 'escenario de datos de una sola vez: se prueba en escritorio');
    // Llegar por un enlace de campaña guarda las UTM con una marca de tiempo numérica (`_at`).
    await page.goto('/calculadora?utm_source=e2e&utm_campaign=lanzamiento&gclid=abc123');
    for (const [i, phone, marketing] of [[0, '', false], [1, '099 123 4567', true], [2, '+593 99 123 4567', false]] as const) {
      await page.goto('/calculadora');
      await page.getByLabel('Factura mensual promedio (USD) *').fill('85');
      await page.getByLabel('Provincia *').selectOption('Guayas');
      await page.getByRole('button', { name: 'Calcular mi ahorro' }).click();
      const email = `utm${i}-${tag(info)}-${info.retry}@example.com`;
      await page.getByLabel('Nombre *').fill(`Cliente UTM ${i}`, { timeout: 60_000 });
      await page.getByLabel('Correo electrónico *').fill(email);
      if (phone) await page.getByRole('textbox', { name: 'WhatsApp' }).fill(phone);
      await page.getByRole('checkbox', { name: /Acepto la política de privacidad/ }).check();
      if (marketing) await page.getByRole('checkbox', { name: /Autorizo recibir información comercial/ }).check();
      await page.getByRole('button', { name: 'Ver mi estudio y recibirlo por correo' }).click();
      await page.waitForURL(/\/calculadora\/estudio\/ESE-\d{4}-\d{6}\?t=/);
      await expect(page.getByRole('heading', { name: /tu sistema solar ideal/i })).toBeVisible();
      const code = page.url().match(/ESE-\d{4}-\d{6}/)![0];
      const pdf = await page.request.get(page.url().replace('/calculadora/estudio/', '/api/study/').replace('?t=', '/pdf?t='));
      expect(pdf.status()).toBe(200);
      const d = db();
      const lead = d.leads.find((l: { email: string }) => l.email === email);
      expect(lead.phone ?? '').toBe(phone);
      expect(lead.utm).toMatchObject({ utm_source: 'e2e', utm_campaign: 'lanzamiento', gclid: 'abc123' });
      expect(d.studies.find((s: { code: string }) => s.code === code)).toMatchObject({ unlocked: true, lead_id: lead.id });
      expect(d.consents.find((c: { email: string; purpose: string }) => c.email === email && c.purpose === 'comercial_marketing').granted).toBe(marketing);
    }
  });

  test('calculadora en una pantalla: superficies combinadas y resultados esenciales', async ({ page }, info) => {
    await page.goto('/calculadora?segmento=comercial');
    await page.getByRole('button', { name: 'Calcular mi ahorro' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('factura');
    await page.getByRole('radio', { name: 'Consumo mensual (kWh)' }).click();
    await page.getByLabel('Consumo mensual promedio (kWh) *').fill('4000');
    await page.getByLabel('Valor de la factura (USD, opcional)').fill('520');
    await expect(page.getByLabel('Demanda facturable (kW)')).toHaveCount(0); // sin datos técnicos
    await page.getByRole('button', { name: 'Calcular mi ahorro' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /./ })).toContainText('provincia');
    await page.getByLabel('Provincia *').selectOption('Guayas');
    await page.getByLabel('Cantón o ciudad').fill('Guayaquil');
    await expect(page.getByLabel('Empresa distribuidora')).toContainText('Según mi ubicación: CNEL EP Guayaquil');
    await page.getByLabel('Techo metálico').check();
    await page.getByLabel('Terreno (estructura hincada)').check();
    await page.getByLabel('Losa de hormigón').check();
    await page.locator('#a-techo_metalico').fill('150');
    await page.locator('#a-losa').fill('60');            // el terreno queda sin m² (desconocido)
    await page.getByRole('button', { name: 'Calcular mi ahorro' }).click();
    await page.getByLabel('Nombre *').fill('Cliente Alternativas', { timeout: 60_000 });
    await page.getByLabel('Correo electrónico *').fill(`alt-${tag(info)}@example.com`);
    await page.getByRole('checkbox', { name: /Acepto la política de privacidad/ }).check();
    await page.getByRole('button', { name: 'Ver mi estudio y recibirlo por correo' }).click();
    await page.waitForURL(/\/calculadora\/estudio\/ESE-\d{4}-\d{6}\?t=/);
    // Tres soluciones: On Grid y Hybrid con cifras; Off Grid a la medida, sin inversión publicada.
    await expect(page.getByText('Energy On Grid', { exact: true })).toBeVisible();
    await expect(page.getByText('Energy Hybrid', { exact: true })).toBeVisible();
    await expect(page.getByText('Energy Off Grid', { exact: true })).toBeVisible();
    await expect(page.getByText(/dimensionamiento a la medida de tus cargas/)).toBeVisible();
    for (const l of ['Potencia instalada', 'Superficie requerida', 'Generación comercial estimada', 'Ahorro estimado', 'Retorno simple estimado'])
      await expect(page.getByText(l, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/^\d+ paneles de \d+ W$/).first()).toBeVisible();
    await expect(page.getByText(/Hoy pagas \$520 al mes/).first()).toBeVisible();
    await expect(page.getByText(/100 % de tu consumo energético/)).toBeVisible();
    await expect(page.getByText(/años de factura/)).toHaveCount(0);
    await expect(page.getByText(/faltan/)).toHaveCount(0);   // terreno sin m²: no se calcula faltante
    await expect(page.getByRole('heading', { name: '¡Nosotros nos encargamos de todo!' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '¡Empieza a ahorrar con tu propia energía!' })).toBeVisible();
    // Baterías: cambiar la capacidad actualiza la inversión y el mensaje de WhatsApp lleva los datos del estudio.
    const hybridCard = page.locator('article').filter({ has: page.getByText('Energy Hybrid', { exact: true }) });
    await page.getByRole('radio', { name: '5 kWh', exact: true }).click();
    const inv5 = await hybridCard.locator('.font-display').first().textContent();
    await page.getByRole('radio', { name: '20 kWh', exact: true }).click();
    await expect(hybridCard.locator('.font-display').first()).not.toHaveText(inv5!);
    const wa = decodeURIComponent((await page.getByRole('link', { name: 'Contactar a un asesor especializado' }).getAttribute('href'))!);
    expect(wa).toMatch(/ESE-\d{4}-\d{6}/);
    expect(wa).toContain('Cliente Alternativas');
    expect(wa).toContain('Energy Hybrid con baterías de 20 kWh');
    expect(wa).toMatch(/Consumo mensual: 4[.,]?000 kWh/);
    expect(wa).toMatch(/Factura mensual: \$520/);
    expect(wa).toMatch(/Inversión estimada: \$/);
    await expect(page.getByText(/^VAN$|^TIR$/)).toHaveCount(0);
    // El medidor bidireccional solo aplica a soluciones conectadas a la red.
    await page.getByRole('button', { name: /Energy Off Grid/ }).click();
    await expect(page.getByRole('heading', { name: '¡Nosotros nos encargamos de todo!' })).toHaveCount(0);
    await page.getByRole('button', { name: /Energy On Grid/ }).click();
    await expect(page.getByRole('heading', { name: '¡Nosotros nos encargamos de todo!' })).toBeVisible();
    // Descarga real del informe desde el botón (escritorio y celular): archivo PDF con su nombre.
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Descargar propuesta PDF' }).click()]);
    expect(download.suggestedFilename()).toMatch(/^Estudio-ESE-\d{4}-\d{6}\.pdf$/);
    const file = await download.path();
    expect((await import('node:fs')).readFileSync(file).subarray(0, 5).toString()).toBe('%PDF-');
    // El enlace de otro estudio con este token no sirve.
    const other = page.url().replace(/ESE-(\d{4})-(\d{6})/, (_m, y, n) => `ESE-${y}-${String(Number(n) + 1000).padStart(6, '0')}`).replace('/calculadora/estudio/', '/api/study/').replace('?t=', '/pdf?t=');
    expect((await page.request.get(other)).status()).toBe(403);
    await expectNoOverflow(page);
    // Informe PDF con la página de alternativas y ficha del lead en el CRM.
    const pdf = await page.request.get(page.url().replace('/calculadora/estudio/', '/api/study/').replace('?t=', '/pdf?t='));
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()['content-type']).toBe('application/pdf');
    if (isMobile(info)) return;
    await staffLogin(page, 'superadmin');
    await page.goto(`/admin/leads/${db().leads.find((l: { email: string }) => l.email === `alt-${tag(info)}@example.com`).id}`);
    await expect(page.getByRole('heading', { name: 'Estudios de la calculadora' })).toBeVisible();
    await expect(page.getByRole('rowheader', { name: /Energy Off Grid/ })).toBeVisible();
    await expectNoOverflow(page);
  });

  test('pedido anónimo: precio recalculado en servidor y WhatsApp', async ({ page }, info) => {
    await page.goto('/tienda/ejemplo-panel-580w');
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await page.goto('/carrito');
    await page.getByLabel('Nombre *').fill('Comprador E2E');
    await page.getByLabel('Correo *').fill(`compra-${tag(info)}@example.com`);
    await page.getByLabel('Teléfono / WhatsApp *').fill('+593 99 111 2222');
    await page.getByLabel('Ciudad *').fill('Guayaquil');
    await page.getByLabel('Dirección de entrega *').fill('Av. 9 de Octubre 100');
    await page.getByRole('checkbox', { name: /Acepto la política de privacidad/ }).check();
    await expectNoOverflow(page);
    const [resp] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/orders')), page.getByRole('button', { name: /Registrar pedido/ }).click()]);
    const order = await resp.json();
    expect(resp.ok()).toBe(true);
    expect(order.total).toBe(230); // 200 + IVA 15 %
    await expect(page.getByText(order.number)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Enviar pedido por WhatsApp' })).toHaveAttribute('href', /wa\.me/);
  });
});
