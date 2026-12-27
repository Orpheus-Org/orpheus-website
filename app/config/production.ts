/**
 * The content and production workspace's vocabulary (portal mock: the content
 * calendar of a client's folder and the production panels, `panelGuiones`,
 * `panelRodajes`, `panelMaterial`): what a piece of content is, the stages it
 * goes through, a script's states, what a date on the shooting calendar can be,
 * and the folders production files go in.
 *
 * Plain TypeScript, imported by the pages and by the API, so the two cannot
 * disagree. Names shown to people are i18n keys (`workspace.produccion.*`).
 */
import type { TeamRole } from './workspaceNav'

/** Roles that work content and production: the calendar, scripts, shooting
 * dates, material and a client's campaigns. */
export const PRODUCTION_ROLES: readonly TeamRole[] = ['produccion', 'direccion']
/** Roles that approve a script before it is recorded, or send it back. */
export const SCRIPT_APPROVER_ROLES: readonly TeamRole[] = ['direccion']
/** Who a piece of content can be assigned to. */
export const CONTENT_OWNER_ROLES = ['produccion', 'direccion'] as const
export type ContentOwner = (typeof CONTENT_OWNER_ROLES)[number]

export const PRODUCTION_SECTIONS = ['rodajes', 'guiones', 'material', 'calendario'] as const
export type ProductionSection = 'espacio' | (typeof PRODUCTION_SECTIONS)[number]

export const CONTENT_FORMATS = ['Reel', 'Carrusel', 'Post', 'Historia', 'Video'] as const
export type ContentFormat = (typeof CONTENT_FORMATS)[number]
export const CONTENT_CHANNELS = ['Instagram', 'TikTok', 'Facebook', 'WhatsApp', 'YouTube'] as const
export type ContentChannel = (typeof CONTENT_CHANNELS)[number]

/** A piece's way from idea to published, in order. */
export const CONTENT_STAGES = [
  'idea',
  'guion',
  'grabado',
  'edicion',
  'aprobado',
  'publicado',
] as const
export type ContentStage = (typeof CONTENT_STAGES)[number]

export const SCRIPT_STATES = ['borrador', 'por_aprobar', 'aprobado', 'grabado'] as const
export type ScriptState = (typeof SCRIPT_STATES)[number]

/**
 * Whether `role` may move a script from one state to another. Production sends
 * a draft to approval and marks an approved script as recorded; approving it,
 * or sending it back to draft, is the approver's.
 */
export function canMoveScript(
  role: TeamRole | null | undefined,
  from: ScriptState,
  to: ScriptState
): boolean {
  if (!role || !PRODUCTION_ROLES.includes(role) || from === to) return false
  if (from === 'borrador' && to === 'por_aprobar') return true
  if (from === 'aprobado' && to === 'grabado') return true
  if (!SCRIPT_APPROVER_ROLES.includes(role)) return false
  return (
    (from === 'por_aprobar' && (to === 'aprobado' || to === 'borrador')) ||
    (from === 'aprobado' && to === 'borrador')
  )
}

export const SHOOT_TYPES = ['grabacion', 'foto', 'entrega'] as const
export type ShootType = (typeof SHOOT_TYPES)[number]
/** How long each kind of date takes, in minutes. */
export const SHOOT_DURATION: Record<ShootType, number> = { grabacion: 120, foto: 120, entrega: 30 }
/** Spanish names, for the calendar event (the server never reads i18n). */
export const SHOOT_TYPE_LABELS: Record<ShootType, string> = {
  grabacion: 'Grabación',
  foto: 'Sesión de foto',
  entrega: 'Entrega',
}

export const CAMPAIGN_STATES = ['activa', 'diseno', 'planeada', 'terminada'] as const
export type CampaignState = (typeof CAMPAIGN_STATES)[number]

/**
 * The folders production files go in (`documents.category`). Only `externo` is
 * for the client; the rest never leave the team, and a file uploaded there is
 * registered as not visible to the client.
 */
export const MATERIAL_FOLDERS = ['cliente', 'crudos', 'editados', 'externo'] as const
export type MaterialFolder = (typeof MATERIAL_FOLDERS)[number]
export const INTERNAL_MATERIAL_FOLDERS: readonly string[] = ['cliente', 'crudos', 'editados']
export const isMaterialFolder = (value: string): value is MaterialFolder =>
  (MATERIAL_FOLDERS as readonly string[]).includes(value)

