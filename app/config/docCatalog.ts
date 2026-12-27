/**
 * The document library: every document Orpheus prepares for or about a client,
 * and which ones go with each service and membership (portal prototype,
 * `DOCCAT` / `MATRIZ`).
 *
 * Plain TypeScript with no Vue/Nuxt imports, like `workspaceNav.ts`: the server
 * validates document kinds and contract codes against these same lists.
 *
 * The matrix names the documents that can support a service; which ones are
 * actually produced for a client is set in its Scope of Work (`NOTA_ALCANCE`).
 */
import type { TeamRole } from './workspaceNav'

export const DOC_GROUPS = [
  'comercial',
  'estrategia',
  'contenido',
  'tecnico',
  'resultados',
  'gestion',
] as const
export type DocGroup = (typeof DOC_GROUPS)[number]

/** Where a document stands. `pendiente` is nobody has started it. */
export const DOC_STATES = ['pendiente', 'borrador', 'revision', 'listo'] as const
export type DocState = (typeof DOC_STATES)[number]

export interface DocKind {
  /** What the team calls it. */
  nombre: string
  /** Its formal title, as printed on the document. */
  titulo: string
  /** `externo` is written for the client; `interno` never leaves the team. */
  tipo: 'externo' | 'interno'
  /** The role that prepares it unless someone is assigned. */
  owner: TeamRole
  grupo: DocGroup
}

const doc = (
  nombre: string,
  titulo: string,
  grupo: DocGroup,
  owner: TeamRole = 'direccion',
  tipo: DocKind['tipo'] = 'externo'
): DocKind => ({ nombre, titulo, tipo, owner, grupo })

export const DOC_CATALOG = {
  // 01 · comercial y arranque
  diagnostico: doc('Diagnóstico', 'Discovery & Diagnostic Report', 'comercial'),
  oia: doc('OIA · diagnóstico operativo', 'Operational Intelligence Assessment', 'comercial'),
  'seleccion-servicios': doc(
    'Selección de servicios',
    'Service Recommendation & Selection',
    'comercial',
    'ventas'
  ),
  estimacion: doc(
    'Estimador de cotización',
    'Pricing & Project Estimator',
    'comercial',
    'ventas',
    'interno'
  ),
  propuesta: doc('Propuesta comercial', 'Proposal Kit', 'comercial'),
  sow: doc('Alcance del proyecto', 'Scope of Work', 'comercial'),
  onboarding: doc('Kit de bienvenida', 'Client Onboarding Kit', 'comercial'),
  // 02 · estrategia y consultoría
  'estrategia-marketing': doc('Estrategia de marketing', 'Marketing Strategy', 'estrategia'),
  'estrategia-marca': doc('Estrategia de marca', 'Brand Strategy', 'estrategia'),
  'identidad-marca': doc('Identidad de marca', 'Brand Identity', 'estrategia'),
  'manual-marca': doc('Manual de marca', 'Brand Manual', 'estrategia'),
  'campaign-brief': doc('Estrategia y brief de campaña', 'Campaign Strategy & Brief', 'estrategia'),
  'customer-journey': doc('Customer journey map', 'Customer Journey Map', 'estrategia'),
  'growth-roadmap': doc('Hoja de ruta de crecimiento', 'Growth Roadmap', 'estrategia'),
  // 03 · diseño y contenido
  'campanas-contenido': doc('Campañas de contenido', 'Content Strategy', 'contenido'),
  'calendario-contenido': doc('Calendario de contenido', 'Content Calendar', 'contenido'),
  'guiones-produccion': doc(
    'Guiones y frameworks',
    'Content Production Brief',
    'contenido',
    'produccion',
    'interno'
  ),
  'direccion-creativa': doc('Dirección creativa', 'Creative Direction', 'contenido'),
  'presentacion-diseno': doc('Presentación de diseño', 'Design Presentation', 'contenido'),
  'presentacion-uxui': doc('Presentación UX/UI', 'Website/App UX/UI Presentation', 'contenido'),
  'design-system': doc('Design system', 'Design System', 'contenido', 'desarrollo'),
  'motion-brief': doc(
    'Brief de motion design',
    'Motion Design Brief',
    'contenido',
    'produccion',
    'interno'
  ),
  // 04 · automatización y técnico
  'automation-blueprint': doc(
    'Blueprint de automatización',
    'Automation Design Blueprint',
    'tecnico',
    'desarrollo'
  ),
  'crm-architecture': doc('Arquitectura del CRM', 'CRM Architecture', 'tecnico', 'desarrollo'),
  'ai-agent-spec': doc('Especificación del agente de IA', 'AI Agent Specification', 'tecnico'),
  'data-flow-map': doc(
    'Mapa de integraciones y datos',
    'Integration & Data Flow Map',
    'tecnico',
    'desarrollo'
  ),
  'automation-qa': doc(
    'Pruebas de automatización',
    'Automation QA / Testing',
    'tecnico',
    'desarrollo',
    'interno'
  ),
  runbook: doc(
    'Entrega técnica y runbook',
    'Technical Handover / Runbook',
    'tecnico',
    'desarrollo'
  ),
  // 05 · resultados y portafolio
  'kpi-dashboard': doc('Tablero de KPIs', 'KPI Dashboard', 'resultados'),
  'reporte-mensual': doc('Reporte mensual', 'Monthly Performance Report', 'resultados'),
  'experiment-log': doc(
    'Bitácora de experimentos',
    'Optimization & Experiment Log',
    'resultados',
    'direccion',
    'interno'
  ),
  qbr: doc('Revisión trimestral', 'Quarterly Business Review', 'resultados'),
  'caso-estudio': doc('Caso de estudio', 'Case Study', 'resultados'),
  // 06 · gestión y operación
  kickoff: doc('Arranque del proyecto', 'Project Kickoff', 'gestion'),
  timeline: doc('Calendario del proyecto', 'Project Roadmap & Timeline', 'gestion'),
  minutas: doc('Minutas y decisiones', 'Meeting Notes / Decision Log', 'gestion'),
  cambios: doc('Solicitudes de cambio', 'Change Request', 'gestion'),
  'aprobaciones-feedback': doc(
    'Aprobaciones y comentarios',
    'Client Approval & Feedback',
    'gestion'
  ),
  retro: doc('Retrospectiva', 'Project Retrospective', 'gestion', 'direccion', 'interno'),
  offboarding: doc('Cierre y entrega al cliente', 'Client Offboarding', 'gestion', 'desarrollo'),
} as const satisfies Record<string, DocKind>

