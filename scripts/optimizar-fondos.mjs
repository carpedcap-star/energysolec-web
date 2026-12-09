#!/usr/bin/env node
/**
 * Optimiza los fondos ilustrativos de las tarjetas (unidades de negocio, servicios, ventajas, etapas y portada de
 * /servicios) y los guarda en public/fondos/<carpeta>/<nombre>.webp en 16:9 (recorte centrado), como máximo 1920×1080.
 * Nunca amplía: una imagen pequeña queda en su tamaño. Un WebP que ya es 16:9 y no supera 1920 px se copia sin recomprimir.
 * Uso: node scripts/optimizar-fondos.mjs <carpeta-con-las-imágenes-originales>
 * Cada imagen se busca por su clave (lista en src/content/fondos.ts), sin importar la extensión (.png, .jpg, .webp):
 *   - con subcarpetas:  servicios/termografia.png
 *   - o plano, con guion: servicios-termografia.png
 * Al final actualiza src/content/fondos-disponibles.json (las tarjetas solo usan los archivos que existen).
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const keys = [...readFileSync(path.join(root, 'src/content/fondos.ts'), 'utf8').matchAll(/^\s*'([a-z]+\/[a-z0-9-]+)':/gm)].map((m) => m[1]);
const out = path.join(root, 'public', 'fondos');
const src = process.argv[2];

const walk = (dir, rel = '') => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(path.join(dir, d.name), path.join(rel, d.name)) : [path.join(rel, d.name)]);
const norm = (f) => { const p = path.parse(f); return path.join(p.dir, p.name).split(path.sep).join('/').toLowerCase(); };

if (src) {
  const files = walk(src).filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f));
  let n = 0;
  for (const key of keys) {
    const f = files.find((x) => norm(x) === key || norm(x).endsWith(`/${key}`)) ?? files.find((x) => path.parse(x).name.toLowerCase() === key.replace('/', '-'));
    if (!f) { console.log(`· falta ${key}`); continue; }
    const dest = path.join(out, `${key}.webp`);
    mkdirSync(path.dirname(dest), { recursive: true });
    const file = path.join(src, f);
    const { width = 0, height = 0, format } = await sharp(file).metadata();
    let w = width, h = height;
    if (format === 'webp' && width <= 1920 && Math.abs(width / height - 16 / 9) < 0.01) copyFileSync(file, dest);
    else {
      w = Math.min(1920, width, Math.round((height * 16) / 9)); h = Math.round((w * 9) / 16);
      await sharp(file).rotate().resize(w, h, { fit: 'cover', position: 'centre', withoutEnlargement: true }).webp({ quality: 85 }).toFile(dest);
    }
    console.log(`✓ ${key}.webp ${w}×${h}${w < 1280 ? ' · BAJA RESOLUCIÓN' : ''}`);
    n++;
  }
  console.log(`${n} de ${keys.length} imágenes procesadas.`);
} else {
  console.log('Sin carpeta de origen: solo se actualiza la lista de fondos disponibles.');
}
const disponibles = keys.filter((k) => existsSync(path.join(out, `${k}.webp`)));
writeFileSync(path.join(root, 'src/content/fondos-disponibles.json'), JSON.stringify(disponibles, null, 2) + '\n');
console.log(`${disponibles.length} de ${keys.length} fondos disponibles en public/fondos/.`);
