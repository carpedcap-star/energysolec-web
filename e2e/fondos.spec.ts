import { readFileSync } from 'node:fs';
import { db, expect, expectNoOverflow, isMobile, staffLogin, test } from './helpers';

// Fotos de fondo administrables (bloque «Servicios · Portada y etapas»): cargar, reemplazar y quitar desde el panel;
// sin imagen cargada la página usa el fondo ilustrativo de public/fondos o el fondo gráfico (nunca fotos de proyectos).
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAbklEQVR4nO3ZMQrAIAxA0aZ4RY/j1ON4yLg6tkj5BP6bI+ST0cjMq7KbXuCUATQDaAbQ2tcH8cw/9tjl6O+Hy1/AAJoBNANoBtAMoBlAM4BmAM0AmgE0A2gG0AygGUAzgFY+IPzohhlAM4BWPmABO/EJW9U/0SkAAAAASUVORK5CYII=', 'base64');
const heroImg = (page: import('@playwright/test').Page) => page.locator('section').first().locator('img').first();
const block = () => db().content_blocks.find((b: { page: string; slot: string }) => b.page === 'servicios' && b.slot === 'hero');

test.describe('fotos de fondo', () => {
  test('cargar, reemplazar y quitar la foto de la portada de servicios', async ({ page }, info) => {
    test.skip(isMobile(info), 'escenario de datos de una sola vez: se prueba en escritorio');
    await staffLogin(page, 'marketing');
    const save = async () => {
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(page).toHaveURL(/guardado=1/);
    };
    await page.goto('/admin/contenido/servicios/hero', { waitUntil: 'networkidle' });
    await expect(page.getByText('Foto de fondo · 06 Operación (opcional)')).toBeVisible();
    await page.locator('input[type=file][id$="-image"]').setInputFiles({ name: 'portada.png', mimeType: 'image/png', buffer: PNG });
    await page.locator('input[type=file][id$="-stage4"]').setInputFiles({ name: 'obra.png', mimeType: 'image/png', buffer: PNG });
    await page.getByRole('checkbox', { name: /Publicar/ }).check();
    await save();
    const first = block().data.image as string;
    expect(first).toBeTruthy();
    expect(block().data.stage4).toBeTruthy();
    await page.goto('/servicios');
    const src = await heroImg(page).getAttribute('src');
    expect(src).toContain('/api/dev-media/');

    // Reemplazar
    await page.goto('/admin/contenido/servicios/hero', { waitUntil: 'networkidle' });
    await page.locator('input[type=file][id$="-image"]').setInputFiles({ name: 'portada2.png', mimeType: 'image/png', buffer: PNG });
    await save();
    expect(block().data.image).not.toBe(first);
    await page.goto('/servicios');
    expect(await heroImg(page).getAttribute('src')).not.toBe(src);

    // Quitar: la portada vuelve al fondo ilustrativo o al fondo gráfico.
    await page.goto('/admin/contenido/servicios/hero', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Quitar la imagen' }).first().click();
    await save();
    expect(block().data.image).toBeNull();
    expect(block().data.stage4).toBeTruthy();
  });

  test('las páginas con tarjetas fotográficas no desbordan y las tarjetas enlazan', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const s of ['residencial', 'comercial', 'industrial']) await expect(page.locator(`#soluciones a[href="/soluciones/${s}"]`)).toBeVisible();
    await expectNoOverflow(page);
    // Sin imágenes cargadas ni archivos en public/fondos, las tarjetas no toman fotos de proyectos: fondo gráfico.
    const fondos: string[] = JSON.parse(readFileSync('src/content/fondos-disponibles.json', 'utf8'));
    if (!fondos.length) await expect(page.locator('#soluciones img')).toHaveCount(0);
    await page.goto('/servicios', { waitUntil: 'networkidle' });
    if (!fondos.length) await expect(page.locator('main a[href^="/servicios/"] img')).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Etapas de un proyecto' }).getByRole('listitem')).toHaveCount(6);
    await expectNoOverflow(page);
  });
});