export type DocKindId = keyof typeof DOC_CATALOG
export const DOC_KIND_IDS = Object.keys(DOC_CATALOG) as [DocKindId, ...DocKindId[]]
export const isDocKind = (value: string): value is DocKindId => value in DOC_CATALOG

/** Every client gets these, in the order they are prepared. */
export const COMMERCIAL_BASE: readonly DocKindId[] = [
  'diagnostico',
  'seleccion-servicios',
  'estimacion',
  'propuesta',
  'sow',
  'onboarding',
]

/** A second document the team may add next to a commercial one when the case
 * calls for it — never required. */
export const COMMERCIAL_SECONDARY: Partial<
  Record<DocKindId, readonly { kind: DocKindId; uso: string }[]>
> = {
  diagnostico: [
    {
      kind: 'oia',
      uso: 'Segundo diagnóstico, de procesos internos. Úsalo además del Discovery cuando el problema está en la operación.',
    },
  ],
}

/** A document of a service: required, or optional under the condition given. */
export interface MatrixDoc {
  kind: DocKindId
  /** Present = optional; the team includes it by hand when this applies. */
  cond?: string
}
const req = (...kinds: DocKindId[]): MatrixDoc[] => kinds.map((kind) => ({ kind }))
const opt = (kind: DocKindId, cond: string): MatrixDoc => ({ kind, cond })

/** What a client can contract (catalog codes from `tarifas.ts`) and the
 * documents that go with each. */
