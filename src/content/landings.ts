// Contenido pedagógico base de las landings de Soluciones. El encabezado, la lista de soluciones, las preguntas
// frecuentes y las fotos se editan desde /admin/contenido (bloques `soluciones-{segmento}`); lo de aquí es el texto
// explicativo fijo. Regla: nada de cifras, certificaciones ni relaciones con marcas sin respaldo.

export type Feature = { title: string; text: string };
export type Faq = { title: string; text: string };

/** Cómo se comporta cada sistema de día, de noche y en un apagón (residencial). */
export const SYSTEMS = [
  {
    id: 'on-grid', name: 'On Grid', subtitle: 'Conectado a la red', image: 'energy-on-grid.jpg',
    text: 'Paneles e inversor conectados a la red pública. Es la opción de menor inversión para reducir tu factura.',
    day: 'Los paneles abastecen tu casa; los excedentes se registran en el medidor bidireccional.',
    night: 'Tu casa toma la energía de la red, como siempre.',
    outage: 'El inversor se desconecta por seguridad (protección anti-isla): sin baterías no hay respaldo.',
  },
  {
    id: 'hybrid', name: 'Híbrido', subtitle: 'Red + baterías', image: 'energy-hybrid.jpg',
    text: 'Paneles, inversor híbrido y baterías de litio. Ahorras de día y mantienes encendido lo esencial cuando se va la luz.',
    day: 'Los paneles abastecen tu casa y cargan las baterías.',
    night: 'Las baterías alimentan tu casa; la red complementa si hace falta.',
    outage: 'El sistema se aísla de la red y las baterías mantienen las cargas respaldadas.',
  },
  {
    id: 'off-grid', name: 'Off Grid', subtitle: 'Aislado', image: 'energy-off-grid.jpg',
    text: 'Paneles, inversor aislado y baterías dimensionadas para tu autonomía, donde no llega la red o no quieres depender de ella.',
    day: 'Los paneles abastecen la vivienda y recargan las baterías.',
    night: 'Las baterías abastecen la vivienda.',
    outage: 'No depende de la red: los apagones no le afectan.',
  },
] as const;

/** Equipos que se pueden respaldar, por nivel de dimensionamiento (residencial). */
export const BACKUP_TIERS = [
  { title: 'Esenciales', text: 'Con un respaldo básico.', items: ['Iluminación', 'Refrigeradora', 'Internet y router', 'Televisión', 'Computadoras y celulares', 'Cámaras y alarma'] },
  { title: 'Ampliado', text: 'Con más capacidad de batería e inversor.', items: ['Bomba de agua', 'Microondas', 'Lavadora', 'Portón eléctrico'] },
  { title: 'Alto consumo', text: 'Solo con un sistema dimensionado para ello.', items: ['Aire acondicionado', 'Cocina de inducción', 'Ducha o calefón eléctrico', 'Secadora'] },
];

export const BATTERY_FEATURES: Feature[] = [
  { title: 'Química LiFePO4', text: 'Litio ferrofosfato: estable, segura y de larga vida útil.' },
  { title: 'Gestión electrónica (BMS)', text: 'Cada batería supervisa temperatura, tensión y corriente de sus celdas.' },
  { title: 'Sin mantenimiento', text: 'Sin rellenos ni gases: se instalan en interiores, en pared o en rack.' },
  { title: 'Ampliables', text: 'Según el modelo, puedes sumar módulos cuando crezca tu consumo.' },
];

export const WITH_WITHOUT_PANELS = {
  without: { title: 'Respaldo sin paneles', items: ['Inversor y baterías que se cargan desde la red.', 'Mantiene tus cargas esenciales durante un corte, por un tiempo que depende de la capacidad instalada.', 'No reduce tu factura.', 'Puedes sumar paneles más adelante si el inversor es híbrido.'] },
  with: { title: 'Respaldo con paneles', items: ['Las baterías se recargan con el sol, incluso durante un corte de día.', 'Reduce tu factura todos los días, no solo en los apagones.', 'Mayor autonomía frente a cortes prolongados.', 'Un solo sistema gestionado y monitoreado desde el celular.'] },
};

// ---------------------------------------------------------------- Comercial

export const COST_COMPONENTS: Feature[] = [
  { title: 'Energía', text: 'Cada kWh que generas en tu cubierta es un kWh que no compras a la distribuidora.' },
  { title: 'Demanda', text: 'Las tarifas con demanda cobran tu potencia máxima; baterías y gestión de cargas pueden reducir esos picos.' },
  { title: 'Cargos fijos', text: 'Comercialización y otros cargos se mantienen: por eso la factura nunca llega a cero y así lo calculamos.' },
];

