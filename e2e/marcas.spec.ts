import { db, expect, expectNoOverflow, isMobile, staffLogin, test } from './helpers';

// Imagen referencial del producto de una marca: carga, publicación con texto alternativo y eliminación (vuelve al logo).
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAbklEQVR4nO3ZMQrAIAxA0aZ4RY/j1ON4yLg6tkj5BP6bI+ST0cjMq7KbXuCUATQDaAbQ2tcH8cw/9tjl6O+Hy1/AAJoBNANoBtAMoBlAM4BmAM0AmgE0A2gG0AygGUAzgFY+IPzohhlAM4BWPmABO/EJW9U/0SkAAAAASUVORK5CYII=', 'base64');

test.describe('marcas', () => {
  test('imagen referencial del producto: cargar, publicar y eliminar', async ({ page }, info) => {
    test.skip(isMobile(info), 'escenario de datos de una sola vez: se prueba en escritorio');
    const brand = db().brands.find((b: { published: boolean }) => b.published);
    await staffLogin(page, 'marketing');
    const edit = async () => { await page.goto(`/admin/marcas/${brand.id}`); await page.waitForLoadState('networkidle'); };
    const save = async () => {
      await page.getByRole('button', { name: 'Guardar cambios' }).click();
      await expect(page).toHaveURL(/guardado=1/);
    };
    const card = page.locator(`article#${brand.slug}`);

    await edit();
    await page.locator('input[type=file][id$="-product"]').setInputFiles({ name: 'producto.png', mimeType: 'image/png', buffer: PNG });
    await page.getByLabel('Texto alternativo').fill('Inversor de prueba e2e');
    await save();
    await page.goto('/marcas');
    await expect(card.getByRole('img', { name: 'Inversor de prueba e2e' })).toBeVisible();

    await edit();
    await page.getByRole('button', { name: 'Eliminar la imagen' }).click();
    await save();
    expect(db().brands.find((b: { id: string }) => b.id === brand.id).product_image_id).toBeFalsy();
    await page.goto('/marcas');
    await expect(card.getByRole('img', { name: 'Inversor de prueba e2e' })).toHaveCount(0);
  });

  test('la página de marcas no desborda', async ({ page }) => {
    await page.goto('/marcas', { waitUntil: 'networkidle' });
    await expect(page.locator('article').first()).toBeVisible();
    await expectNoOverflow(page);
  });
});
