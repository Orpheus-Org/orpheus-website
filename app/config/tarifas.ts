import type { serviceLines } from '~/config/brand'

/**
 * Catálogo de precios de Orpheus Studio — una sola fuente para la sección Planes
 * del inicio (`PlanesSection`) y la página `/planes`.
 *
 * Content pulled from the portfolio artifact's `js/tarifas.js` ("Precios 2026.1"),
 * the version the team approved. Prices are MXN before IVA. Each plan carries its
 * service line so its dot uses that line's brand color.
 */
type LineKey = keyof typeof serviceLines

export interface Membresia {
  cod: string
  nombre: string
  /** Monthly price, MXN before IVA. */
  precio: number
  resumen: string
  linea: LineKey
  incluye: string[]
  no: string[]
  nota?: string
}

export interface Servicio {
  cod: string
  nombre: string
  incluye: string
  /** Price range, MXN before IVA. */
  min: number
  max: number
  linea: LineKey
  /** Required before other services (the OIA) — see `notaOIA`. */
  obligatorio?: boolean
  /** Fixed-price variants of one service (OIA remoto / presencial). */
  modalidades?: Array<{ cod: string; nombre: string; precio: number; nota: string }>
  /** The range is an estimate, not a closed price — shown with the word «estimado». */
  estimado?: boolean
}