export const CONTINUITY: Feature[] = [
  { title: 'Respaldo de cargas críticas', text: 'Refrigeración, cajas, servidores, iluminación de seguridad: definimos contigo qué no puede apagarse.' },
  { title: 'Almacenamiento', text: 'Baterías de litio para desplazar energía solar a la noche y sostener la operación en los cortes.' },
  { title: 'Sistemas híbridos', text: 'Solar, baterías, red y, si lo tienes, tu generador, coordinados por el mismo sistema.' },
  { title: 'Gestión de demanda', text: 'Recorte de picos de potencia con baterías y programación de cargas, cuando tu tarifa factura demanda.' },
];

export const SECTORS: (Feature & { icon: 'hotel' | 'market' | 'food' | 'office' | 'shop' })[] = [
  { icon: 'hotel', title: 'Hoteles', text: 'Climatización, agua caliente y lavandería con consumo diurno constante; el respaldo protege la experiencia del huésped.' },
  { icon: 'market', title: 'Supermercados', text: 'Refrigeración las 24 horas y grandes cubiertas disponibles: alto autoconsumo y cargas críticas que respaldar.' },
  { icon: 'food', title: 'Restaurantes', text: 'Cámaras de frío y cocinas en horario comercial; un corte significa pérdida de producto.' },
  { icon: 'office', title: 'Oficinas', text: 'El consumo coincide con las horas de sol: climatización, equipos y servidores.' },
  { icon: 'shop', title: 'Comercios', text: 'Iluminación, climatización y punto de venta: continuidad para seguir vendiendo durante un corte.' },
];

// ---------------------------------------------------------------- Industrial

export const INDUSTRIAL_CAPABILITIES: (Feature & { tag: string })[] = [
  { tag: 'Plantas FV', title: 'Cubierta industrial', text: 'Evaluación estructural y diseño de alta densidad de potencia sobre naves y bodegas.' },
  { tag: 'Plantas FV', title: 'Plantas en suelo', text: 'Estructura fija o seguidores, con obra civil, drenajes y cerramiento.' },
  { tag: 'Plantas FV', title: 'Solar flotante', text: 'Reservorios y piscinas aprovechados sin ocupar suelo productivo.' },
  { tag: 'Almacenamiento', title: 'Sistemas BESS', text: 'Baterías a escala industrial para gestión de demanda, respaldo y estabilidad.' },
  { tag: 'Infraestructura', title: 'Subestaciones', text: 'Diseño, montaje y pruebas de subestaciones de elevación y transformación.' },
  { tag: 'Infraestructura', title: 'Interconexión MT/AT', text: 'Estudios eléctricos y trámites de conexión con la distribuidora.' },
  { tag: 'Operación', title: 'O&M', text: 'Mantenimiento preventivo y correctivo con indicadores de disponibilidad y desempeño.' },
  { tag: 'Operación', title: 'Monitoreo y SCADA', text: 'Supervisión en tiempo real, alarmas y reportes de producción.' },
];

export const EPC_STEPS: Feature[] = [
  { title: 'Factibilidad', text: 'Consumo, sitio, recurso solar, interconexión y viabilidad financiera.' },
  { title: 'Ingeniería', text: 'Conceptual, básica y de detalle, con estudios eléctricos.' },
  { title: 'Procura', text: 'Equipos de fabricantes reconocidos, logística e importación.' },
  { title: 'Construcción', text: 'Obra civil, montaje mecánico y eléctrico con seguridad industrial.' },
  { title: 'Puesta en marcha', text: 'Pruebas, comisionamiento e interconexión.' },
  { title: 'Operación', text: 'O&M y monitoreo durante la vida del proyecto.' },
];

// ---------------------------------------------------------------- Preguntas frecuentes (texto base editable)

