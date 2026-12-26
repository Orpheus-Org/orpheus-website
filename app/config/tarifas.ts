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
      incluye: 'Diseño, configuración, fuentes autorizadas, pruebas y documentación',
      min: 25000,
      max: 45000,
      linea: 'ia',
    },
  ] satisfies Servicio[],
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
      precio: 7500,
      resumen:
        'Revisión comercial, embudo, indicadores, ajustes menores de automatización y reporte',
      linea: 'automatizacion',
      incluye: [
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
  ] as Array<[string, string]>,
}

/** "$9,500" — MXN amounts as the artifact shows them. */
export function mxn(n: number) {
  return '$' + Math.round(n).toLocaleString('es-MX')
}
