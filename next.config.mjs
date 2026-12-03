/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];
export default {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['@react-pdf/renderer', 'pdfkit'],
  // pdfkit carga sus fuentes estándar (Helvetica…) con un require dinámico que el rastreo de archivos no detecta: en Vercel
  // faltaban y el PDF fallaba con «Cannot load the standard font». Se incluyen solo en las rutas que generan informes.
  // Las imágenes de la propuesta (public/calculadora) y el QR se leen del disco en el PDF y para saber cuáles existen.
  outputFileTracingIncludes: {
    '/api/study/[code]/pdf': ['./node_modules/pdfkit/js/standard-fonts/**/*', './public/calculadora/**/*', './public/brand/**/*'],
    '/api/study/unlock': ['./node_modules/pdfkit/js/standard-fonts/**/*', './public/calculadora/**/*', './public/brand/**/*'],
    '/api/cron': ['./node_modules/pdfkit/js/standard-fonts/**/*', './public/calculadora/**/*', './public/brand/**/*'],
    '/calculadora': ['./public/calculadora/**/*'],
    '/calculadora/estudio/[code]': ['./public/calculadora/**/*'],
  },
  // Carga de imágenes y fichas técnicas desde el panel (cada archivo se valida en servidor: 5 MB imagen, 15 MB PDF).
  experimental: { serverActions: { bodySizeLimit: '25mb' } },
  // E2E_UNOPTIMIZED_IMAGES solo lo define la suite e2e: en `next dev` el optimizador de imágenes ocupa las conexiones
  // HTTP/1.1 del navegador y retrasaba otras peticiones (la descarga del PDF). Producción usa el optimizador de Vercel.
  images: { remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co' }], unoptimized: process.env.E2E_UNOPTIMIZED_IMAGES === '1' },
  async headers() { return [{ source: '/(.*)', headers: securityHeaders }]; },
};
