/**
 * Imágenes ilustrativas de la propuesta comercial (web y PDF). Se generan con ChatGPT con los prompts de abajo y se
 * guardan optimizadas en `public/calculadora/` con `node scripts/optimizar-imagenes-calculadora.mjs <carpeta>`.
 * Mientras falte un archivo, la web y el PDF muestran un espacio gráfico neutro en su lugar.
 * JPG (no WebP): el generador de PDF solo admite JPG y PNG.
 */
export type CalcImageId =
  | 'consumo' | 'potencia' | 'superficie' | 'generacion' | 'ahorro' | 'retorno'
  | 'on-grid' | 'hybrid' | 'off-grid' | 'medidor' | 'llave-en-mano';

const STYLE = 'Render 3D fotorrealista de calidad publicitaria, fondo blanco o gris muy claro (#F5F5F4) uniforme, iluminación de estudio suave y profesional, sombras suaves, detalles sutiles en amarillo corporativo (#FDC913) y grafito (#282626), equipos técnicamente realistas, composición minimalista y pedagógica con el objeto centrado y aire alrededor. Sin textos, letras, números, logotipos, marcas comerciales ni marcas de agua.';

export const CALC_IMAGES: Record<CalcImageId, { file: string; width: number; height: number; ratio: string; alt: string; prompt: string }> = {
  consumo: { file: 'consumo-electrico.jpg', width: 1024, height: 1024, ratio: '1:1', alt: 'Medidor eléctrico y planilla de luz',
    prompt: `Medidor eléctrico digital residencial montado en una pared clara junto a una planilla de electricidad impresa genérica, sin cifras legibles. ${STYLE}` },
  potencia: { file: 'potencia-instalada.jpg', width: 1024, height: 1024, ratio: '1:1', alt: 'Módulos fotovoltaicos',
    prompt: `Tres módulos fotovoltaicos monocristalinos de celdas negras con marco de aluminio, en perspectiva tres cuartos, vista de producto. ${STYLE}` },
  superficie: { file: 'superficie-requerida.jpg', width: 1024, height: 1024, ratio: '1:1', alt: 'Cubierta con paneles solares',
    prompt: `Maqueta isométrica de una cubierta metálica de una casa con filas ordenadas de paneles solares y pasillos de mantenimiento visibles. ${STYLE}` },
  generacion: { file: 'generacion-energetica.jpg', width: 1024, height: 1024, ratio: '1:1', alt: 'Paneles solares recibiendo radiación solar',
    prompt: `Panel solar inclinado recibiendo rayos de sol representados como haces de luz cálida, con un sol estilizado y sutil en la esquina superior. ${STYLE}` },
  ahorro: { file: 'ahorro-mensual-anual.jpg', width: 1024, height: 1024, ratio: '1:1', alt: 'Factura eléctrica y ahorro económico',
    prompt: `Planilla eléctrica genérica sin cifras legibles junto a una pequeña pila de monedas y un cerdito alcancía, sugiriendo ahorro. ${STYLE}` },
  retorno: { file: 'retorno-inversion.jpg', width: 1024, height: 1024, ratio: '1:1', alt: 'Recuperación progresiva de la inversión',
    prompt: `Columnas de monedas que crecen de izquierda a derecha junto a un pequeño panel solar, representando la recuperación progresiva de una inversión. ${STYLE}` },
  'on-grid': { file: 'energy-on-grid.jpg', width: 1536, height: 1024, ratio: '3:2', alt: 'Vivienda con paneles solares conectada a la red',
    prompt: `Vivienda moderna de una planta con paneles solares en la cubierta, conectada a un poste y a la red eléctrica pública, cables visibles y discretos, vista exterior diurna. ${STYLE}` },
  hybrid: { file: 'energy-hybrid.jpg', width: 1536, height: 1024, ratio: '3:2', alt: 'Vivienda con paneles, inversor híbrido y baterías',
    prompt: `Vivienda moderna con paneles solares en la cubierta y, en primer plano, un cuarto técnico abierto con un inversor híbrido de pared y un banco de baterías de litio montado en rack. ${STYLE}` },
  'off-grid': { file: 'energy-off-grid.jpg', width: 1536, height: 1024, ratio: '3:2', alt: 'Vivienda energéticamente independiente',
    prompt: `Casa de campo moderna en un entorno natural, sin postes ni cables de la red eléctrica, con paneles solares en la cubierta y un pequeño gabinete exterior de baterías. ${STYLE}` },
  medidor: { file: 'medidor-bidireccional.jpg', width: 1536, height: 1024, ratio: '3:2', alt: 'Medidor bidireccional con flujo de energía en ambos sentidos',
    prompt: `Medidor eléctrico digital bidireccional al centro, con dos flechas de luz en ambos sentidos (una en amarillo y otra en gris grafito) que lo conectan a la izquierda con una vivienda con paneles solares y a la derecha con un poste de la red eléctrica. ${STYLE}` },
  'llave-en-mano': { file: 'servicio-llave-en-mano.jpg', width: 1536, height: 1024, ratio: '3:2', alt: 'Ingeniero gestionando la documentación y conexión del sistema',
    prompt: `Ingeniero con casco blanco y chaleco con detalles amarillos revisando documentos técnicos en una tablet junto a un medidor eléctrico y un sistema fotovoltaico instalado, ambiente profesional y confiable, persona sin rasgos de una persona real específica. ${STYLE}` },
};

export const CALC_IMAGES_DIR = 'calculadora';