export const DOC_MATRIX = {
  'SRV-01': {
    nombre: 'Diagnóstico estratégico',
    docs: [
      ...req('diagnostico'),
      opt('estrategia-marca', 'según el área diagnosticada'),
      opt('estrategia-marketing', 'según el área diagnosticada'),
      ...req('growth-roadmap', 'timeline', 'minutas'),
    ],
  },
  'SRV-02': {
    nombre: 'Estrategia de marca y posicionamiento',
    docs: req('estrategia-marca', 'identidad-marca', 'manual-marca', 'design-system'),
  },
  'SRV-03': {
    nombre: 'Estrategia y producción de contenido',
    docs: [
      ...req('campanas-contenido', 'calendario-contenido', 'guiones-produccion'),
      opt('motion-brief', 'cuando aplique'),
      opt('direccion-creativa', 'solo si se contrata por separado'),
    ],
  },
  'SRV-04': {
    nombre: 'CRM y seguimiento comercial',
    docs: req(
      'oia',
      'crm-architecture',
      'automation-qa',
      'runbook',
      'kickoff',
      'timeline',
      'minutas',
      'aprobaciones-feedback'
    ),
  },
  'SRV-05': {
    nombre: 'Automatización e integración',
    docs: [
      ...req('oia', 'automation-blueprint', 'data-flow-map', 'automation-qa', 'runbook'),
      opt('campaign-brief', 'para automatizaciones comerciales, según el proyecto'),
      opt('customer-journey', 'para automatizaciones comerciales, según el proyecto'),
    ],
  },
  'SRV-06': {
    nombre: 'Growth strategy',
    docs: req(
      'estrategia-marketing',
      'campaign-brief',
      'customer-journey',
      'growth-roadmap',
      'experiment-log',
      'kpi-dashboard',
      'reporte-mensual'
    ),
  },
  'SRV-07': {
    nombre: 'Agentes de IA y asistentes conversacionales',
    docs: req(
      'oia',
      'ai-agent-spec',
      'automation-blueprint',
      'data-flow-map',
      'automation-qa',
      'runbook'
    ),
  },
  'SRV-08': {
    nombre: 'Operational Intelligence Assessment (OIA)',
    docs: req('oia', 'minutas'),
  },
  'SRV-09-1': {
    nombre: 'Plataforma web a la medida · nivel bajo',
    docs: req(
      'oia',
      'design-system',
      'data-flow-map',
      'kickoff',
      'timeline',
      'minutas',
      'aprobaciones-feedback',
      'automation-qa',
      'runbook'
    ),
  },
  'SRV-09-2': {
    nombre: 'Plataforma web a la medida · nivel medio',
    docs: req(
      'oia',
      'design-system',
      'data-flow-map',
      'kickoff',
      'timeline',
      'minutas',
      'aprobaciones-feedback',
      'automation-qa',
      'runbook'
    ),
  },
  'MEM-01': {
    nombre: 'Strategy & Growth Direction',
    docs: [
      ...req('estrategia-marketing'),
      opt('estrategia-marca', 'cuando corresponda'),
      ...req(
        'campaign-brief',
        'customer-journey',
        'growth-roadmap',
        'kpi-dashboard',
        'reporte-mensual',
        'qbr',
        'minutas'
      ),
    ],
  },
  'MEM-02': {
    nombre: 'Marketing, Content & Positioning',
    docs: [
      ...req(
        'campanas-contenido',
        'calendario-contenido',
        'guiones-produccion',
        'kpi-dashboard',
        'reporte-mensual',
        'experiment-log'
      ),
      opt('campaign-brief', 'cuando corresponda'),
    ],
  },
  'MEM-03': {
    nombre: 'Commercial Growth, CRM & Automation',
    docs: req(
      'oia',
      'automation-blueprint',
      'data-flow-map',
      'automation-qa',
      'runbook',
      'kpi-dashboard',
      'reporte-mensual',
      'experiment-log'
    ),
  },
} as const satisfies Record<string, { nombre: string; docs: MatrixDoc[] }>

export type ContractCode = keyof typeof DOC_MATRIX
export const CONTRACT_CODES = Object.keys(DOC_MATRIX) as [ContractCode, ...ContractCode[]]
export const isContractCode = (value: string): value is ContractCode => value in DOC_MATRIX

/** Used on any service or membership when the project needs them. */
export const CROSS_PROJECT_DOCS: readonly { kind: DocKindId; uso: string }[] = [
  { kind: 'kickoff', uso: 'Inicio de proyectos' },
  { kind: 'timeline', uso: 'Planeación y seguimiento' },
  { kind: 'minutas', uso: 'Reuniones y decisiones' },
  { kind: 'cambios', uso: 'Solicitudes de cambios de alcance' },
  { kind: 'aprobaciones-feedback', uso: 'Aprobaciones y retroalimentación' },
  { kind: 'retro', uso: 'Cierre y evaluación interna' },
  { kind: 'offboarding', uso: 'Cierre de la relación y entrega de accesos' },
]
export const RESULTS_DOCS: readonly { kind: DocKindId; uso: string }[] = [
  { kind: 'kpi-dashboard', uso: 'Seguimiento de indicadores' },
  { kind: 'reporte-mensual', uso: 'Reportes periódicos' },
  { kind: 'experiment-log', uso: 'Registro interno de mejoras' },
  { kind: 'qbr', uso: 'Revisión estratégica trimestral' },
  { kind: 'caso-estudio', uso: 'Documentación de resultados para clientes y portafolio' },
]

/** Roles that can be given a document: sales joins on the commercial ones,
 * production on the rest. */
export function assignableRoles(kind: DocKindId): readonly TeamRole[] {
  return DOC_CATALOG[kind].grupo === 'comercial'
    ? ['direccion', 'desarrollo', 'ventas']
    : ['direccion', 'desarrollo', 'produccion']
}

/** Whether a role may assign a document or move it forward: the same roles it
 * can be given to. */
