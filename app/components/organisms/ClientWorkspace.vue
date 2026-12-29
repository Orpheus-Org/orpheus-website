<script setup lang="ts">
/**
 * The client workspace, reused by a client's own `/portal` session and by `/preview/[id]`
 * (where `equipo` views any client's workspace and gets extra inline "create" controls).
 *
 * Client-facing structure (portal redesign, Dec 2026): the client should never feel
 * Orpheus's internal operation — the portal answers five questions: how is my project
 * going, what's next, what do you need from me, what deliverables can I see, what
 * happened recently. Sections:
 *  - Inicio: project status, "Lo que necesitamos de ti", deliverables, recent activity, desk.
 *  - Entregables: everything the team shared (`documents.direction = 'team_upload'`).
 *  - Solicitudes y aprobaciones: client tasks, approvals, requested files and uploads.
 *  - Brief and Membresía y facturación: unchanged.
 * Old section ids (`tareas`/`documentos`/`aprobaciones`) still resolve, to Solicitudes.
 *
 * Everything here is a presentation layer over the same tables the team uses — no data is
 * duplicated. What a client may receive is enforced server-side (`/api/tasks`,
 * `/api/documents`, `/api/activity/cliente`), not just hidden here.
 *
 * Navigation lives in `WorkspaceShell`'s sidebar — `activeTab`/`loadTab` are exposed so the
 * parent page can drive section switching; the nav list is `CLIENT_TABS` in
 * `~/config/workspaceNav`, read by the parent directly so it renders on the first SSR pass.
 */
const props = defineProps<{
  clienteId: string
  /** The client's service line (1–6) — colors its project route. */
  linea?: number
}>()

interface Brief {
  status: 'pending' | 'submitted'
}
interface Me {
  userId: string
  role: 'cliente' | 'equipo'
  clienteId: string | null
  teamRole: TeamRole | null
}
interface Task {
  id: string
  title: string
  detail: string | null
  reason: string | null
  status: string
  owner: string
  dueDate: string | null
}
interface DocumentRow {
  id: string
  category: string
  status: string
  fileName: string | null
  direction: string
  bucketPath: string | null
  version: string | null
  /** Only ever `false` in an `equipo` session — the API never sends a client its hidden rows. */
  visibleToClient: boolean
  createdAt: string
}
interface Approval {
  id: string
  title: string
  detail: string | null
  status: string
  comment: string | null
  taskId: string | null
  documentId: string | null
  createdAt: string
}
interface Invoice {
  id: string
  folio: string | null
  concept: string
  subtotal: number
  currency: string
  status: string
  dueDate: string | null
}
type ActivityRow =
  | { id: string; eventType: 'task.completed'; payload: { title: string }; createdAt: string }
  | {
      id: string
      eventType: 'document.uploaded'
      payload: { fileName: string }
      createdAt: string
    }
  | {
      id: string
      eventType: 'approval.resolved'
      payload: { title: string; status: 'approved' | 'changes_requested' }
      createdAt: string
    }
  | {
      id: string
      eventType: 'phase.reached' | 'milestone.completed'
      payload: { nombre: string }
      createdAt: string
    }

import {
  DESK_COL,
  escDesk,
  type DeskDatos,
  type DeskObjectDef,
  type DeskObjectId,
} from '~/composables/useEscritorio'
import { serviceLineByNumber, serviceLines } from '~/config/brand'
import {
  type ClientReport,
  MODULE_KINDS,
  type ModuleKind,
  type SupportMessage,
} from '~/config/clientModules'
import { CLIENT_RESULTS_ROLES, PROJECT_MANAGER_ROLES, type TeamRole } from '~/config/workspaceNav'
import { TERMINOS_VERSION } from '~/config/terminos'
import {
  ACCOUNT_EVENTS,
  accountEventParams,
  type AccountEventRow,
  type AccountStanding,
  isAccountEvent,
} from '~/utils/collections'
import {
  currentPhase,
  nextMilestone,
  routeDate,
  routeIsFinished,
  type RoutePhase,
  routeProgress,
} from '~/utils/projectRoute'

const supabase = useSupabaseClient()
const { t } = useLocale()

type Tab =
  | 'inicio'
  | 'progreso'
  | 'entregables'
  | 'solicitudes'
  | 'reportes'
  | 'soporte'
  | 'brief'
  | 'facturacion'
  | ModuleKind
/** Sections that are one self-loading component each. */
const MODULE_TABS: readonly string[] = MODULE_KINDS
/** Section ids from before the redesign — bookmarks, desk links and old code paths. */
const TAB_ALIAS: Record<string, Tab> = {
  tareas: 'solicitudes',
  documentos: 'solicitudes',
  aprobaciones: 'solicitudes',
  ruta: 'progreso',
}
const activeTab = ref<Tab>('inicio')

// `defineExpose` must come before any top-level `await` — `loadTab` below is a hoisted
// function declaration, so forward-referencing it here is safe.
defineExpose({ activeTab, loadTab })

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
const isEquipo = computed(() => meResponse.value?.data?.role === 'equipo')
/** Only the team roles that manage projects build and move a client's route. */
const canEditRoute = computed(() => {
  const teamRole = meResponse.value?.data?.teamRole
  return !!teamRole && PROJECT_MANAGER_ROLES.includes(teamRole)
})

/** Team roles that keep a client's results up to date and answer in Soporte. */
const canEditResults = computed(() => {
  const teamRole = meResponse.value?.data?.teamRole
  return !!teamRole && CLIENT_RESULTS_ROLES.includes(teamRole)
})
/** Who is writing in Soporte: the client, a team member who may answer, or nobody. */
const supportSide = computed(() =>
  isEquipo.value ? (canEditResults.value ? 'equipo' : null) : 'cliente'
)

const loading = ref(false)
/** Only what the desk on Inicio shows of them; their sections load themselves. */
const report = ref<ClientReport | null>(null)
const supportMessages = ref<SupportMessage[]>([])
const tasks = ref<Task[]>([])
const documents = ref<DocumentRow[]>([])
const approvals = ref<Approval[]>([])
const invoices = ref<Invoice[]>([])
/** Rows this screen has a text for, plus what happens to the client's account. */
type FeedRow = ActivityRow | (AccountEventRow & { id: string; createdAt: string })
const activity = ref<FeedRow[]>([])
/** Where the account stands — drives the notice above every section. */
const standing = ref<AccountStanding | null>(null)
const phases = ref<RoutePhase[]>([])
const brief = ref<Brief | null>(null)
const changeComment = ref<Record<string, string>>({})

function withCliente(path: string) {
  return `${path}?clienteId=${props.clienteId}`
}

/** Every client section reads the same small set of rows, so one load serves them all —
 * switching sections never shows stale counts in the overview. */
async function loadWorkspace() {
  const [tk, d, a, ac, b, ph] = await Promise.all([
    $fetch<{ data: Task[] }>(withCliente('/api/tasks')),
    $fetch<{ data: DocumentRow[] }>(withCliente('/api/documents')),
    $fetch<{ data: Approval[] }>(withCliente('/api/approvals')),
    $fetch<{ data: FeedRow[] }>(withCliente('/api/activity/cliente')),
    $fetch<{ data: Brief }>(withCliente('/api/brief')),
    $fetch<{ data: RoutePhase[] }>(withCliente('/api/phases')),
  ])
  tasks.value = tk.data
  documents.value = d.data
  approvals.value = a.data
  activity.value = ac.data
  brief.value = b.data
  phases.value = ph.data
}

async function loadStanding() {
  standing.value = (
    await $fetch<{ data: AccountStanding }>(withCliente('/api/billing/standing'))
  ).data
}
async function loadActivity() {
  activity.value = (await $fetch<{ data: FeedRow[] }>(withCliente('/api/activity/cliente'))).data
}

async function loadTab(tab: string) {
  const target: Tab = TAB_ALIAS[tab] ?? (tab as Tab)
  activeTab.value = target
  loading.value = true
  try {
    if (target === 'facturacion' || target === 'inicio')
      invoices.value = (
        await $fetch<{ data: Invoice[] }>(withCliente('/api/billing/invoices'))
      ).data
    if (target !== 'facturacion') await loadWorkspace()
    if (target === 'inicio') {
      const [r, s] = await Promise.all([
        $fetch<{ data: ClientReport }>(withCliente('/api/reports')),
        $fetch<{ data: SupportMessage[] }>(withCliente('/api/support')),
      ])
      report.value = r.data
      supportMessages.value = s.data
    }
    await loadStanding()
  } finally {
    loading.value = false
  }
}

onMounted(() => loadTab('inicio'))

function onDeskNavigate(target: string) {
  void loadTab(target)
}

// --- dates -------------------------------------------------------------------------------