export const FAQ: Record<'residencial' | 'comercial' | 'industrial', Faq[]> = {
  residencial: [
    { title: '¿Un sistema solar funciona durante un apagón?', text: 'Solo si tiene baterías y un inversor híbrido o de respaldo configurado para ello. Un sistema On Grid sin baterías se apaga por seguridad cuando falla la red.' },
    { title: '¿Cuánto tiempo me respaldan las baterías?', text: 'Depende de la capacidad instalada y de los equipos que quieras mantener encendidos. Lo dimensionamos con tu consumo y tu lista de cargas a respaldar.' },
    { title: '¿Puedo tener respaldo sin paneles?', text: 'Sí. Un kit de inversor y baterías se carga desde la red y te respalda en los cortes. Si el inversor es híbrido, puedes sumar paneles después.' },
    { title: '¿Qué pasa con la energía que no consumo?', text: 'En sistemas conectados a la red se registra en el medidor bidireccional según la normativa vigente. Incluimos la gestión del medidor ante la distribuidora.' },
    { title: '¿Necesito mucho espacio en el techo?', text: 'Depende de la potencia. La calculadora estima la superficie necesaria y la compara con la que tienes disponible.' },
    { title: '¿Qué mantenimiento requiere?', text: 'Limpieza periódica de los paneles y una revisión eléctrica preventiva. Las baterías de litio no requieren mantenimiento.' },
  ],
  comercial: [
    { title: '¿Cuánto puede reducir mi factura?', text: 'Depende de tu tarifa, tu perfil de consumo y el espacio disponible. Analizamos tu planilla por componentes (energía, demanda y cargos fijos) antes de proponer un sistema.' },
    { title: '¿Cómo se calcula el retorno de la inversión?', text: 'Usamos el retorno simple: inversión total dividida para el ahorro del primer año frente a tu facturación real. Lo verás en tu propuesta, con sus supuestos.' },
    { title: '¿Puedo respaldar solo algunas cargas?', text: 'Sí. Definimos contigo las cargas críticas (refrigeración, cajas, servidores) y dimensionamos baterías e inversor para ellas.' },
    { title: '¿Las baterías reducen el cargo por demanda?', text: 'Pueden hacerlo si tu tarifa factura demanda y el sistema se configura para recortar picos. No lo asumimos por defecto: lo evaluamos con tus datos.' },
    { title: '¿Tienen opciones de financiamiento?', text: 'Existen modelos de financiamiento y contratos PPA sujetos a evaluación crediticia y disponibilidad. Consúltanos según tu proyecto.' },
  ],
  industrial: [
    { title: '¿Qué incluye un proyecto EPC?', text: 'Ingeniería, procura y construcción bajo una sola responsabilidad: desde la factibilidad hasta la puesta en marcha y la interconexión.' },
    { title: '¿Qué información necesitan para un estudio de factibilidad?', text: 'Planillas de los últimos meses, curva de carga si la tienes, ubicación, planos o fotos del sitio y datos de la acometida en media o alta tensión.' },
    { title: '¿Pueden encargarse de la subestación y la interconexión?', text: 'Sí. Diseñamos, construimos y gestionamos la interconexión en media y alta tensión, incluidos los estudios eléctricos que requiere la distribuidora.' },
    { title: '¿Ofrecen operación y mantenimiento?', text: 'Sí, con contratos de O&M, monitoreo en tiempo real y reportes de desempeño.' },
    { title: '¿Qué es un sistema BESS?', text: 'Un sistema de almacenamiento en baterías a escala industrial, usado para gestión de demanda, respaldo de procesos y estabilidad de la red interna.' },
  ],
};

// ---------------------------------------------------------------- Nosotros
// Presentación corporativa: solo capacidades que la empresa ofrece en sus soluciones y servicios publicados.
// Sin años, cifras, certificaciones ni alianzas (las alianzas se acreditan en /marcas con su respaldo).

export const COMPANY_PILLARS: (Feature & { icon: 'chart' | 'home' | 'factory' | 'battery' | 'bolt' | 'shield' | 'panel' | 'sun' | 'leaf'; href?: string })[] = [
  { icon: 'chart', title: 'Ingeniería energética especializada', text: 'Diseño fotovoltaico, estudios eléctricos, calidad de energía y auditorías energéticas para decidir con datos antes de invertir.' },
  { icon: 'home', title: 'Soluciones residenciales, comerciales e industriales', text: 'Sistemas dimensionados para cada escala: del hogar que quiere respaldo a la planta que necesita reducir su costo energético.', href: '/soluciones/residencial' },
  { icon: 'factory', title: 'Proyectos EPC llave en mano', text: 'Ingeniería, procura y construcción bajo una sola responsabilidad, desde la factibilidad hasta la puesta en marcha y la interconexión.', href: '/soluciones/industrial' },
  { icon: 'battery', title: 'Respaldo y almacenamiento energético', text: 'Baterías de litio, sistemas híbridos y BESS industriales para mantener la operación durante los cortes y gestionar la demanda.' },
  { icon: 'bolt', title: 'Infraestructura eléctrica', text: 'Ingeniería eléctrica, subestaciones e interconexión en media y alta tensión, con los estudios que requiere la distribuidora.' },
  { icon: 'sun', title: 'Operación y mantenimiento', text: 'Mantenimiento preventivo y correctivo, limpieza de paneles, termografía, diagnóstico de fallas, monitoreo remoto y repotenciación.', href: '/servicios' },
  { icon: 'panel', title: 'Tecnología y aliados estratégicos', text: 'Paneles, inversores, baterías, protecciones y estructuras de fabricantes seleccionados para cada aplicación. Las alianzas se publican con su respaldo documental.', href: '/marcas' },
  { icon: 'leaf', title: 'Cobertura nacional', text: 'Atendemos proyectos residenciales, comerciales e industriales en todo el Ecuador, con el recurso solar de cada ubicación.' },
  { icon: 'shield', title: 'Calidad y servicio posventa', text: 'Instalaciones seguras, propuestas con sus supuestos a la vista y acompañamiento después de la puesta en marcha: monitoreo, mantenimiento y capacitación.' },
];
