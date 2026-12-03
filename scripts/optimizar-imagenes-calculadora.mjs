#!/usr/bin/env node
/**
 * Optimiza las imágenes de la propuesta comercial generadas con ChatGPT y las guarda en public/calculadora/.
 * Uso: node scripts/optimizar-imagenes-calculadora.mjs <carpeta-con-las-imágenes-originales>
 * Busca en la carpeta cada archivo por su nombre (sin importar la extensión: .png, .jpg, .jpeg o .webp), lo recorta al
 * formato indicado sin deformarlo (centrado), lo reduce al tamaño final y lo guarda como JPG de calidad 82 (web y PDF).
 */
import { mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const IMAGES = {
  'consumo-electrico': [1024, 1024], 'potencia-instalada': [1024, 1024], 'superficie-requerida': [1024, 1024],
  'generacion-energetica': [1024, 1024], 'ahorro-mensual-anual': [1024, 1024], 'retorno-inversion': [1024, 1024],
  'energy-on-grid': [1536, 1024], 'energy-hybrid': [1536, 1024], 'energy-off-grid': [1536, 1024],
  'medidor-bidireccional': [1536, 1024], 'servicio-llave-en-mano': [1536, 1024],
};
const src = process.argv[2];
if (!src) { console.error('Indica la carpeta con las imágenes originales.'); process.exit(1); }
const out = path.join(process.cwd(), 'public', 'calculadora');
mkdirSync(out, { recursive: true });
const files = readdirSync(src);
let n = 0;
for (const [name, [w, h]] of Object.entries(IMAGES)) {
  const f = files.find((x) => path.parse(x).name.toLowerCase() === name);
  if (!f) { console.log(`· falta ${name}`); continue; }
  const dest = path.join(out, `${name}.jpg`);
  const info = await sharp(path.join(src, f)).rotate().resize(w, h, { fit: 'cover', position: 'centre' }).flatten({ background: '#ffffff' }).jpeg({ quality: 82, mozjpeg: true }).toFile(dest);
  console.log(`✓ ${name}.jpg ${w}×${h} · ${Math.round(info.size / 1024)} KB`);
  n++;
}
console.log(`${n} de ${Object.keys(IMAGES).length} imágenes listas en public/calculadora/.`);