const today = () => new Date().toISOString().slice(0, 10)
const dayFormat = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' })
function shortDate(iso: string | null): string {
  return iso ? dayFormat.format(new Date(iso)).replace('.', '') : ''
}
const timeAgoFormat = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
function timeAgo(iso: string): string {
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (diffMin < 60) return timeAgoFormat.format(-diffMin, 'minute')
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return timeAgoFormat.format(-diffHr, 'hour')
  return timeAgoFormat.format(-Math.round(diffHr / 24), 'day')
}

// --- Solicitudes: what we need from the client --------------------------------------------
// Client tasks + approvals not tied to a task + the brief + requested files. Status is
// derived, never stored: completed, overdue (due date passed) or pending.

type RequestKind = 'archivo' | 'informacion' | 'aprobacion' | 'confirmar'
type RequestState = 'pendiente' | 'vencida' | 'completada'
interface ClientRequest {
  key: string
  kind: RequestKind
  title: string
  detail: string | null
  /** Why the team asks for it ("Para qué"). */
  reason?: string | null
  due: string | null
  state: RequestState
  taskId?: string
  anchor?: string
}

function taskKind(task: Task): RequestKind {
  const text = `${task.title} ${task.detail ?? ''}`.toLowerCase()
  if (approvals.value.some((a) => a.taskId === task.id)) return 'aprobacion'
  if (text.includes('sube') || text.includes('archivo') || text.includes('upload')) return 'archivo'
  if (text.includes('brief') || text.includes('formulario')) return 'informacion'
  if (text.includes('aprob') || text.includes('revisa')) return 'aprobacion'
  return 'confirmar'
}
const REQUEST_ICON: Record<RequestKind, string> = {
  archivo: 'subir',
  informacion: 'form',
  aprobacion: 'sello',
  confirmar: 'doc',
}
const REQUEST_ORDER: Record<RequestState, number> = { vencida: 0, pendiente: 1, completada: 2 }

const clientTasks = computed(() => tasks.value.filter((task) => task.owner === 'cliente'))

const requests = computed<ClientRequest[]>(() => {
  const list: ClientRequest[] = []
  const stateOf = (done: boolean, due: string | null): RequestState =>
    done ? 'completada' : due && due.slice(0, 10) < today() ? 'vencida' : 'pendiente'

  for (const task of clientTasks.value) {
    const kind = taskKind(task)
    const linked = approvals.value.find((a) => a.taskId === task.id)
    list.push({
      key: `t-${task.id}`,
      kind,
      title: task.title,
      detail: task.detail,
      reason: task.reason,
      due: task.dueDate,
      state: stateOf(task.status === 'done', task.dueDate),
      taskId: kind === 'confirmar' ? task.id : undefined,
      anchor:
        kind === 'aprobacion'
          ? linked
            ? `ap-${linked.id}`
            : 'sol-aprobaciones'
          : kind === 'archivo'
            ? 'sol-archivos'
            : kind === 'informacion'
              ? 'brief'
              : undefined,
    })
  }
  for (const approval of approvals.value.filter((a) => !a.taskId)) {
    list.push({
      key: `a-${approval.id}`,
      kind: 'aprobacion',
      title: t('workspace.client.solicitudes.approvePrefix', { title: approval.title }) as string,
      detail: approval.detail,
      due: null,
      state: approval.status === 'pending' ? 'pendiente' : 'completada',
      anchor: `ap-${approval.id}`,
    })
  }
  const briefCovered = clientTasks.value.some((task) => taskKind(task) === 'informacion')
  if (brief.value && !briefCovered) {
    list.push({
      key: 'brief',
      kind: 'informacion',
      title: t('workspace.client.solicitudes.briefTitle') as string,
      detail: t('workspace.client.solicitudes.briefDetail') as string,
      due: null,
      state: brief.value.status === 'submitted' ? 'completada' : 'pendiente',
      anchor: 'brief',
    })
  }
  return list.sort(
    (a, b) =>
      REQUEST_ORDER[a.state] - REQUEST_ORDER[b.state] ||
      (a.due ?? '9999').localeCompare(b.due ?? '9999')
  )
})
const openRequests = computed(() => requests.value.filter((r) => r.state !== 'completada'))
const overdueCount = computed(() => requests.value.filter((r) => r.state === 'vencida').length)
const doneRequests = computed(() => requests.value.length - openRequests.value.length)

type RequestFilter = 'abiertas' | 'vencida' | 'completada' | 'todas'
const requestFilter = ref<RequestFilter>('abiertas')
const filteredRequests = computed(() => {
  if (requestFilter.value === 'todas') return requests.value
  if (requestFilter.value === 'abiertas') return openRequests.value
  return requests.value.filter((r) => r.state === requestFilter.value)
})
const requestFilters = computed(() => [
  { id: 'abiertas' as const, count: openRequests.value.length },
  { id: 'vencida' as const, count: overdueCount.value },
  { id: 'completada' as const, count: doneRequests.value },
  { id: 'todas' as const, count: requests.value.length },
])

function stateVariant(state: RequestState): 'rojo' | 'pend' | 'hecho' {
  return state === 'vencida' ? 'rojo' : state === 'completada' ? 'hecho' : 'pend'
}

/** Jump to the exact place a request is resolved (an approval card, the upload zone, the
 * brief). Works from any section. */
async function goToRequest(request: ClientRequest) {
  if (!request.anchor) return
  if (request.anchor === 'brief') return loadTab('brief')
  if (activeTab.value !== 'solicitudes') await loadTab('solicitudes')
  await nextTick()
  const el = document.getElementById(request.anchor)
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  el.classList.remove('resalta')
  void el.offsetWidth
  el.classList.add('resalta')
}

async function completeTask(taskId: string) {
  await $fetch(`/api/tasks/${taskId}`, { method: 'PATCH', body: { status: 'done' } })
  await loadWorkspace()
}

async function approve(approval: Approval) {
  await $fetch(`/api/approvals/${approval.id}`, { method: 'PATCH', body: { status: 'approved' } })
  await loadWorkspace()
}

async function requestChanges(approval: Approval) {
  const comment = changeComment.value[approval.id]?.trim()
  if (!comment) return
  await $fetch(`/api/approvals/${approval.id}`, {
    method: 'PATCH',
    body: { status: 'changes_requested', comment },
  })
  delete changeComment.value[approval.id]
  await loadWorkspace()
}

const pendingApprovals = computed(() => approvals.value.filter((a) => a.status === 'pending'))
const resolvedApprovals = computed(() => approvals.value.filter((a) => a.status !== 'pending'))

// --- Entregables: what the team shared with the client ------------------------------------
// Internal document states are mapped to client language here, without touching the data.

type DeliverableState = 'preparacion' | 'revision' | 'aprobacion' | 'aprobado' | 'entregado'
const DELIVERABLE_VARIANT: Record<DeliverableState, 'prox' | 'curso' | 'pend' | 'hecho' | 'lima'> =
  {
    preparacion: 'prox',
    revision: 'curso',
    aprobacion: 'pend',
    aprobado: 'hecho',
    entregado: 'lima',
  }
const DELIVERABLE_ORDER: DeliverableState[] = [
  'aprobacion',
  'revision',
  'preparacion',
  'entregado',
  'aprobado',
]

function deliverableName(doc: DocumentRow): string {
  return doc.fileName ?? doc.category
}
/** The approval asked for a deliverable: the one linked to it, or — for approvals
 * created before that link existed — one titled exactly like the file. */
function approvalFor(doc: DocumentRow): Approval | null {
  return (
    approvals.value.find((a) => a.documentId === doc.id) ??
    approvals.value.find((a) => !a.documentId && a.title === deliverableName(doc)) ??
    null
  )
}
function deliverableState(doc: DocumentRow): DeliverableState {
  if (doc.status === 'requested') return 'preparacion'
  const approval = approvalFor(doc)
  if (approval?.status === 'pending') return 'aprobacion'
  if (doc.status === 'changes_requested' || approval?.status === 'changes_requested')
    return 'revision'
  if (doc.status === 'approved' || approval?.status === 'approved') return 'aprobado'
  return 'entregado'
}
const deliverables = computed(() =>
  documents.value
    .filter((doc) => doc.direction === 'team_upload')
    .map((doc) => ({
      doc,
      state: deliverableState(doc),
      approval: approvalFor(doc),
    }))
    .sort(
      (a, b) =>
        DELIVERABLE_ORDER.indexOf(a.state) - DELIVERABLE_ORDER.indexOf(b.state) ||
        b.doc.createdAt.localeCompare(a.doc.createdAt)
    )
)
const deliverableFilter = ref<'todos' | DeliverableState>('todos')
const deliverableFilters = computed(() => [
  { id: 'todos' as const, count: deliverables.value.length },
  ...DELIVERABLE_ORDER.map((id) => ({
    id,
    count: deliverables.value.filter((d) => d.state === id).length,
  })).filter((f) => f.count),
])
const deliverableGroups = computed(() => {
  const shown =
    deliverableFilter.value === 'todos'
      ? deliverables.value
      : deliverables.value.filter((d) => d.state === deliverableFilter.value)
  const groups = new Map<string, typeof shown>()
  for (const item of shown) {
    const key = item.doc.category
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups.entries()].map(([category, items]) => ({ category, items }))
})

