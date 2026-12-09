/**
 * Reduce una imagen en el navegador antes de subirla (lienzo + toBlob). Si falla, devuelve el archivo original.
 * Planillas (valores por defecto): solo si pasa de 1,5 MB, máx. 2000 px en JPEG. Imágenes del sitio: `minBytes: 0`
 * y WebP, que conserva la transparencia (si el navegador no codifica WebP, toBlob entrega PNG, también aceptado);
 * en ese modo se conserva el original cuando ya es pequeño y el resultado no lo mejora.
 */
export async function shrinkImage(file: File, { maxPx = 2000, type = 'image/jpeg', quality = 0.85, minBytes = 1.5 * 1024 * 1024 } = {}): Promise<Blob> {
  if (!file.type.startsWith('image/') || (file.size <= minBytes && file.type !== 'image/heic')) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * k); canvas.height = Math.round(bmp.height * k);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
    if (minBytes === 0 && out && k === 1 && out.size >= file.size) return file;
    return out ?? file;
  } catch { return file; }
}

/**
 * Foto del sitio lista para subir: WebP de máx. 2000 px (como en proyectos). Devuelve null si aun así supera `maxBytes`.
 * Acepta originales grandes (p. ej. 15 MB de una cámara): el límite se comprueba después de optimizar.
 */
export async function optimizeSiteImage(x: File, maxBytes: number): Promise<File | null> {
  const blob = await shrinkImage(x, { maxPx: 2000, type: 'image/webp', quality: 0.82, minBytes: 0 });
  const file = blob === x ? x : new File([blob], x.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/webp' ? '.webp' : blob.type === 'image/png' ? '.png' : '.jpg'), { type: blob.type });
  return file.size <= maxBytes ? file : null;
}