export interface Scene {
  toma: string
  accion: string
  voz: string
}

export interface ProductionClient {
  id: string
  empresa: string
  contacto: string
  correo: string
  linea: number | null
}
export interface ContentPiece {
  id: string
  clienteId: string
  titulo: string
  formato: ContentFormat
  canal: ContentChannel
  etapa: ContentStage
  /** `2026-11-26` */
  fecha: string
  responsable: ContentOwner
}
export interface Script {
  id: string
  clienteId: string
  pieceId: string | null
  titulo: string
  formato: ContentFormat
  canal: ContentChannel
  estado: ScriptState
  duracion: string
  gancho: string
  cta: string
  notas: string
  escenas: Scene[]
}
export interface Shoot {
  id: string
  clienteId: string
  tipo: ShootType
  titulo: string
  fecha: string
  /** `09:00`, Mexico City wall clock. */
  hora: string
  duracion: number
  lugar: string
  notas: string
  hecho: boolean
  guiones: string[]
}
export interface Campaign {
  id: string
  clienteId: string
  nombre: string
  canal: string
  estado: CampaignState
  inicio: string | null
  resultado: string
}
/** A production file, as the material screen needs it. */
export interface MaterialFile {
  id: string
  clienteId: string
  /** Who uploaded it: the client itself, or the team. */
  deCliente: boolean
  carpeta: string
  nombre: string
  mimeType: string | null
  bucketPath: string
  visible: boolean
  status: 'uploaded' | 'approved' | 'changes_requested'
  scriptId: string | null
  fecha: string
}
export interface ProductionState {
  clientes: ProductionClient[]
  piezas: ContentPiece[]
  guiones: Script[]
  rodajes: Shoot[]
  campanas: Campaign[]
  material: MaterialFile[]
}

/** What a file is, from its name: shown where a thumbnail would be. */
export function fileKind(name: string): 'video' | 'foto' | 'pdf' | 'archivo' {
  if (/\.(mp4|mov|m4v|webm)$/i.test(name)) return 'video'
  if (/\.(jpe?g|png|webp|heic|gif|raw|cr2|arw)$/i.test(name)) return 'foto'
  if (/\.pdf$/i.test(name)) return 'pdf'
  return 'archivo'
}

/**
 * A Google Calendar link with the shooting date filled in, for whoever books it
 * to save and send the invitation. Times are Mexico City wall clock (`ctz`).
 */
export function shootCalendarUrl(
  shoot: Pick<Shoot, 'tipo' | 'titulo' | 'fecha' | 'hora' | 'duracion' | 'lugar' | 'notas'>,
  context: { empresa: string; correo?: string; guiones?: string[] }
): string {
  const [y, m, d] = shoot.fecha.split('-').map(Number) as [number, number, number]
  const [h, min] = shoot.hora.split(':').map(Number) as [number, number]
  const start = new Date(Date.UTC(y, m - 1, d, h, min))
  const end = new Date(start.getTime() + shoot.duracion * 60_000)
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').slice(0, 15)
  const tipo = SHOOT_TYPE_LABELS[shoot.tipo]
  const details = [
    `${tipo} · ${context.empresa}. ${shoot.lugar}`.trim(),
    context.guiones?.length ? `Guiones: ${context.guiones.join(', ')}` : '',
    shoot.notas,
  ]
    .filter(Boolean)
    .join('\n')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${tipo} · ${context.empresa} · ${shoot.titulo}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    ctz: 'America/Mexico_City',
    details,
    location: shoot.lugar,
  })
  if (context.correo) params.set('add', context.correo)
  return `https://calendar.google.com/calendar/render?${params}`
}

/** The color family of a chip; the word on it always says the same thing. */
export type Tone = 'gris' | 'rosa' | 'aqua' | 'naranja' | 'lima' | 'esmeralda'
export const CONTENT_STAGE_TONE: Record<ContentStage, Tone> = {
  idea: 'gris',
  guion: 'rosa',
  grabado: 'aqua',
  edicion: 'naranja',
  aprobado: 'lima',
  publicado: 'esmeralda',
}
export const SCRIPT_STATE_TONE: Record<ScriptState, Tone> = {
  borrador: 'gris',
  por_aprobar: 'rosa',
  aprobado: 'lima',
  grabado: 'aqua',
}
export const SHOOT_TYPE_TONE: Record<ShootType, Tone> = {
  grabacion: 'aqua',
  foto: 'rosa',
  entrega: 'naranja',
}