const openError = ref('')
/** Opens the real file through a short-lived signed URL (the bucket is private). */
async function openDocument(doc: DocumentRow) {
  openError.value = ''
  if (!doc.bucketPath) return
  const { data, error } = await supabase.storage
    .from('client-files')
    .createSignedUrl(doc.bucketPath, 300)
  if (error || !data?.signedUrl) {
    openError.value = t('workspace.client.entregables.openError') as string
    return
  }
  window.open(data.signedUrl, '_blank', 'noopener')
}

// --- Actividad reciente (client-visible events only, filtered server-side) ----------------

const ACTIVITY_COLOR: Record<ActivityRow['eventType'], (row: ActivityRow) => string> = {
  'task.completed': () => serviceLines.ia,
  'document.uploaded': () => serviceLines.desarrollo,
  'approval.resolved': (row) =>
    row.eventType === 'approval.resolved' && row.payload.status === 'approved'
      ? serviceLines.automatizacion
      : serviceLines.estrategia,
  'phase.reached': () => routeColor.value,
  'milestone.completed': () => routeColor.value,
}
function activityText(row: ActivityRow): string {
  // `ActivityFeed` renders with v-html, so every value coming from the database is escaped.
  switch (row.eventType) {
    case 'task.completed':
      return t('workspace.client.actividad.taskCompleted', {
        title: escDesk(row.payload.title),
      }) as string
    case 'document.uploaded':
      return t('workspace.client.actividad.documentUploaded', {
        fileName: escDesk(row.payload.fileName),
      }) as string
    case 'approval.resolved':
      return t(
        row.payload.status === 'approved'
          ? 'workspace.client.actividad.approvalApproved'
          : 'workspace.client.actividad.approvalChanges',
        { title: escDesk(row.payload.title) }
      ) as string
    case 'phase.reached':
      return t('workspace.client.actividad.phaseReached', {
        nombre: escDesk(row.payload.nombre),
      }) as string
    case 'milestone.completed':
      return t('workspace.client.actividad.milestoneCompleted', {
        nombre: escDesk(row.payload.nombre),
      }) as string
  }
}
const activityItems = computed(() =>
  activity.value.flatMap((row) => {
    if (isAccountEvent(row)) {
      const def = ACCOUNT_EVENTS[row.eventType]
      return [
        {
          color: serviceLines[def.line],
          text: t(
            `workspace.client.actividad.${def.key}`,
            accountEventParams(row, escDesk)
          ) as string,
          time: timeAgo(row.createdAt),
        },
      ]
    }
    if (!(row.eventType in ACTIVITY_COLOR)) return []
    return [
      {
        color: ACTIVITY_COLOR[row.eventType](row),
        text: activityText(row),
        time: timeAgo(row.createdAt),
      },
    ]
  })
)

// --- equipo-only: create controls, reusing the already-built equipo-only endpoints ---

const newTask = reactive({ title: '', reason: '', owner: 'cliente' as 'cliente' | 'equipo' })
async function createTask() {
  if (!newTask.title.trim()) return
  await $fetch('/api/tasks', {
    method: 'POST',
    body: {
      clienteId: props.clienteId,
      owner: newTask.owner,
      title: newTask.title,
      reason: newTask.reason.trim() || undefined,
    },
  })
  newTask.title = ''
  newTask.reason = ''
  await loadWorkspace()
}

const newApproval = reactive({ title: '', detail: '', documentId: '' })
/** Files the client can open and that have no approval asked for them yet. */
const approvableDeliverables = computed(() =>
  deliverables.value.filter(
    (d) => d.doc.visibleToClient && d.doc.status !== 'requested' && !d.approval
  )
)
async function createApproval() {
  const doc = documents.value.find((d) => d.id === newApproval.documentId)
  // Asking approval for a file needs no title of its own: the file's name is the title.
  const title = newApproval.title.trim() || (doc ? deliverableName(doc) : '')
  if (!title) return
  await $fetch('/api/approvals', {
    method: 'POST',
    body: {
      clienteId: props.clienteId,
      title,
      detail: newApproval.detail || undefined,
      documentId: doc?.id,
    },
  })
  newApproval.title = ''
  newApproval.detail = ''
  newApproval.documentId = ''
  await loadWorkspace()
}

const newDocRequest = reactive({ category: '' })
async function requestDocument() {
  if (!newDocRequest.category.trim()) return
  await $fetch('/api/documents', {
    method: 'POST',
    body: {
      clienteId: props.clienteId,
      direction: 'client_upload',
      category: newDocRequest.category,
    },
  })
  newDocRequest.category = ''
  await loadWorkspace()
}

// --- uploads: the client's files (Solicitudes) and, for equipo, deliverables (Entregables) ---

const uploadCategory = ref('general')
const deliverableCategory = ref('entregables')
const uploading = ref(false)
const dragOver = ref(false)

async function uploadOneFile(
  file: File,
  direction: 'client_upload' | 'team_upload' = 'client_upload'
) {
  uploading.value = true
  try {
    const raw = direction === 'team_upload' ? deliverableCategory.value : uploadCategory.value
    const category = raw.trim() || 'general'
    // The key gets plain versions of the folder and the name (the bucket refuses
    // accents); the real ones stay in the file's row.
    const path = `${props.clienteId}/${direction}/${storageSafeName(category)}/${Date.now()}-${storageSafeName(file.name)}`
    const { error } = await supabase.storage.from('client-files').upload(path, file)
    if (error) throw error
    await $fetch('/api/documents', {
      method: 'POST',
      body: {
        clienteId: props.clienteId,
        direction,
        category,
        bucketPath: path,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      },
    })
    await loadWorkspace()
  } finally {
    uploading.value = false
  }
}

async function uploadFile(event: Event, direction?: 'client_upload' | 'team_upload') {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  await uploadOneFile(file, direction)
  input.value = ''
}

async function onDrop(event: DragEvent) {
  dragOver.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) await uploadOneFile(file)
}

const requestedFiles = computed(() =>
  documents.value.filter((d) => d.direction === 'client_upload')
)
function clientFileVariant(status: string): 'curso' | 'rojo' | 'pend' | 'hecho' {
  if (status === 'approved') return 'hecho'
  if (status === 'changes_requested') return 'rojo'
  if (status === 'requested') return 'pend'
  return 'curso'
}

function goToApproval(id: string) {
  void goToRequest({
    key: id,
    kind: 'aprobacion',
    title: '',
    detail: null,
    due: null,
    state: 'pendiente',
    anchor: `ap-${id}`,
  })
}

// --- billing: IVA is computed client-side from the already-fetched subtotal, same as the
// mock — there's no `personType`/retención data on this fetch shape, so that line is omitted ---

