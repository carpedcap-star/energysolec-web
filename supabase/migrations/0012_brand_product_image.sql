-- =====================================================================
-- 0012 · Marcas: imagen referencial del producto, independiente del logo
--
-- Imagen pública (bucket public-media, carpeta brands/) con su texto alternativo. Idempotente: solo
-- ALTER … ADD COLUMN IF NOT EXISTS y GRANT, para llegar a producción con el parche 06.
-- =====================================================================
alter table public.brands add column if not exists product_image uuid references public.media(id);
alter table public.brands add column if not exists product_image_alt text;
-- Igual que el logo: columnas públicas para anon/authenticated (0004 limita brands por columna).
grant select (product_image, product_image_alt) on public.brands to anon, authenticated;