export const canWriteDoc = (teamRole: TeamRole | null | undefined, kind: DocKindId): boolean =>
  !!teamRole && assignableRoles(kind).includes(teamRole)

/**
 * The documents a client's project calls for: the commercial ones, what the
 * matrix requires (no condition) for everything it contracted, and what the
 * team added by hand. In a stable order: commercial, then by contract code.
 */
export function requiredDocKinds(
  contratado: readonly string[],
  docsExtra: readonly string[] = []
): DocKindId[] {
  const kinds = new Set<DocKindId>(COMMERCIAL_BASE)
  for (const code of contratado)
    if (isContractCode(code))
      for (const entry of DOC_MATRIX[code].docs as readonly MatrixDoc[])
        if (!entry.cond) kinds.add(entry.kind)
  for (const kind of docsExtra) if (isDocKind(kind)) kinds.add(kind)
  return [...kinds]
}

export interface DocCardRef {
  kind: DocKindId
  /** Why it is in this place, when that is not obvious. */
  nota?: { tipo: 'secundario' | 'tambienEn' | 'incluido' | 'agregado'; valor: string }
}
export interface DocOffer {
  kind: DocKindId
  uso: string
}
export interface ClientDocSections {
  comercial: { cards: DocCardRef[]; ofertas: (DocOffer & { de: DocKindId })[] }
  servicios: {
    code: ContractCode
    nombre: string
    /** Titles of required documents already shown in an earlier section. */
    tambienUsa: string[]
    cards: DocCardRef[]
    opcionales: (DocOffer & { code: ContractCode })[]
  }[]
  agregados: DocCardRef[]
  /** Cross-project and results documents the client does not have yet. */
  biblioteca: DocOffer[]
}

/**
 * Lays a client's documents out the way the team reads them: commercial first,
 * then one section per contracted service with what it requires, then whatever
 * else was added. Each document appears once, in the first section that calls
 * for it. `present` is every document the client has (required or started).
 */
export function clientDocSections(
  contratado: readonly string[],
  present: readonly DocKindId[]
): ClientDocSections {
  const has = new Set(present)
  const placed = new Set<DocKindId>()
  const place = (kind: DocKindId, nota?: DocCardRef['nota']): DocCardRef[] => {
    if (!has.has(kind) || placed.has(kind)) return []
    placed.add(kind)
    return [nota ? { kind, nota } : { kind }]
  }
  const codes = contratado.filter(isContractCode)

  const comercial: ClientDocSections['comercial'] = { cards: [], ofertas: [] }
  for (const kind of COMMERCIAL_BASE) {
    comercial.cards.push(...place(kind))
    for (const second of COMMERCIAL_SECONDARY[kind] ?? []) {
      if (has.has(second.kind))
        comercial.cards.push(
          ...place(second.kind, { tipo: 'secundario', valor: DOC_CATALOG[kind].titulo })
        )
      else comercial.ofertas.push({ ...second, de: kind })
    }
  }

  const servicios = codes.map((code) => {
    const docs = DOC_MATRIX[code].docs as readonly MatrixDoc[]
    const required = docs.filter((d) => !d.cond && d.kind !== 'diagnostico')
    const tambienUsa = required
      .filter((d) => placed.has(d.kind))
      .map((d) => DOC_CATALOG[d.kind].titulo)
    const cards = required.flatMap((d) => {
      const others = codes.filter(
        (other) =>
          other !== code &&
          (DOC_MATRIX[other].docs as readonly MatrixDoc[]).some((x) => x.kind === d.kind && !x.cond)
      )
      return place(
        d.kind,
        others.length ? { tipo: 'tambienEn', valor: others.join(', ') } : undefined
      )
    })
    for (const d of docs)
      if (d.cond) cards.push(...place(d.kind, { tipo: 'incluido', valor: d.cond }))
    const opcionales = docs
      .filter((d) => d.cond && !has.has(d.kind))
      .map((d) => ({ kind: d.kind, uso: d.cond!, code }))
    return { code, nombre: DOC_MATRIX[code].nombre, tambienUsa, cards, opcionales }
  })

  const agregados = present.flatMap((kind) => place(kind, { tipo: 'agregado', valor: '' }))
  const biblioteca = [...CROSS_PROJECT_DOCS, ...RESULTS_DOCS].filter((d) => !has.has(d.kind))
  return { comercial, servicios, agregados, biblioteca }
}

/** A document as the API returns it for a client. */
export interface ClientDoc {
  kind: DocKindId
  estado: DocState
  assignedTo: string | null
  /** Who started it or last moved it forward. */
  authorName: string | null
  /** The day it last changed state (YYYY-MM-DD). */
  fecha: string | null
  /** Added by hand and still untouched, so it can be taken back out. */
  removable: boolean
}
