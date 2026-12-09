/**
 * Fondos ilustrativos de las tarjetas del sitio (imágenes generadas para el sitio, NO fotos de proyectos: esas solo se
 * muestran como contenido documental en /proyectos y en el blog). Cada clave es un archivo public/fondos/<clave>.webp,
 * 1920×1080 (16:9). Se cargan con `node scripts/optimizar-fondos.mjs <carpeta>`, que además actualiza
 * fondos-disponibles.json: solo se usan los archivos que existen (sin archivo, la tarjeta muestra el fondo gráfico).
 * La foto cargada en el panel siempre tiene prioridad.
 */
export const FONDOS: Record<string, string> = {
  'unidades/residencial': 'Residencia contemporánea de lujo con sistema fotovoltaico en la cubierta',
  'unidades/comercial': 'Gran centro comercial moderno con cubierta fotovoltaica',
  'unidades/industrial': 'Complejo industrial con planta fotovoltaica de varios megavatios',
  'ventajas/ahorro-medible': 'Análisis de indicadores energéticos en pantallas',
  'ventajas/continuidad-operativa': 'Sistema industrial de respaldo con baterías',
  'ventajas/capacidad-epc': 'Gran parque solar en construcción',
  'ventajas/respaldo-tecnologico': 'Equipos eléctricos de última generación en un cuarto técnico',
  'servicios/portada': 'Panorámica: ingeniería y construcción energética a gran escala',
  'etapas/factibilidad': 'Evaluación de sitio y recurso solar',
  'etapas/ingenieria': 'Ingenieros revisando planos y modelos 3D',
  'etapas/procura': 'Logística de equipos: módulos e inversores en bodega o contenedores',
  'etapas/construccion': 'Montaje de estructuras y módulos en obra',
  'etapas/puesta-en-marcha': 'Pruebas y comisionamiento en tablero eléctrico',
  'etapas/operacion': 'Planta en operación supervisada',
  'servicios/ingenieria-diseno-fotovoltaico': 'Oficina de ingeniería con modelos 3D de plantas solares',
  'servicios/construccion-epc': 'Construcción de planta fotovoltaica con maquinaria y personal',
  'servicios/operacion-mantenimiento': 'Técnicos inspeccionando inversores industriales',
  'servicios/limpieza-paneles': 'Maquinaria automatizada limpiando paneles',
  'servicios/termografia': 'Ingeniero con cámara termográfica sobre módulos',
  'servicios/diagnostico-fallas': 'Especialista con instrumentos de medición eléctrica',
  'servicios/auditorias-energeticas': 'Ingenieros analizando el consumo en una instalación industrial',
  'servicios/calidad-de-energia': 'Analizador de red conectado a un tablero industrial',
  'servicios/sistemas-almacenamiento': 'Sistema BESS con contenedores de baterías',
  'servicios/ingenieria-electrica': 'Cuarto eléctrico moderno con tableros y celdas de media tensión',
  'servicios/subestaciones': 'Subestación eléctrica de 69 kV',
  'servicios/monitoreo-remoto': 'Centro de control con pantallas SCADA',
  'servicios/repotenciacion': 'Técnicos reemplazando módulos e inversores en una planta existente',
  'servicios/capacitacion-tecnica': 'Capacitación técnica en un laboratorio de energía solar',
  'servicios/cursos-instaladores': 'Instaladores practicando montaje de paneles en un banco de entrenamiento',
};
