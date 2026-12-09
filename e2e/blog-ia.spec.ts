import { cronHeaders, db, expect, expectNoOverflow, isMobile, staffLogin, test } from './helpers';

// Blog con IA (redactor local BLOG_AI_FAKE=1): generación manual, revisión, edición, programación, publicación,
// automatización semanal sin duplicados y revisión horaria del cron.
const toLocal = (d: Date) => new Date(d.getTime() - 5 * 3600_000).toISOString().slice(0, 16);

test.describe('blog con IA', () => {
  test('generar, revisar, editar, programar y publicar', async ({ page }, info) => {
    test.skip(isMobile(info), 'escenario de datos de una sola vez: se prueba en escritorio');
    await staffLogin(page, 'marketing');
    await page.goto('/admin/blog');
    await page.getByRole('link', { name: 'Generar artículo con IA' }).click();
    await page.getByLabel('Categoría de contenido *').selectOption('eficiencia');
    await page.getByLabel('Extensión *').selectOption('breve');
    await page.getByLabel('Enfoque o título sugerido (opcional)').fill('Eficiencia energética en plantas de frío');
    await page.getByRole('button', { name: 'Generar borrador' }).click();
    await expect(page).toHaveURL(/\/admin\/blog\/[^/]+\?generado=1/, { timeout: 60_000 });
    await expect(page.getByText('Generado con IA')).toBeVisible();
    // Tema de actualidad sin fuentes: queda la observación para Gerencia.
    await expect(page.getByText('El tema requiere fuentes externas y el artículo no cita ninguna.')).toBeVisible();
    const post = db().posts.find((p: { title: string }) => p.title === 'Eficiencia energética en plantas de frío');
    expect(post).toMatchObject({ published: false, author_name: 'Equipo editorial de Energy Solutions Ecuador', category: 'Eficiencia energética' });
    expect(post.seo_keywords.length).toBeGreaterThan(0);
    expect(post.body_md).toContain('(/calculadora)');
    expect((await page.request.get(`/blog/${post.slug}`)).status()).toBe(404);

    // Regenerar el borrador con datos actualizados: mismo artículo y misma URL, sin duplicar.
    const before = db().posts.length;
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Regenerar borrador con datos actualizados' }).click();
    await expect(page.getByText('Borrador regenerado con los datos actuales.')).toBeVisible({ timeout: 60_000 });
    expect(db().posts.length).toBe(before);
    expect(db().posts.find((p: { id: string }) => p.id === post.id)).toMatchObject({ slug: post.slug, published: false });
    await page.reload();

    // Edición y programación a futuro.
    await page.getByLabel('Título *').fill('Eficiencia energética en cámaras de frío');
    await page.getByLabel('Palabras clave').fill('eficiencia energética, cadena de frío');
    await page.getByRole('checkbox', { name: 'Publicar' }).check();
    await page.getByLabel('Fecha de publicación').fill(toLocal(new Date(Date.now() + 3 * 86400_000)));
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page).toHaveURL(/guardado=1/);
    await page.goto('/admin/blog');
    await expect(page.getByRole('link', { name: /Eficiencia energética en cámaras de frío.*Programado/ })).toBeVisible();
    expect((await page.request.get(`/blog/${post.slug}`)).status()).toBe(404);

    // Publicación inmediata: visible con firma corporativa y palabras clave.
    await page.getByRole('link', { name: /Eficiencia energética en cámaras de frío/ }).click();
    await page.getByLabel('Fecha de publicación').fill('');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page).toHaveURL(/guardado=1/);
    await page.goto(`/blog/${post.slug}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Eficiencia energética en cámaras de frío' })).toBeVisible();
    await expect(page.getByText('Equipo editorial de Energy Solutions Ecuador').first()).toBeVisible();
    await expect(page.locator('meta[name="keywords"]')).toHaveAttribute('content', 'eficiencia energética, cadena de frío');
  });

  test('automatización semanal: configuración, una sola generación por semana y revisión horaria', async ({ page, request }, info) => {
    test.skip(isMobile(info), 'escenario de datos de una sola vez: se prueba en escritorio');
    await staffLogin(page, 'marketing');
    await page.goto('/admin/blog/automatizacion');
    await expect(page.getByText('Borrador para aprobación')).toBeVisible();
    await page.getByLabel('Día').selectOption('1');
    await page.getByLabel('Hora').selectOption('8');
    for (const t of ['Avances de nuestros proyectos fotovoltaicos', 'Casos de éxito de Energy Solutions', 'Alianzas estratégicas y novedades empresariales'])
      await page.getByRole('checkbox', { name: t }).uncheck();
    await page.getByLabel('Tope mensual de IA (USD)').fill('5');
    await page.getByRole('checkbox', { name: /Tema fijado para la semana/ }).uncheck();
    await page.getByRole('button', { name: 'Guardar configuración' }).click();
    await expect(page.getByText('Configuración guardada.')).toBeVisible();
    expect(db().settings.blog_ai).toMatchObject({ weekday: 1, hour: 8, monthlyBudgetUsd: 5, autoPublish: false, next: null });

    await page.getByRole('button', { name: 'Generar ahora el artículo de esta semana' }).click();
    await expect(page.getByText(/guardado como borrador/)).toBeVisible({ timeout: 60_000 });
    await page.reload();
    await expect(page.getByRole('cell', { name: /^Semanal/ })).toHaveCount(1);
    await page.getByRole('button', { name: 'Generar ahora el artículo de esta semana' }).click();
    // Aviso informativo (no un error).
    const notice = page.getByRole('status').filter({ hasText: 'El artículo de esta semana ya está disponible' });
    await expect(notice).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/No se generó/)).toHaveCount(0);

    // La revisión horaria del cron no duplica ni registra ejecuciones vacías.
    const r = await request.get('/api/cron?tareas=blog', { headers: cronHeaders });
    expect(await r.json()).toMatchObject({ ok: true, summary: { blog: { omitido: 'no corresponde generar ahora' } } });
    expect(db().settings.blog_ai_runs.runs.filter((x: { kind: string }) => x.kind === 'semanal')).toHaveLength(1);
  });

  test('las pantallas del blog con IA no desbordan', async ({ page }) => {
    await staffLogin(page, 'marketing');
    for (const path of ['/admin/blog', '/admin/blog/generar', '/admin/blog/automatizacion']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.locator('h1').first()).toBeVisible();
      await expectNoOverflow(page);
    }
  });
});