export const TARIFAS = {
  version: 'Precios 2026.1 · MXN antes de IVA',
  servicios: [
    {
      cod: 'SRV-01',
      nombre: 'Diagnóstico estratégico',
      incluye: 'Diagnóstico ejecutivo, mapa de oportunidades y hoja de ruta',
      min: 7500,
      max: 9500,
      linea: 'estrategia',
    },
    {
      cod: 'SRV-02',
      nombre: 'Estrategia de marca y posicionamiento',
      incluye: 'Audiencia, propuesta de valor, posicionamiento, mensajes clave e identidad visual',
      min: 26000,
      max: 35000,
      linea: 'marca',
    },
    {
      cod: 'SRV-03',
      nombre: 'Estrategia y producción de contenido',
      incluye: 'Estrategia, calendario, guiones y piezas según alcance',
      min: 12000,
      max: 15000,
      linea: 'contenido',
    },
    {
      cod: 'SRV-04',
      nombre: 'CRM y seguimiento comercial',
      incluye: 'Pipeline, configuración, automatizaciones, pruebas y documentación',
      min: 25000,
      max: 32000,
      linea: 'automatizacion',
    },
    {
      cod: 'SRV-05',
      nombre: 'Automatización e integración',
      incluye: 'Diseño del flujo, integración, pruebas y documentación',
      min: 15000,
      max: 25000,
      linea: 'automatizacion',
    },
    {
      cod: 'SRV-06',
      nombre: 'Growth strategy',
      incluye: 'Auditoría de canales, estrategia, experimentos y monetización',
      min: 9000,
      max: 12000,
      linea: 'estrategia',
    },
    {
      cod: 'SRV-07',
      nombre: 'Agentes de IA y asistentes conversacionales',
      incluye:
        'Paquete de 2 agentes complejos o 3 simples, diseño, configuración, fuentes autorizadas, pruebas y documentación',
      min: 25000,
      max: 45000,
      linea: 'ia',
    },
    {
      cod: 'SRV-08',
      nombre: 'Operational Intelligence Assessment (OIA)',
      incluye:
        'Levantamiento de procesos, diagramas BPMN AS-IS y TO-BE, KPIs operativos, oportunidades priorizadas y roadmap',
      min: 6500,
      max: 10500,
      linea: 'estrategia',
      obligatorio: true,
      modalidades: [
        { cod: 'SRV-08-R', nombre: 'OIA remoto', precio: 6500, nota: '' },
        {
          cod: 'SRV-08-P',
          nombre: 'OIA presencial',
          precio: 10500,
          nota: 'Incluye 2 visitas dentro de Querétaro o 1 visita fuera de Querétaro. Fuera de Querétaro, transporte, hospedaje y alimentos se cobran aparte, a costo.',
        },
      ],
    },
    {
      cod: 'SRV-09-1',
      nombre: 'Plataforma web a la medida · nivel bajo',
      incluye:
        'Una sola organización, hasta 2 roles, un panel, 1 integración, diseño, pruebas, documentación y capacitación',
      min: 40000,
      max: 55000,
      linea: 'desarrollo',
      estimado: true,
    },
    {
      cod: 'SRV-09-2',
      nombre: 'Plataforma web a la medida · nivel medio',
      incluye:
        'Varias organizaciones con datos aislados, varias tiendas por organización, 4 roles con permisos por tienda/módulo, panel administrativo, panel de clientes, conexión inicial con Shopify, diseño, pruebas, documentación y capacitación',
      min: 80000,
      max: 120000,
      linea: 'desarrollo',
      estimado: true,
    },
  ] satisfies Servicio[],
  /** Shown before `notaServicios` wherever services are listed. */
  notaOIA:
    'El OIA es obligatorio antes de contratar CRM (SRV-04), automatización (SRV-05), agentes de IA (SRV-07) o plataformas web (SRV-09); en la membresía Commercial Growth, CRM & Automation (MEM-03) ya va incluido. Con él levantamos tus procesos y definimos qué conviene hacer primero.',
  notaServicios:
    'Estos precios presuponen un alcance acotado y una ejecución controlada. Si se requiere más de una integración, una migración compleja, múltiples canales o producción intensiva, se sube de rango o se cotiza por fases.',
  /** Shown after `notaServicios` wherever services are listed. */
  anticipoServicios:
    'En servicios pagas un anticipo del 50% para arrancar y el resto contra entrega.',
  membresias: [
    {
      cod: 'MEM-01',
      nombre: 'Strategy & Growth Direction',
      precio: 9500,
      resumen: 'Sesión estratégica, prioridades, iniciativas, indicadores y reporte',
      linea: 'estrategia',
      incluye: [
        '1 sesión mensual de estrategia de hasta 90 minutos.',
        'Revisión de prioridades del negocio.',
        'Definición de hasta 3 iniciativas prioritarias.',
        'Plan mensual de acciones.',
        'Revisión de indicadores disponibles.',
        'Reporte ejecutivo mensual.',
        'Hasta 2 rondas de ajustes por documento.',
      ],
      no: [
        'Ejecución diaria de marketing.',
        'Producción continua de contenido.',
        'Desarrollo tecnológico o implementación de proyectos.',
        'Gestión de campañas publicitarias.',
        'Reuniones extraordinarias.',
        'Consultoría adicional fuera del alcance mensual.',
      ],
    },
    {
      cod: 'MEM-02',
      nombre: 'Marketing, Content & Positioning',
      precio: 12000,
      resumen: 'Planificación, calendario, piezas gráficas, guiones y reporte',
      linea: 'contenido',
      incluye: [
        '1 sesión mensual de planeación de hasta 60 minutos.',
        'Calendario de contenido mensual.',
        '9 publicaciones mensuales: gráficas, fotográficas o de video, según la selección del cliente.',
        'Hasta 4 guiones para reels, cuando sean necesarios.',
        'Planeación de contenido orgánico.',
        'Reporte mensual de resultados, cuando existan métricas disponibles.',
        'Hasta 2 rondas de ajustes por lote de contenido.',
        'Entrega de materiales listos para publicar.',
      ],
      no: [
        'Producción audiovisual ni grabación.',
        'Equipo de producción.',
        'Fotografía profesional.',
        'Modelos, talento, locaciones, traslados y utilería.',
        'Pauta publicitaria.',
        'Community management ni respuesta a mensajes.',
        'Publicación y administración de redes sociales.',
        'Dirección creativa, salvo contratación adicional.',
        'Publicaciones adicionales a las 9 incluidas.',
      ],
    },
    {
      cod: 'MEM-03',
      nombre: 'Commercial Growth, CRM & Automation',
      precio: 12500,
      resumen:
        'OIA presencial incluido, revisión comercial, embudo, indicadores, ajustes menores de automatización y reporte',
      linea: 'automatizacion',
      incluye: [
        'OIA presencial (Operational Intelligence Assessment) incluido al iniciar la membresía: 2 visitas dentro de Querétaro o 1 visita fuera de Querétaro; fuera de Querétaro, transporte, hospedaje y alimentos se cobran aparte, a costo.',
        '1 sesión mensual de revisión comercial de hasta 60 minutos.',
        'Monitoreo de los sistemas existentes.',
        'Revisión del funcionamiento de automatizaciones y CRM.',
        'Revisión de indicadores comerciales disponibles.',
        'Hasta 2 ajustes menores mensuales.',
        'Reporte mensual de incidencias y recomendaciones.',
      ],
      no: [
        'Nuevas automatizaciones.',
        'Nuevas integraciones.',
        'Migraciones de CRM.',
        'Implementación de un CRM nuevo: se contrata aparte como SRV-04.',
        'Rediseño de procesos comerciales.',
        'Desarrollo de nuevos agentes de IA.',
        'Nuevas funcionalidades o desarrollos personalizados.',
        'Licencias y herramientas externas.',
        'Consumos de IA que excedan el límite acordado.',
      ],
      nota: 'Un ajuste menor es la corrección de problemas técnicos de código, errores en aplicaciones, fallas en automatizaciones, problemas de configuración o funcionamiento del CRM y correcciones técnicas en sistemas existentes.',
    },
  ] satisfies Membresia[],
  notaMembresias:
    'Las membresías tienen un alcance mensual definido. No equivalen a disponibilidad ilimitada ni incluyen la implementación de proyectos nuevos.',
  condiciones: [
    [
      'Herramientas',
      'Se contempla el ecosistema que ya utiliza Orpheus Studio: Make, Claude, ChatGPT, HubSpot e Higgsfield.',
    ],
    [
      'Consumo de IA',
      'Límite de 100 créditos o tokens según la unidad propia de la plataforma utilizada. El excedente se cotiza aparte.',
    ],
    [
      'Herramientas externas',
      'WhatsApp API, Twilio y otros CRM o herramientas de uso interno se cotizan por separado.',
    ],
    [
      'Producción externa',
      'Fotografía, video, grabación, talento, locaciones y servicios de proveedores no están incluidos.',
    ],
    [
      'Cambios de alcance',
      'Cualquier trabajo adicional a los entregables contratados se cotiza por separado.',
    ],
    [
      'Juntas de cambios',
      '$2,500 MXN por una hora de asesoría con el integrante asignado al proyecto.',
    ],
    [
      'Agentes de IA',
      'El SRV-07 incluye 2 agentes complejos o 3 simples. Los agentes adicionales se cotizan aparte.',
    ],
    [
      'Plataformas web',
      'En SRV-09-1 y SRV-09-2, los agentes de IA, el CRM, el dashboard avanzado, el hosting, las APIs y las suscripciones se cotizan por separado.',
    ],
    [
      'OIA obligatorio',
      'Antes de SRV-04, SRV-05, SRV-07 y SRV-09 se realiza el OIA (en la membresía MEM-03 ya va incluido): remoto $6,500 MXN o presencial $10,500 MXN (2 visitas dentro de Querétaro o 1 fuera; fuera de Querétaro, transporte, hospedaje y alimentos se cobran aparte, a costo).',
    ],
  ] as Array<[string, string]>,
}

/** "$9,500" — MXN amounts as the artifact shows them. */
export function mxn(n: number) {
  return '$' + Math.round(n).toLocaleString('es-MX')
}