const IVA_RATE = 0.16
function invoiceBreakdown(invoice: Invoice) {
  const iva = Math.round(invoice.subtotal * IVA_RATE)
  return { iva, total: invoice.subtotal + iva }
}
function mxn(cents: number, currency: string) {
  return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`
}
function invoiceVariant(status: string): 'curso' | 'rojo' | 'pend' {
  if (status === 'paid') return 'curso'
  if (status === 'void' || status === 'uncollectible') return 'rojo'
  return 'pend'
}

// --- Inicio: the illustrated desk (DeskScene) — adapts the mock's deskCliente() data
// mapping to this app's 5 real sections (no roadmap/entregables/reportes/soporte schema
// exists, so those mock-only objects are repointed to the nearest real section) ---

const doneTasks = computed(() => tasks.value.filter((t) => t.status === 'done').length)
/** Milestones done along the project route; until a route has milestones, tasks
 * done — the measure the portal used before routes existed. */
const projectPercent = computed(
  () =>
    routeProgress(phases.value) ??
    (tasks.value.length ? Math.round((doneTasks.value / tasks.value.length) * 100) : 0)
)
/** The team edited the route: show it, and refresh the history, which a route
 * change can add to ("Tu proyecto llegó a la estación …"). */
async function onRouteChanged(next: RoutePhase[]) {
  phases.value = next
  await loadActivity()
}
const routeColor = computed(() => serviceLines[serviceLineByNumber[props.linea ?? 3] ?? 'ia'])
const routeCurrent = computed(() =>
  routeIsFinished(phases.value)
    ? (t('workspace.client.ruta.finished') as string)
    : (currentPhase(phases.value)?.nombre ?? '')
)
const routeNext = computed(() => nextMilestone(phases.value))
// Only the client's own open tasks are listed by name — team tasks reach a client session
// only as an anonymous progress signal (see `server/api/tasks/index.get.ts`).
const pendingTasks = computed(() => clientTasks.value.filter((task) => task.status !== 'done'))
const pendingDocs = computed(() =>
  documents.value.filter((d) => d.direction === 'client_upload' && d.status === 'requested')
)
const nextInvoice = computed(() => invoices.value.find((i) => i.status !== 'paid'))

const deskDatos = computed<DeskDatos>(() => ({
  quien: t('workspace.client.quien') as string,
  pct: projectPercent.value,
  proyecto: t('workspace.client.proyecto') as string,
  pantallaLabel: t('workspace.client.pantallaLabel') as string,
  pie: pendingTasks.value[0]
    ? (t('workspace.client.pieNext', { title: pendingTasks.value[0].title }) as string)
    : (t('workspace.client.pieNone') as string),
  lineaCol: DESK_COL[2]!,
  notas: pendingApprovals.value.length,
  bolsas: brief.value?.status === 'submitted' ? 4 : 1,
  cuaderno: pendingTasks.value.length,
  cuadernoLabel: t('workspace.client.cuadernoLabel') as string,
  carpeta: pendingDocs.value.length,
  carpetaLabel: t('workspace.client.carpetaLabel') as string,
  telefono: supportMessages.value.filter((m) => m.author === 'equipo').length || '',
  tazaLabel: t('workspace.client.tazaLabel') as string,
  camara: t('workspace.client.camara') as string,
}))

const deskObjects = computed<Partial<Record<DeskObjectId, DeskObjectDef>>>(() => {
  const dk = (path: string, params?: Record<string, string | number>) =>
    t(`workspace.client.deskObjects.${path}`, params) as string
  return {
    laptop: {
      n: 1,
      nombre: dk('laptop.nombre'),
      dark: true,
      body: `<span class="label suave">${dk('laptop.label')}</span><h3>${projectPercent.value}%</h3><p class="suave">${dk('laptop.stats', { done: doneTasks.value, total: tasks.value.length })}</p>`,
      actions: [{ label: dk('laptop.action'), target: 'solicitudes', primary: true }],
    },
    corcho: {
      n: 6,
      nombre: dk('corcho.nombre'),
      body: pendingApprovals.value.length
        ? `<span class="label suave">${dk('corcho.label')}</span><h3>${dk('corcho.pending', { n: pendingApprovals.value.length })}</h3><div class="dk-notas">${pendingApprovals.value
            .map(
              (a) =>
                `<div class="dk-nota" style="--c:var(--ws-lima)"><span class="label">${dk('corcho.notaLabel')}</span><b>${escDesk(a.title)}</b></div>`
            )
            .join('')}</div>`
        : `<span class="label suave">${dk('corcho.label')}</span><h3>${dk('corcho.allDone')}</h3>`,
      actions: [{ label: dk('corcho.action'), target: 'solicitudes', primary: true }],
    },
    cuaderno: {
      n: 1,
      nombre: dk('cuaderno.nombre'),
      body: pendingTasks.value.length
        ? `<span class="label suave">${dk('cuaderno.label')}</span><h3>${dk('cuaderno.pending', { n: pendingTasks.value.length })}</h3><div class="dk-lista">${pendingTasks.value
            .slice(0, 5)
            .map((task) => `<div><div><b>${escDesk(task.title)}</b></div></div>`)
            .join('')}</div>`
        : `<span class="label suave">${dk('cuaderno.label')}</span><h3>${dk('cuaderno.allDone')}</h3>`,
      actions: [{ label: dk('cuaderno.action'), target: 'solicitudes', primary: true }],
    },
    carpeta: {
      n: 4,
      nombre: dk('carpeta.nombre'),
      body: pendingDocs.value.length
        ? `<span class="label suave">${dk('carpeta.labelPending')}</span><h3>${dk('carpeta.pending', { n: pendingDocs.value.length })}</h3>`
        : `<span class="label suave">${dk('carpeta.labelDefault')}</span><h3>${dk('carpeta.allSent')}</h3>`,
      actions: [{ label: dk('carpeta.action'), target: 'solicitudes', primary: true }],
    },
    repisa: {
      n: 3,
      nombre: dk('repisa.nombre'),
      body: `<span class="label suave">${dk('repisa.label')}</span><h3>${brief.value?.status === 'submitted' ? dk('repisa.submitted') : dk('repisa.pending')}</h3>`,
      actions: [{ label: dk('repisa.action'), target: 'brief', primary: true }],
    },
    taza: {
      n: 3,
      nombre: dk('taza.nombre'),
      body: nextInvoice.value
        ? `<span class="label suave">${dk('taza.label')}</span><h3>${nextInvoice.value.concept}</h3><p class="suave">${mxn(invoiceBreakdown(nextInvoice.value).total, nextInvoice.value.currency)}</p>`
        : `<span class="label suave">${dk('taza.label')}</span><h3>${dk('taza.current')}</h3>`,
      actions: [{ label: dk('taza.action'), target: 'facturacion', primary: true }],
    },
    telefono: {
      n: 5,
      nombre: dk('telefono.nombre'),
      body: `<span class="label suave">${dk('telefono.label')}</span><h3>${dk('telefono.title')}</h3><div class="dk-lista">${
        supportMessages.value
          .slice(-3)
          .map(
            (m) =>
              `<div><div><b>${escDesk(m.body)}</b><small>${escDesk(m.authorName)}</small></div></div>`
          )
          .join('') || `<p class="suave">${dk('telefono.none')}</p>`
      }</div>`,
      actions: [{ label: dk('telefono.action'), target: 'soporte', primary: true }],
    },
    camara: {
      n: 2,
      nombre: dk('camara.nombre'),
      body: `<span class="label suave">${dk('camara.label')}</span><h3>${dk('camara.title')}</h3><div class="dk-kpis">${
        (report.value?.kpis ?? [])
          .slice(0, 3)
          .map(
            (k) =>
              `<div><b>${escDesk(k.valor)}</b><span>${escDesk(k.nombre)}</span><small>${escDesk(k.delta ?? '')}</small></div>`
          )
          .join('') || `<p class="suave">${dk('camara.none')}</p>`
      }</div>`,
      actions: [{ label: dk('camara.action'), target: 'reportes', primary: true }],
    },
  }
})
</script>

<template>
  <div class="workspace-body">
    <AccountNotice
      :standing="standing"
      @pagos="loadTab('facturacion')"
    />
    <section
      v-if="loading"
      class="estado"
    >
      {{ t('workspace.common.loading') }}
    </section>

    <!-- ============ INICIO ============ -->
    <section
      v-else-if="activeTab === 'inicio'"
      class="panel panel--ancho"
    >
      <PageHeader
        :title="t('workspace.client.inicio.title') as string"
        :description="
          (openRequests.length
            ? t('workspace.client.inicio.summaryPending', {
                pct: projectPercent,
                n: openRequests.length,
              })
            : t('workspace.client.inicio.summaryClear', { pct: projectPercent })) as string
        "
      />

      <div class="ov-top">
        <BaseCard
          dark
          class="ov-estado"
        >
          <span class="label suave-osc">{{ t('workspace.client.inicio.statusLabel') }}</span>
          <div class="ov-pct">
            <span class="pct">{{ projectPercent }}%</span>
            <span class="suave-osc">{{ t('workspace.client.inicio.progressLabel') }}</span>
          </div>
          <ProgressBar
            :percent="projectPercent"
            color="var(--ws-lima)"
            class="barra-osc"
          />
          <dl
            v-if="phases.length"
            class="ov-dl"
          >
            <div>
              <dt>{{ t('workspace.client.ruta.currentLabel') }}</dt>
              <dd>{{ routeCurrent }}</dd>
            </div>
            <div>
              <dt>{{ t('workspace.client.ruta.nextLabel') }}</dt>
              <dd>
                <template v-if="routeNext">
                  {{ routeNext.nombre
                  }}<template v-if="routeNext.fecha"> · {{ routeDate(routeNext.fecha) }}</template>
                </template>
                <template v-else>{{ t('workspace.client.ruta.nextNone') }}</template>
              </dd>
            </div>
          </dl>
          <dl
            v-else
            class="ov-dl"
          >
            <div>
              <dt>{{ t('workspace.client.inicio.nextLabel') }}</dt>
              <dd>
                {{ openRequests[0]?.title ?? t('workspace.client.inicio.nextNone') }}
              </dd>
            </div>
            <div>
              <dt>{{ t('workspace.client.inicio.deliveredLabel') }}</dt>
              <dd>
                {{
                  t('workspace.client.inicio.deliveredCount', {
                    n: deliverables.filter((d) => d.state !== 'preparacion').length,
                  })
                }}
              </dd>
            </div>
          </dl>
        </BaseCard>

        <BaseCard class="ov-acc">
          <div class="t-head">
            <h2>{{ t('workspace.client.solicitudes.needTitle') }}</h2>
            <StatusChip :variant="openRequests.length ? (overdueCount ? 'rojo' : 'pend') : 'curso'">
              {{
                openRequests.length
                  ? t('workspace.client.solicitudes.toDo', { n: openRequests.length })
                  : t('workspace.client.solicitudes.upToDate')
              }}
            </StatusChip>
          </div>
          <p
            v-if="!openRequests.length"
            class="vacio"
          >
            {{ t('workspace.client.solicitudes.emptyOpen') }}
          </p>
          <div class="sols">
            <div
              v-for="req in openRequests.slice(0, 4)"
              :key="req.key"
              class="sol"
              :class="req.state"
            >
              <span class="ic"><BaseIcon :name="REQUEST_ICON[req.kind]" /></span>
              <div class="sol-txt">
                <span class="sol-tipo">{{
                  t(`workspace.client.solicitudes.kind.${req.kind}`)
                }}</span>
                <b>{{ req.title }}</b>
                <p v-if="req.detail">
                  <span class="k">{{ t('workspace.client.solicitudes.whatLabel') }}</span
                  >{{ req.detail }}
                </p>
                <p v-if="req.reason">
                  <span class="k">{{ t('workspace.client.solicitudes.whyLabel') }}</span
                  >{{ req.reason }}
                </p>
              </div>
              <div class="der">
                <StatusChip :variant="stateVariant(req.state)">{{
                  t(`workspace.client.solicitudes.state.${req.state}`)
                }}</StatusChip>
                <span
                  v-if="req.due"
                  class="dato"
                  >{{
                    t(
                      req.state === 'vencida'
                        ? 'workspace.client.solicitudes.dueOverdue'
                        : 'workspace.client.solicitudes.dueBy',
                      { date: shortDate(req.due) }
                    )
                  }}</span
                >
                <button
                  v-if="req.taskId"
                  type="button"
                  class="btn-mini prim"
                  @click="completeTask(req.taskId)"
                >
                  {{ t('workspace.client.solicitudes.markDone') }}
                </button>
                <button
                  v-else-if="req.anchor"
                  type="button"
                  class="btn-mini prim"
                  @click="goToRequest(req)"
                >
                  {{ t(`workspace.client.solicitudes.action.${req.kind}`) }}
                </button>
              </div>
            </div>
          </div>
          <div class="t-head ov-pie">
            <span class="suave">{{
              doneRequests ? t('workspace.client.solicitudes.doneCount', { n: doneRequests }) : ''
            }}</span>
            <button
              type="button"
              class="btn-link"
              @click="loadTab('solicitudes')"
            >
              {{ t('workspace.client.solicitudes.seeAll') }}
            </button>
          </div>
        </BaseCard>
      </div>

      <BaseCard v-if="phases.length">
        <div class="t-head">
          <h2>{{ t('workspace.client.ruta.stationsTitle') }}</h2>
          <button
            type="button"
            class="btn-link"
            @click="loadTab('progreso')"
          >
            {{ t('workspace.client.ruta.seeDetail') }}
          </button>
        </div>
        <RouteStations
          :phases="phases"
          :color="routeColor"
        />
      </BaseCard>

      <div class="grid-2">
        <BaseCard>
          <div class="t-head">
            <h2>{{ t('workspace.client.entregables.title') }}</h2>
            <button
              type="button"
              class="btn-link"
              @click="loadTab('entregables')"
            >
              {{ t('workspace.client.entregables.seeAll', { n: deliverables.length }) }}
            </button>
          </div>
          <p
            v-if="!deliverables.length"
            class="vacio"
          >
            {{ t('workspace.client.entregables.empty') }}
          </p>
          <div
            v-for="item in deliverables.slice(0, 4)"
            :key="item.doc.id"
            class="fila"
          >
            <div class="fila-txt">
              <b>{{ deliverableName(item.doc) }}</b>
              <small
                >{{ item.doc.category }} ·
                {{
                  t('workspace.client.entregables.updated', { date: shortDate(item.doc.createdAt) })
                }}</small
              >
            </div>
            <span class="fila-der">
              <StatusChip
                v-if="!item.doc.visibleToClient"
                variant="rojo"
                >{{ t('workspace.client.entregables.teamOnly') }}</StatusChip
              >
              <StatusChip
                v-else
                :variant="DELIVERABLE_VARIANT[item.state]"
                >{{ t(`workspace.client.entregables.state.${item.state}`) }}</StatusChip
              >
              <button
                v-if="item.state === 'aprobacion' && item.approval"
                type="button"
                class="btn-mini prim"
                @click="goToApproval(item.approval.id)"
              >
                {{ t('workspace.client.entregables.review') }}
              </button>
              <button
                v-else-if="item.doc.bucketPath"
                type="button"
                class="btn-mini"
                @click="openDocument(item.doc)"
              >
                {{ t('workspace.client.entregables.open') }}
              </button>
            </span>
          </div>
        </BaseCard>

        <BaseCard>
          <div class="t-head">
            <h2>{{ t('workspace.client.actividad.title') }}</h2>
          </div>
          <p
            v-if="!activityItems.length"
            class="vacio"
          >
            {{ t('workspace.client.actividad.empty') }}
          </p>
          <ActivityFeed
            v-else
            :items="activityItems.slice(0, 6)"
          />
        </BaseCard>
      </div>
      <p
        v-if="openError"
        class="error"
        role="alert"
      >
        {{ openError }}
      </p>

      <DeskScene
        :subtitle="t('workspace.client.inicio.deskSubtitle') as string"
        :datos="deskDatos"
        :objects="deskObjects"
        @navigate="onDeskNavigate"
      />
    </section>

    <!-- ============ PROGRESO DEL PROYECTO ============ -->
    <section
      v-else-if="activeTab === 'progreso'"
      class="panel panel--ancho"
    >
      <ProjectRoute
        :phases="phases"
        :cliente-id="clienteId"
        :percent="projectPercent"
        :color="routeColor"
        :activity-items="activityItems"
        :editable="canEditRoute"
        @update:phases="onRouteChanged"
      />
    </section>

    <!-- ============ ENTREGABLES ============ -->
    <section
      v-else-if="activeTab === 'entregables'"
      class="panel panel--ancho"
    >
      <PageHeader
        :title="t('workspace.client.entregables.title') as string"
        :description="t('workspace.client.entregables.description') as string"
      />
      <div
        v-if="deliverables.length > 1"
        class="filtros"
        role="group"
        :aria-label="t('workspace.client.entregables.filterLabel') as string"
      >
        <button
          v-for="f in deliverableFilters"
          :key="f.id"
          type="button"
          :aria-pressed="deliverableFilter === f.id"
          @click="deliverableFilter = f.id"
        >
          {{
            f.id === 'todos'
              ? t('workspace.client.entregables.all')
              : t(`workspace.client.entregables.state.${f.id}`)
          }}
          <span class="num">{{ f.count }}</span>
        </button>
      </div>
      <p
        v-if="!deliverables.length"
        class="vacio"
      >
        {{ t('workspace.client.entregables.empty') }}
      </p>
      <p
        v-if="openError"
        class="error"
        role="alert"
      >
        {{ openError }}
      </p>
      <div
        v-for="group in deliverableGroups"
        :key="group.category"
        class="grupo"
      >
        <h2 class="sub-sec">{{ group.category }}</h2>
        <div class="cards">
          <BaseCard
            v-for="item in group.items"
            :key="item.doc.id"
          >
            <div class="portada-doc">
              <svg
                viewBox="0 0 200 125"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <path
                  d="M-10 110 H80 L130 60 H220"
                  fill="none"
                  stroke="var(--ws-ink)"
                  stroke-width="9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <circle
                  cx="130"
                  cy="60"
                  r="6"
                  fill="var(--ws-paper)"
                  stroke="var(--ws-ink)"
                  stroke-width="3"
                />
              </svg>
              <span>{{ item.doc.category }}</span>
            </div>
            <div class="t-head">
              <h3 class="ent-n">{{ deliverableName(item.doc) }}</h3>
              <StatusChip
                v-if="!item.doc.visibleToClient"
                variant="rojo"
                >{{ t('workspace.client.entregables.teamOnly') }}</StatusChip
              >
              <StatusChip
                v-else
                :variant="DELIVERABLE_VARIANT[item.state]"
                >{{ t(`workspace.client.entregables.state.${item.state}`) }}</StatusChip
              >
            </div>
            <p
              v-if="item.approval?.detail"
              class="suave"
            >
              {{ item.approval.detail }}
            </p>
            <div class="t-head">
              <span class="dato suave">
                {{
                  item.state === 'preparacion'
                    ? t('workspace.client.entregables.inPreparation')
                    : t('workspace.client.entregables.updated', {
                        date: shortDate(item.doc.createdAt),
                      })
                }}<template v-if="item.doc.version"> · {{ item.doc.version }}</template>
              </span>
              <button
                v-if="item.state === 'aprobacion' && item.approval"
                type="button"
                class="btn-mini prim"
                @click="goToApproval(item.approval.id)"
              >
                {{ t('workspace.client.entregables.review') }}
              </button>
              <button
                v-else-if="item.doc.bucketPath"
                type="button"
                class="btn-mini"
                @click="openDocument(item.doc)"
              >
                <BaseIcon
                  name="ojo"
                  :size="16"
                />
                {{ t('workspace.client.entregables.open') }}
              </button>
            </div>
          </BaseCard>
        </div>
      </div>

      <BaseCard v-if="isEquipo">
        <div class="t-head">
          <h2>{{ t('workspace.client.entregables.teamUploadTitle') }}</h2>
        </div>
        <p class="suave">{{ t('workspace.client.entregables.teamUploadHelp') }}</p>
        <div class="mini-form">
          <label for="cat-entregable">{{ t('workspace.client.documentos.categoryLabel') }}</label>
          <input
            id="cat-entregable"
            v-model="deliverableCategory"
            type="text"
            class="input-mini"
          />
          <label class="btn-mini file-btn">
            {{ t('workspace.client.entregables.teamUploadButton') }}
            <input
              type="file"
              class="sr"
              :disabled="uploading"
              @change="uploadFile($event, 'team_upload')"
            />
          </label>
        </div>
      </BaseCard>
    </section>

    <!-- ============ SOLICITUDES Y APROBACIONES ============ -->
    <section
      v-else-if="activeTab === 'solicitudes'"
      class="panel panel--ancho"
    >
      <PageHeader
        :title="t('workspace.client.solicitudes.title') as string"
        :description="
          (openRequests.length
            ? t('workspace.client.solicitudes.descriptionPending', { n: openRequests.length })
            : t('workspace.client.solicitudes.descriptionClear')) as string
        "
      />

      <BaseCard>
        <div class="t-head">
          <h2>{{ t('workspace.client.solicitudes.needTitle') }}</h2>
          <div
            class="filtros"
            role="group"
            :aria-label="t('workspace.client.solicitudes.filterLabel') as string"
          >
            <button
              v-for="f in requestFilters"
              :key="f.id"
              type="button"
              :aria-pressed="requestFilter === f.id"
              @click="requestFilter = f.id"
            >
              {{ t(`workspace.client.solicitudes.filter.${f.id}`) }}
              <span class="num">{{ f.count }}</span>
            </button>
          </div>
        </div>
        <p
          v-if="!filteredRequests.length"
          class="vacio"
        >
          {{ t(`workspace.client.solicitudes.empty.${requestFilter}`) }}
        </p>
        <div class="sols">
          <div
            v-for="req in filteredRequests"
            :key="req.key"
            class="sol"
            :class="req.state"
          >
            <span class="ic"><BaseIcon :name="REQUEST_ICON[req.kind]" /></span>
            <div class="sol-txt">
              <span class="sol-tipo">{{ t(`workspace.client.solicitudes.kind.${req.kind}`) }}</span>
              <b>{{ req.title }}</b>
              <p v-if="req.detail">
                <span class="k">{{ t('workspace.client.solicitudes.whatLabel') }}</span
                >{{ req.detail }}
              </p>
              <p v-if="req.reason">
                <span class="k">{{ t('workspace.client.solicitudes.whyLabel') }}</span
                >{{ req.reason }}
              </p>
            </div>
            <div class="der">
              <StatusChip :variant="stateVariant(req.state)">{{
                t(`workspace.client.solicitudes.state.${req.state}`)
              }}</StatusChip>
              <span
                v-if="req.due"
                class="dato"
                >{{
                  t(
                    req.state === 'vencida'
                      ? 'workspace.client.solicitudes.dueOverdue'
                      : 'workspace.client.solicitudes.dueBy',
                    { date: shortDate(req.due) }
                  )
                }}</span
              >
              <template v-if="req.state !== 'completada'">
                <button
                  v-if="req.taskId"
                  type="button"
                  class="btn-mini prim"
                  @click="completeTask(req.taskId)"
                >
                  {{ t('workspace.client.solicitudes.markDone') }}
                </button>
                <button
                  v-else-if="req.anchor"
                  type="button"
                  class="btn-mini prim"
                  @click="goToRequest(req)"
                >
                  {{ t(`workspace.client.solicitudes.action.${req.kind}`) }}
                </button>
              </template>
            </div>
          </div>
        </div>
      </BaseCard>

      <BaseCard id="sol-aprobaciones">
        <div class="t-head">
          <h2>{{ t('workspace.client.aprobaciones.title') }}</h2>
          <StatusChip :variant="pendingApprovals.length ? 'pend' : 'curso'">
            {{
              pendingApprovals.length
                ? t('workspace.client.aprobaciones.toReview', { n: pendingApprovals.length })
                : t('workspace.client.aprobaciones.noneToReview')
            }}
          </StatusChip>
        </div>
        <p class="suave">{{ t('workspace.client.aprobaciones.description') }}</p>
        <div
          v-if="pendingApprovals.length"
          class="cards"
        >
          <BaseCard
            v-for="approval in pendingApprovals"
            :id="`ap-${approval.id}`"
            :key="approval.id"
          >
            <div class="portada-doc">
              <svg
                viewBox="0 0 200 125"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <path
                  d="M-10 40 H120 L170 90 V140"
                  fill="none"
                  stroke="var(--ws-ink)"
                  stroke-width="9"
                  stroke-linecap="round"
                />
                <circle
                  cx="120"
                  cy="40"
                  r="6"
                  fill="var(--ws-paper)"
                  stroke="var(--ws-ink)"
                  stroke-width="3"
                />
              </svg>
              <span>{{ t('workspace.client.aprobaciones.cover') }}</span>
            </div>
            <div class="t-head">
              <h3 class="ent-n">{{ approval.title }}</h3>
              <StatusChip variant="pend">{{
                t('workspace.client.entregables.state.aprobacion')
              }}</StatusChip>
            </div>
            <p
              v-if="approval.detail"
              class="suave"
            >
              {{ approval.detail }}
            </p>
            <div class="acciones">
              <button
                type="button"
                class="btn-mini prim"
                @click="approve(approval)"
              >
                {{ t('workspace.client.aprobaciones.approve') }}
              </button>
              <input
                v-model="changeComment[approval.id]"
                type="text"
                :aria-label="t('workspace.client.aprobaciones.changeCommentPlaceholder') as string"
                :placeholder="t('workspace.client.aprobaciones.changeCommentPlaceholder') as string"
                class="input-mini"
              />
              <button
                type="button"
                class="btn-mini"
                @click="requestChanges(approval)"
              >
                {{ t('workspace.client.aprobaciones.requestChanges') }}
              </button>
            </div>
          </BaseCard>
        </div>
        <template v-if="resolvedApprovals.length">
          <h3 class="sub-sec">{{ t('workspace.client.aprobaciones.decisions') }}</h3>
          <div
            v-for="approval in resolvedApprovals"
            :key="approval.id"
            class="fila"
          >
            <div class="fila-txt">
              <b>{{ approval.title }}</b>
              <small v-if="approval.status === 'changes_requested'"
                >{{ t('workspace.client.aprobaciones.commentLabel') }} {{ approval.comment }}</small
              >
              <small v-else-if="approval.detail">{{ approval.detail }}</small>
            </div>
            <StatusChip :variant="approval.status === 'approved' ? 'hecho' : 'rojo'">{{
              approval.status === 'approved'
                ? t('workspace.client.entregables.state.aprobado')
                : t('workspace.client.aprobaciones.changesRequested')
            }}</StatusChip>
          </div>
        </template>
        <p
          v-if="!pendingApprovals.length && !resolvedApprovals.length"
          class="vacio"
        >
          {{ t('workspace.client.aprobaciones.noneYet') }}
        </p>
        <form
          v-if="isEquipo"
          class="mini-form"
          @submit.prevent="createApproval"
        >
          <input
            v-model="newApproval.title"
            type="text"
            :placeholder="t('workspace.client.aprobaciones.newTitlePlaceholder') as string"
            class="input-mini"
          />
          <input
            v-model="newApproval.detail"
            type="text"
            :placeholder="t('workspace.client.aprobaciones.newDetailPlaceholder') as string"
            class="input-mini"
          />
          <select
            v-if="approvableDeliverables.length"
            v-model="newApproval.documentId"
            class="input-mini"
            :aria-label="t('workspace.client.aprobaciones.aboutFile') as string"
          >
            <option value="">{{ t('workspace.client.aprobaciones.aboutNoFile') }}</option>
            <option
              v-for="item in approvableDeliverables"
              :key="item.doc.id"
              :value="item.doc.id"
            >
              {{ deliverableName(item.doc) }}
            </option>
          </select>
          <button
            type="submit"
            class="btn-mini"
          >
            {{ t('workspace.client.aprobaciones.addButton') }}
          </button>
        </form>
      </BaseCard>

      <BaseCard id="sol-archivos">
        <div class="t-head">
          <h2>{{ t('workspace.client.documentos.title') }}</h2>
        </div>
        <label
          for="archivos"
          class="drop"
          :class="{ sobre: dragOver }"
          @dragenter.prevent="dragOver = true"
          @dragover.prevent="dragOver = true"
          @dragleave.prevent="dragOver = false"
          @drop.prevent="onDrop"
        >
          <span class="bigic">
            <BaseIcon
              name="subir"
              :size="22"
            />
          </span>
          <b>{{ t('workspace.client.documentos.dropTitle') }}</b>
          <span class="suave">{{ t('workspace.client.documentos.dropHelp') }}</span>
          <span class="formatos">
            <span>PDF</span><span>AI</span><span>PNG</span><span>JPG</span><span>DOCX</span
            ><span>XLSX</span><span>MP4</span>
          </span>
          <input
            id="archivos"
            type="file"
            class="sr"
            :disabled="uploading"
            @change="uploadFile"
          />
        </label>
        <div class="mini-form">
          <label for="cat-upload">{{ t('workspace.client.documentos.categoryLabel') }}</label>
          <input
            id="cat-upload"
            v-model="uploadCategory"
            type="text"
            class="input-mini"
          />
        </div>
        <h3 class="sub-sec">{{ t('workspace.client.documentos.yourDocs') }}</h3>
        <p
          v-if="!requestedFiles.length"
          class="vacio"
        >
          {{ t('workspace.client.documentos.noneYet') }}
        </p>
        <div
          v-for="doc in requestedFiles"
          :key="doc.id"
          class="fila"
        >
          <div class="fila-txt archivo-nombre">
            <BaseIcon
              name="doc"
              :size="16"
            />
            <span>
              <b>{{ doc.fileName ?? doc.category }}</b>
              <small>{{
                doc.status === 'requested'
                  ? t('workspace.client.documentos.notReceived')
                  : t('workspace.client.documentos.receivedOn', { date: shortDate(doc.createdAt) })
              }}</small>
            </span>
          </div>
          <StatusChip :variant="clientFileVariant(doc.status)">{{
            t(`workspace.client.documentos.state.${doc.status}`)
          }}</StatusChip>
        </div>
        <form
          v-if="isEquipo"
          class="mini-form"
          @submit.prevent="requestDocument"
        >
          <input
            v-model="newDocRequest.category"
            type="text"
            :placeholder="t('workspace.client.documentos.requestPlaceholder') as string"
            class="input-mini"
          />
          <button
            type="submit"
            class="btn-mini"
          >
            {{ t('workspace.client.documentos.requestButton') }}
          </button>
        </form>
      </BaseCard>

      <BaseCard v-if="isEquipo">
        <div class="t-head">
          <h2>{{ t('workspace.client.tareas.teamCreateTitle') }}</h2>
        </div>
        <form
          class="mini-form"
          @submit.prevent="createTask"
        >
          <input
            v-model="newTask.title"
            type="text"
            :placeholder="t('workspace.client.tareas.newTaskPlaceholder') as string"
            class="input-mini"
          />
          <input
            v-model="newTask.reason"
            type="text"
            :placeholder="t('workspace.client.tareas.newReasonPlaceholder') as string"
            class="input-mini"
          />
          <select
            v-model="newTask.owner"
            class="input-mini"
          >
            <option value="cliente">{{ t('workspace.client.tareas.optionCliente') }}</option>
            <option value="equipo">{{ t('workspace.client.tareas.optionEquipo') }}</option>
          </select>
          <button
            type="submit"
            class="btn-mini"
          >
            {{ t('workspace.client.tareas.addTask') }}
          </button>
        </form>
      </BaseCard>
    </section>

    <section
      v-else-if="activeTab === 'reportes'"
      class="panel panel--ancho"
    >
      <PageHeader
        :title="t('workspace.client.reportes.title') as string"
        :description="t('workspace.client.reportes.description') as string"
      />
      <ClientReports
        :cliente-id="clienteId"
        :editable="canEditResults"
      />
    </section>

    <section
      v-else-if="activeTab === 'soporte'"
      class="panel"
    >
      <PageHeader
        :title="t('workspace.client.soporte.title') as string"
        :description="t('workspace.client.soporte.description') as string"
      />
      <SupportThread
        :cliente-id="clienteId"
        :side="supportSide"
        @sent="loadActivity"
      />
    </section>

    <section
      v-else-if="activeTab === 'campanas'"
      class="panel panel--ancho"
    >
      <ClientCampaigns :cliente-id="clienteId" />
    </section>

    <section
      v-else-if="MODULE_TABS.includes(activeTab)"
      class="panel panel--ancho"
    >
      <ClientModule
        :key="activeTab"
        :cliente-id="clienteId"
        :modulo="activeTab as ModuleKind"
        :editable="canEditRoute"
      />
    </section>

    <section
      v-else-if="activeTab === 'brief'"
      class="panel"
    >
      <BaseCard>
        <ClientBriefForm :cliente-id="clienteId" />
      </BaseCard>
    </section>

    <section
      v-else-if="activeTab === 'facturacion'"
      class="panel"
    >
      <PageHeader
        :title="t('workspace.client.facturacion.title') as string"
        :description="t('workspace.client.facturacion.description') as string"
      />
      <div class="grid-2">
        <div class="col">
          <BaseCard
            v-if="invoices[0]"
            dark
          >
            <span class="label suave-osc">{{ t('workspace.client.facturacion.nextPayment') }}</span>
            <span class="monto">{{
              mxn(invoiceBreakdown(invoices[0]).total, invoices[0].currency)
            }}</span>
            <p class="suave-osc">{{ invoices[0].concept }}</p>
            <div class="desglose">
              <div>
                <span>{{ t('workspace.client.facturacion.subtotal') }}</span
                ><span>{{ mxn(invoices[0].subtotal, invoices[0].currency) }}</span>
              </div>
              <div>
                <span>{{ t('workspace.client.facturacion.iva') }}</span
                ><span>{{ mxn(invoiceBreakdown(invoices[0]).iva, invoices[0].currency) }}</span>
              </div>
              <div class="tot">
                <span>{{ t('workspace.client.facturacion.total') }}</span
                ><span>{{ mxn(invoiceBreakdown(invoices[0]).total, invoices[0].currency) }}</span>
              </div>
            </div>
          </BaseCard>
          <BaseCard v-else>
            <p class="vacio">{{ t('workspace.client.facturacion.noneYet') }}</p>
          </BaseCard>

          <BaseCard>
            <div class="t-head">
              <h2>{{ t('workspace.client.facturacion.invoices') }}</h2>
            </div>
            <div
              v-if="invoices.length"
              class="tabla-wrap"
            >
              <table>
                <thead>
                  <tr>
                    <th>{{ t('workspace.client.facturacion.colFolio') }}</th>
                    <th>{{ t('workspace.client.facturacion.colConcept') }}</th>
                    <th class="num">{{ t('workspace.client.facturacion.colTotal') }}</th>
                    <th>{{ t('workspace.client.facturacion.colStatus') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="invoice in invoices"
                    :key="invoice.id"
                  >
                    <td class="dato">{{ invoice.folio ?? '—' }}</td>
                    <td>{{ invoice.concept }}</td>
                    <td class="num">
                      {{ mxn(invoiceBreakdown(invoice).total, invoice.currency) }}
                    </td>
                    <td>
                      <StatusChip :variant="invoiceVariant(invoice.status)">{{
                        t(`workspace.client.facturacion.status.${invoice.status}`)
                      }}</StatusChip>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </BaseCard>
        </div>

        <div class="col">
          <BaseCard>
            <div class="t-head">
              <h2>{{ t('workspace.client.facturacion.fiscalTitle') }}</h2>
            </div>
            <p class="vacio">{{ t('workspace.client.facturacion.fiscalNone') }}</p>
          </BaseCard>
          <ChangeRequests
            :cliente-id="clienteId"
            :read-only="isEquipo"
            @sent="loadActivity"
          />
          <BaseCard>
            <div class="t-head">
              <h2>{{ t('workspace.client.facturacion.termsTitle') }}</h2>
            </div>
            <p class="suave">
              {{ t('workspace.client.facturacion.termsBody', { version: TERMINOS_VERSION }) }}
            </p>
            <NuxtLink
              class="btn-mini btn-liga"
              to="/planes#terminos"
              target="_blank"
              >{{ t('workspace.client.facturacion.termsLink') }}</NuxtLink
            >
          </BaseCard>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.workspace-body {
  display: flex;
  flex-direction: column;
  gap: clamp(18px, 2.4vw, 28px);
}
.panel {
  display: grid;
  gap: clamp(18px, 2.4vw, 28px);
  max-width: 920px;
}
.panel--ancho {
  max-width: 1200px;
}
.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.estado {
  color: var(--ws-gray);
}
.vacio {
  color: var(--ws-gray);
}
.suave {
  color: var(--ws-gray);
  font-size: 14px;
}
.suave-osc {
  color: color-mix(in srgb, var(--ws-paper) 70%, transparent);
  font-size: 14px;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
  gap: clamp(16px, 2vw, 24px);
  align-items: start;
}
.col {
  display: grid;
  gap: clamp(16px, 2vw, 24px);
}

.t-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.t-head h2 {
  font: 700 17px/1.2 var(--font-primary);
  letter-spacing: -0.02em;
  margin: 0;
}

/* .accion — tasks two-column row pattern */
.accion {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  padding: 14px 0;
  border-top: 1px solid var(--ws-hairline);
}
.accion:first-of-type {
  border-top: 0;
  padding-top: 4px;
}
.accion .ic {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--ws-sheet);
  display: grid;
  place-items: center;
  color: var(--ws-ink);
}
.accion b {
  font-weight: 600;
  font-size: 15px;
  display: block;
}
.accion small {
  color: var(--ws-gray);
  font-size: 13px;
}
.accion .der {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.accion.hecha {
  opacity: 0.55;
}
.accion.hecha b {
  text-decoration: line-through;
}

/* .drop — the documents dropzone */
.drop {
  position: relative;
  overflow: hidden;
  border: 2px dashed var(--ws-ink);
  border-radius: 12px;
  background: var(--ws-paper);
  padding: clamp(22px, 4vw, 40px);
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
  cursor: pointer;
  transition: background 0.15s;
}
.drop.sobre {
  background: var(--ws-lima);
}
.drop .bigic {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--ws-ink);
  color: var(--ws-paper);
  display: grid;
  place-items: center;
}
.drop b {
  font-size: 17px;
}
.formatos {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}
.formatos span {
  font: 600 11px var(--font-primary);
  border: 1px solid var(--ws-hairline);
  border-radius: 999px;
  padding: 3px 8px;
  color: var(--ws-gray);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* tables */
.tabla-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  min-width: 420px;
}
th {
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ws-gray);
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
}
td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  vertical-align: middle;
}
td.num,
th.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
td.dato {
  font: 400 12px var(--font-secondary);
}
.archivo-nombre {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* .cards — approvals grid */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.portada-doc {
  aspect-ratio: 16/10;
  border-radius: 8px;
  background: var(--ws-sheet-2);
  position: relative;
  overflow: hidden;
}
.portada-doc svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.portada-doc span {
  position: absolute;
  left: 12px;
  bottom: 10px;
  font: 700 11px var(--font-headers);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  background: var(--ws-paper);
  padding: 4px 8px;
  border-radius: 999px;
}
.acciones {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* billing */
.monto {
  font: 400 clamp(32px, 4vw, 44px) / 0.9 var(--font-logo);
}
.desglose {
  display: grid;
  gap: 6px;
  font-size: 14px;
  border-top: 1px solid var(--ws-hairline-on-ink);
  padding-top: 12px;
}
.desglose div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.desglose .tot {
  font-weight: 700;
  border-top: 1.5px solid var(--ws-paper);
  padding-top: 8px;
  margin-top: 2px;
}

/* forms */
.mini-form {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.btn-mini {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 34px;
  padding: 0 16px;
  background: transparent;
  color: var(--ws-ink);
  font: inherit;
  font-size: 13.5px;
  cursor: pointer;
}
.btn-liga {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}
.btn-mini:hover {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.input-mini {
  flex: 1;
  min-width: 160px;
  height: 34px;
  border-radius: 999px;
  border: 1.5px solid var(--ws-hairline);
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 13.5px;
  padding: 0 14px;
}

@media (max-width: 1100px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
}
/* ===== Portal redesign: Inicio overview, requests, deliverables ===== */
.ov-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
  gap: clamp(16px, 2vw, 24px);
  align-items: stretch;
}
.ov-estado {
  align-content: start;
}
.label {
  font: 700 11px/1.3 var(--font-headers);
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.ov-pct {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.pct {
  font: 400 clamp(44px, 5vw, 64px) / 0.9 var(--font-logo);
}
.barra-osc {
  background: var(--ws-hairline-on-ink);
}
.ov-dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin: 0;
  border-top: 1px solid var(--ws-hairline-on-ink);
  padding-top: 14px;
}
.ov-dl dt {
  font: 700 10.5px/1.3 var(--font-headers);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--ws-paper) 70%, transparent);
}
.ov-dl dd {
  margin: 4px 0 0;
  font-size: 15px;
  font-weight: 600;
}
.ov-acc {
  border: 1.5px solid var(--ws-ink);
}
.ov-pie {
  border-top: 1px solid var(--ws-hairline);
  padding-top: 10px;
}
.btn-link {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-size: 14px;
  color: var(--ws-ink);
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
}
.btn-mini.prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.sols {
  display: grid;
}
.sol {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 14px;
  align-items: start;
  padding: 14px 0 14px 12px;
  border-top: 1px solid var(--ws-hairline);
  border-left: 4px solid transparent;
}
.sol:first-child {
  border-top: 0;
}
.sol .ic {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--ws-sheet);
  display: grid;
  place-items: center;
}
.sol-txt {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.sol-txt b {
  font-weight: 600;
  font-size: 15px;
}
.sol-txt p {
  margin: 0;
  font-size: 13.5px;
  color: var(--ws-gray);
}
.sol-txt .k,
.sol-tipo {
  font: 700 10px/1.2 var(--font-headers);
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.sol-txt .k {
  color: var(--ws-ink);
  margin-right: 8px;
}
.sol-tipo {
  color: var(--ws-gray);
}
.sol .der {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}
.sol .dato {
  font: 400 12px var(--font-secondary);
  color: var(--ws-gray);
}
.sol.vencida {
  border-left-color: var(--ws-rojo);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ws-rojo) 8%, transparent),
    transparent 60%
  );
}
.sol.pendiente {
  border-left-color: var(--ws-naranja);
}
.sol.completada {
  opacity: 0.6;
}
.filtros {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.filtros button {
  border: 1.5px solid var(--ws-ink);
  background: transparent;
  color: var(--ws-ink);
  border-radius: 999px;
  min-height: 34px;
  padding: 4px 12px;
  font: 500 13px var(--font-primary);
  display: inline-flex;
  gap: 6px;
  align-items: center;
  cursor: pointer;
}
.filtros button[aria-pressed='true'] {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.filtros .num {
  font-size: 12px;
  opacity: 0.7;
}
.fila {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid var(--ws-hairline);
}
.fila-txt {
  min-width: 0;
}
.fila-txt b {
  display: block;
  font-weight: 600;
}
.fila-txt small {
  display: block;
  color: var(--ws-gray);
  font-size: 13px;
}
.fila-der {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.grupo {
  display: grid;
  gap: 12px;
}
.sub-sec {
  font: 700 12px/1 var(--font-headers);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ws-gray);
  margin: 8px 0 0;
}
.ent-n {
  font: 700 16px/1.25 var(--font-primary);
  margin: 0;
  min-width: 0;
}
.error {
  color: var(--ws-rojo);
  font-size: 14px;
}
.file-btn {
  display: inline-flex;
  align-items: center;
  position: relative;
}
#sol-aprobaciones,
#sol-archivos,
[id^='ap-'] {
  scroll-margin-top: 90px;
}
@keyframes resalta {
  0% {
    box-shadow: 0 0 0 0 var(--ws-lima);
  }
  30% {
    box-shadow: 0 0 0 6px var(--ws-lima);
  }
  100% {
    box-shadow: 0 0 0 0 transparent;
  }
}
.resalta {
  animation: resalta 1.6s ease;
}
@media (prefers-reduced-motion: reduce) {
  .resalta {
    animation: none;
    outline: 3px solid var(--ws-lima);
  }
}
@media (max-width: 1100px) {
  .ov-top {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 620px) {
  .sol {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .sol .der {
    grid-column: 1 / -1;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-start;
  }
  .fila {
    grid-template-columns: 1fr;
  }
  .fila-der {
    justify-content: flex-start;
  }
  .ov-dl {
    grid-template-columns: 1fr;
  }
}
</style>
