<script setup lang="ts">
/**
 * The admin side of the workspace (`/portal` as `equipo`) — Mi espacio, Clientes
 * y proyectos, Módulos por proyecto and Invitar; which of them a person gets
 * depends on their team role (`teamNav` in `~/config/workspaceNav`, enforced
 * again by the API). Restyled against
 * the portal mock's "Panel del equipo" using the shared design-system
 * primitives. Section switching is local component state, not routes — same
 * pattern as `ClientWorkspace.vue`'s tabs — since `WorkspaceShell`'s sidebar
 * nav (wired up separately) drives it via a `select` event once integrated.
 */
import {
  DESK_COL,
  escDesk,
  type DeskDatos,
  type DeskObjectDef,
  type DeskObjectId,
} from '~/composables/useEscritorio'
import { serviceLines } from '~/config/brand'
import { BRIEF_STEP_FIELDS, BRIEF_STEP_ORDER } from '~/config/briefFields'
import { DEMO_CLIENTE_ID } from '~/config/demoClient'
import { PRODUCTION_SECTIONS, type ProductionSection } from '~/config/production'
import type { SalesSection } from '~/config/sales'
import {
  navIds,
  OPTIONAL_MODULES,
  TEAM_ADMIN_ROLES,
  teamNav,
  type TeamRole,
} from '~/config/workspaceNav'
import { createEmptyBriefState } from '~/types/brief'
import type { ClientLevelId } from '~/utils/clientLevel'
import {
  ACCOUNT_EVENTS,
  accountEventParams,
  type AccountEventRow,
  type AccountState,
  isAccountEvent,
} from '~/utils/collections'

const { t } = useLocale()

const props = defineProps<{ teamRole: TeamRole | null }>()
/** The sections this person's role has — the same list the sidebar shows. */
const sections = computed(() => navIds(teamNav(props.teamRole)))
const canInviteTeam = computed(() => !!props.teamRole && TEAM_ADMIN_ROLES.includes(props.teamRole))

interface Cliente {
  id: string
  empresa: string
  contacto: string
  correo: string
  tipo: string
  linea: number
  modulos: string[]
  progreso: number
  pendientes: number
  nivel: ClientLevelId
  cuenta: AccountState
}
interface MyTask {
  id: string
  clienteId: string
  title: string
  detail: string | null
  dueDate: string | null
  status: string
  priority: string
}
type ActivityRow =
  | {
      id: string
      empresa: string
      createdAt: string
      eventType: 'task.completed'
      payload: { title: string }
    }
  | {
      id: string
      empresa: string
      createdAt: string
      eventType: 'document.uploaded'
      payload: { fileName: string }
    }
  | {
      id: string
      empresa: string
      createdAt: string
      eventType: 'approval.resolved'
      payload: { title: string; status: 'approved' | 'changes_requested' }
    }
  | {
      id: string
      empresa: string
      createdAt: string
      eventType: 'phase.reached' | 'milestone.completed'
      payload: { nombre: string }
    }

type Section =
  | 'espacio'
  | 'tablero'
  | 'clientes'
  | 'modulos'
  | 'aprobaciones'
  | 'invitar'
  | 'documentos'
  | 'cobranza'
  | 'pipeline'
  | 'briefs'
  | 'agenda'
  | 'tarifas'
  | 'comisiones'
  | 'rodajes'
  | 'guiones'
  | 'material'
  | 'calendario'
const activeSection = ref<Section>('espacio')

// Navigation lives in `WorkspaceShell`'s sidebar — `activeSection` is exposed so the
// parent page can drive section switching from its `select` event, same pattern as
// `ClientWorkspace.vue`'s `activeTab`. The nav item list itself is `teamNav()` in
// `~/config/workspaceNav`, read directly by the parent so the sidebar renders on the
// first SSR pass without waiting for this component to mount.
defineExpose({ activeSection })

const clientes = ref<Cliente[]>([])
const loadingClientes = ref(false)
const misTareas = ref<MyTask[]>([])
/** Rows this screen has a text for, plus what happens to a client's account. */
type FeedRow = ActivityRow | (AccountEventRow & { id: string; empresa: string; createdAt: string })
const activity = ref<FeedRow[]>([])

async function loadClientes() {
  loadingClientes.value = true
  try {
    clientes.value = (await $fetch<{ data: Cliente[] }>('/api/clientes')).data
  } finally {
    loadingClientes.value = false
  }
}
async function loadMisTareas() {
  misTareas.value = (await $fetch<{ data: MyTask[] }>('/api/tasks/mine')).data
}
async function loadActivity() {
  activity.value = (await $fetch<{ data: FeedRow[] }>('/api/activity')).data
}

/** Sales has its own workspace (`VentasConsole`): its "Mi espacio" is the sales
 * desk, and it reads none of the project lists below. */
/** Production too (`ProduccionConsole`): its "Mi espacio" is the studio desk. */
const productionSection = computed<ProductionSection | null>(() => {
  if ((PRODUCTION_SECTIONS as readonly string[]).includes(activeSection.value))
    return activeSection.value as ProductionSection
  return props.teamRole === 'produccion' && activeSection.value === 'espacio' ? 'espacio' : null
})
const isSales = computed(() => props.teamRole === 'ventas')
const SALES_SECTIONS = ['pipeline', 'briefs', 'agenda', 'tarifas', 'comisiones'] as const
const salesSection = computed<SalesSection | null>(() => {
  if ((SALES_SECTIONS as readonly string[]).includes(activeSection.value))
    return activeSection.value as SalesSection
  return isSales.value && activeSection.value === 'espacio' ? 'espacio' : null
})

onMounted(() => {
  if (isSales.value) return
  loadClientes()
  loadMisTareas()
  loadActivity()
  inviteDraft.restore()
})

// The board and the collections panel change what these two sections show (a
// task done, a client suspended), so coming back to them reads the lists again
// instead of showing what was true when the console opened.
watch(activeSection, (section) => {
  if (isSales.value || (section !== 'espacio' && section !== 'clientes')) return
  loadClientes()
  loadMisTareas()
  loadActivity()
})

// --- Clientes y proyectos: cross-client activity feed, rendered from the
// `activityLog` rows the task/approval/document endpoints now write. ---

const activityColor: Record<ActivityRow['eventType'], (row: ActivityRow) => string> = {
  'task.completed': () => serviceLines.ia,
  'document.uploaded': () => serviceLines.desarrollo,
  'approval.resolved': (row) =>
    row.eventType === 'approval.resolved' && row.payload.status === 'approved'
      ? serviceLines.automatizacion
      : serviceLines.estrategia,
  'phase.reached': () => serviceLines.contenido,
  'milestone.completed': () => serviceLines.contenido,
}

function activityText(row: ActivityRow): string {
  switch (row.eventType) {
    case 'task.completed':
      return t('workspace.admin.clientes.activity.taskCompleted', {
        empresa: escDesk(row.empresa),
        title: escDesk(row.payload.title),
      }) as string
    case 'document.uploaded':
      return t('workspace.admin.clientes.activity.documentUploaded', {
        empresa: escDesk(row.empresa),
        fileName: escDesk(row.payload.fileName),
      }) as string
    case 'approval.resolved':
      return t(
        row.payload.status === 'approved'
          ? 'workspace.admin.clientes.activity.approvalApproved'
          : 'workspace.admin.clientes.activity.approvalChanges',
        { empresa: escDesk(row.empresa), title: escDesk(row.payload.title) }
      ) as string
    case 'phase.reached':
      return t('workspace.admin.clientes.activity.phaseReached', {
        empresa: escDesk(row.empresa),
        nombre: escDesk(row.payload.nombre),
      }) as string
    case 'milestone.completed':
      return t('workspace.admin.clientes.activity.milestoneCompleted', {
        empresa: escDesk(row.empresa),
        nombre: escDesk(row.payload.nombre),
      }) as string
  }
}

const timeAgoFormat = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
function timeAgo(iso: string): string {
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (diffMin < 60) return timeAgoFormat.format(-diffMin, 'minute')
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return timeAgoFormat.format(-diffHr, 'hour')
  return timeAgoFormat.format(-Math.round(diffHr / 24), 'day')
}

// An event type this screen does not know yet (one a newer endpoint writes) is
// left out of the feed, not allowed to break it.
const activityItems = computed(() =>
  activity.value.flatMap((row) => {
    if (isAccountEvent(row)) {
      const def = ACCOUNT_EVENTS[row.eventType]
      return [
        {
          color: serviceLines[def.line],
          text: t(`workspace.admin.clientes.activity.${def.key}`, {
            empresa: escDesk(row.empresa),
            ...accountEventParams(row, escDesk),
          }) as string,
          time: timeAgo(row.createdAt),
        },
      ]
    }
    if (!(row.eventType in activityColor)) return []
    return [
      {
        color: activityColor[row.eventType](row),
        text: activityText(row),
        time: timeAgo(row.createdAt),
      },
    ]
  })
)

const misTareasAbiertas = computed(() => misTareas.value.length)
const atrasadas = computed(
  () => misTareas.value.filter((t) => t.dueDate && new Date(t.dueDate) < new Date()).length
)
const esperandoCliente = computed(() => clientes.value.reduce((sum, c) => sum + c.pendientes, 0))
const avancePromedio = computed(() => {
  if (!clientes.value.length) return 0
  return Math.round(clientes.value.reduce((sum, c) => sum + c.progreso, 0) / clientes.value.length)
})

function onDeskNavigate(target: string) {
  if (target.startsWith('/')) void navigateTo(target)
  else if (sections.value.includes(target)) activeSection.value = target as Section
}

function onModulosUpdated(updated: { id: string; modulos: string[] }) {
  const cliente = clientes.value.find((c) => c.id === updated.id)
  if (cliente) cliente.modulos = updated.modulos
}

// --- Mi espacio: the illustrated desk (DeskScene) — adapts the mock's deskEquipo()
// mapping to this app's 3 real sections; objects with no admin-wide equivalent yet
// (content calendar, sales pipeline, kanban board) are repointed to the clients table ---

const proximaSemana = computed(() => {
  const en7dias = new Date()
  en7dias.setDate(en7dias.getDate() + 7)
  return misTareas.value.filter((t) => t.dueDate && new Date(t.dueDate) <= en7dias)
})

const deskDatos = computed<DeskDatos>(() => ({
  quien: 'equipo',
  pct: avancePromedio.value,
  proyecto: t('workspace.admin.deskProyecto', { n: clientes.value.length }) as string,
  pantallaLabel: t('workspace.admin.pantallaLabel') as string,
  pie: t('workspace.admin.pieTemplate', {
    open: misTareasAbiertas.value,
    waiting: esperandoCliente.value,
  }) as string,
  lineaCol: DESK_COL[3]!,
  notas: esperandoCliente.value,
  bolsas: Math.min(4, clientes.value.length),
  cuaderno: misTareasAbiertas.value,
  cuadernoLabel: t('workspace.admin.cuadernoLabel') as string,
  carpeta: clientes.value.length,
  carpetaLabel: t('workspace.admin.carpetaLabel') as string,
  telefono: '+',
  tazaLabel: t('workspace.admin.tazaLabel') as string,
  camara: t('workspace.admin.camara') as string,
}))

const deskObjects = computed<Partial<Record<DeskObjectId, DeskObjectDef>>>(() => {
  const dk = (path: string, params?: Record<string, string | number>) =>
    t(`workspace.admin.deskObjects.${path}`, params) as string
  const objects: Partial<Record<DeskObjectId, DeskObjectDef>> = {
    laptop: {
      n: 1,
      nombre: dk('laptop.nombre'),
      dark: true,
      body: `<span class="label suave">${dk('laptop.label')}</span><h3>${avancePromedio.value}%</h3><p class="suave">${dk('laptop.stats', { n: clientes.value.length })}</p>`,
      actions: [{ label: dk('laptop.action'), target: 'clientes', primary: true }],
    },
    corcho: {
      n: 6,
      nombre: dk('corcho.nombre'),
      body: `<span class="label suave">${dk('corcho.label')}</span><h3>${dk('corcho.waiting', { n: esperandoCliente.value })}</h3>`,
      actions: [{ label: dk('corcho.action'), target: 'clientes', primary: true }],
    },
    cuaderno: {
      n: 1,
      nombre: dk('cuaderno.nombre'),
      body: misTareas.value.length
        ? `<span class="label suave">${dk('cuaderno.label')}</span><h3>${dk('cuaderno.open', { n: misTareasAbiertas.value })}</h3><div class="dk-lista">${misTareas.value
            .slice(0, 5)
            .map((task) => `<div><div><b>${escDesk(task.title)}</b></div></div>`)
            .join('')}</div>`
        : `<span class="label suave">${dk('cuaderno.label')}</span><h3>${dk('cuaderno.none')}</h3>`,
      actions: [],
    },
    telefono: {
      n: 5,
      nombre: dk('telefono.nombre'),
      body: `<span class="label suave">${dk('telefono.label')}</span><h3>${dk('telefono.title')}</h3><p class="suave">${dk('telefono.count', { n: clientes.value.length })}</p>`,
      actions: [{ label: dk('telefono.action'), target: 'invitar', primary: true }],
    },
    taza: {
      n: 3,
      nombre: dk('taza.nombre'),
      body: proximaSemana.value.length
        ? `<span class="label suave">${dk('taza.label')}</span><h3>${dk('taza.count', { n: proximaSemana.value.length })}</h3>`
        : `<span class="label suave">${dk('taza.label')}</span><h3>${dk('taza.none')}</h3>`,
      actions: [],
    },
    carpeta: {
      n: 4,
      nombre: dk('carpeta.nombre'),
      body: `<span class="label suave">${dk('carpeta.label')}</span><h3>${dk('carpeta.count', { n: clientes.value.length })}</h3>`,
      actions: [{ label: dk('carpeta.action'), target: 'clientes', primary: true }],
    },
    repisa: {
      n: 2,
      nombre: dk('repisa.nombre'),
      body: `<span class="label suave">${dk('repisa.label')}</span><h3>${dk('repisa.count', { n: clientes.value.length })}</h3>`,
      actions: [{ label: dk('repisa.action'), target: 'modulos', primary: true }],
    },
    camara: {
      n: 2,
      nombre: dk('camara.nombre'),
      body: `<span class="label suave">${dk('camara.label')}</span><h3>${dk('camara.title')}</h3><p class="suave">${dk('camara.body')}</p>`,
      actions: [
        { label: dk('camara.action'), target: `/preview/${DEMO_CLIENTE_ID}`, primary: true },
      ],
    },
  }
  // An object only offers the way to a section this role actually has.
  for (const object of Object.values(objects))
    object.actions = object.actions.filter(
      (a) => a.target.startsWith('/') || sections.value.includes(a.target)
    )
  return objects
})

const newCliente = reactive({
  empresa: '',
  contacto: '',
  correo: '',
  iniciales: '',
  tipo: '',
  linea: 1,
})
/** Optional sections to turn on from the start, as the labels `PillGroup` shows. */
const newClienteModulos = ref<string[]>([])
const moduloOptions = computed(() =>
  OPTIONAL_MODULES.map((id) => t(`workspace.nav.${id}`) as string)
)
/** Whom the Invitar section is inviting: a client, or a person for the team. */
const INVITE_KINDS = ['cliente', 'equipo'] as const
const inviteKind = ref<(typeof INVITE_KINDS)[number]>('cliente')

// Optional: an admin can fill the client's Client Brief right here (e.g.
// transcribing a lead's answers from the public `/brief` wizard, which only
// reaches an external webhook today — see useBriefStore). Same field catalog/
// atoms as ClientBriefForm.vue (the client's own authenticated brief editor),
// just seeded at creation time instead of loaded from `GET /api/brief`.
const newClienteBrief = reactive<Record<string, string | string[]>>({
  ...createEmptyBriefState(),
})
function briefFieldValueText(id: string) {
  return newClienteBrief[id] as string
}
function briefFieldValuePills(id: string) {
  return newClienteBrief[id] as string | string[]
}
function setBriefField(id: string, value: string | string[]) {
  newClienteBrief[id] = value
}
function briefOptions(key: string) {
  return t(key) as unknown as string[]
}

// Crash/restart-safe draft of the whole invite form (client fields + any brief
// answers the admin is transcribing). localStorage (survives restart), keyed
// per-user, cleared on successful submit and on logout (see onLogout in
// pages/portal/index.vue, which wipes every `orpheus:portal-draft:` key).
interface InviteDraftSnapshot {
  cliente: {
    empresa: string
    contacto: string
    correo: string
    iniciales: string
    tipo: string
    linea: number
  }
  brief: Record<string, string | string[]>
}
const user = useSupabaseUser()
const inviteDraft = useDraftPersistence<InviteDraftSnapshot>({
  key: `orpheus:portal-draft:invite:${user.value?.id ?? 'anon'}`,
  get: () => ({ cliente: { ...newCliente }, brief: { ...newClienteBrief } }),
  set: (v) => {
    if (v.cliente) Object.assign(newCliente, v.cliente)
    if (v.brief) Object.assign(newClienteBrief, v.brief)
  },
  isEmpty: (v) => {
    const c = v.cliente
    const clienteEmpty =
      !c?.empresa &&
      !c?.contacto &&
      !c?.correo &&
      !c?.iniciales &&
      !c?.tipo &&
      (!c?.linea || c.linea === 1)
    const briefEmpty = Object.values(v.brief ?? {}).every((val) =>
      Array.isArray(val) ? val.length === 0 : !val
    )
    return clienteEmpty && briefEmpty
  },
})

const creating = ref(false)
const createMessage = ref('')
const createIsError = ref(false)
async function createCliente() {
  creating.value = true
  createMessage.value = ''
  createIsError.value = false
  try {
    const res = await $fetch<{
      data: { cliente: Cliente; inviteSent: boolean; inviteError: string | null }
    }>('/api/clientes', {
      method: 'POST',
      body: {
        ...newCliente,
        modulos: OPTIONAL_MODULES.filter((_, i) =>
          newClienteModulos.value.includes(moduloOptions.value[i]!)
        ),
        answers: newClienteBrief,
      },
    })
    createMessage.value = res.data.inviteSent
      ? (t('workspace.admin.invitar.createdWithInvite', {
          correo: res.data.cliente.correo,
        }) as string)
      : (t('workspace.admin.invitar.createdNoInvite') as string)
    Object.assign(newCliente, {
      empresa: '',
      contacto: '',
      correo: '',
      iniciales: '',
      tipo: '',
      linea: 1,
    })
    newClienteModulos.value = []
    Object.assign(newClienteBrief, createEmptyBriefState())
    inviteDraft.clear()
    await loadClientes()
  } catch (err) {
    // Surface the real server error instead of silently swallowing it — the
    // standardized handler returns `{ error: { message } }` in the body.
    createIsError.value = true
    const serverMessage =
      err && typeof err === 'object' && 'data' in err
        ? (err as { data?: { error?: { message?: string } } }).data?.error?.message
        : undefined
    const reason = serverMessage ?? (err instanceof Error ? err.message : 'Error desconocido')
    createMessage.value = t('workspace.admin.invitar.createFailed', { reason }) as string
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="admin-console">
    <VentasConsole
      v-if="salesSection"
      :team-role="teamRole"
      :section="salesSection"
      @navigate="activeSection = $event"
    />
    <ProduccionConsole
      v-else-if="productionSection"
      :team-role="teamRole"
      :section="productionSection"
      @navigate="activeSection = $event"
    />

    <section
      v-else-if="activeSection === 'espacio'"
      class="seccion seccion--ancha"
    >
      <PageHeader
        :title="t('workspace.admin.espacio.title') as string"
        :description="t('workspace.admin.espacio.description') as string"
      />
      <div class="kpis">
        <KpiTile
          :label="t('workspace.admin.espacio.kpiMisTareas') as string"
          :value="misTareasAbiertas"
          :detail="t('workspace.admin.espacio.kpiMisTareasDetail') as string"
        />
        <KpiTile
          :label="t('workspace.admin.espacio.kpiAtrasadas') as string"
          :value="atrasadas"
          :detail="t('workspace.admin.espacio.kpiAtrasadasDetail') as string"
          :tone="atrasadas ? 'danger' : undefined"
        />
        <KpiTile
          :label="t('workspace.admin.espacio.kpiEsperando') as string"
          :value="esperandoCliente"
          :detail="t('workspace.admin.espacio.kpiEsperandoDetail') as string"
        />
        <KpiTile
          :label="t('workspace.admin.espacio.kpiAvance') as string"
          :value="`${avancePromedio}%`"
          :detail="t('workspace.admin.espacio.kpiAvanceDetail', { n: clientes.length }) as string"
        />
      </div>
      <DeskScene
        :subtitle="t('workspace.admin.espacio.deskSubtitle') as string"
        :datos="deskDatos"
        :objects="deskObjects"
        @navigate="onDeskNavigate"
      />
    </section>

    <section
      v-else-if="activeSection === 'clientes'"
      class="seccion"
    >
      <PageHeader :title="t('workspace.admin.clientes.title') as string" />
      <BaseCard>
        <p
          v-if="loadingClientes"
          class="vacio"
        >
          {{ t('workspace.common.loading') }}
        </p>
        <p
          v-else-if="!clientes.length"
          class="vacio"
        >
          {{ t('workspace.admin.clientes.noneYet') }}
        </p>
        <div
          v-else
          class="tabla-wrap"
        >
          <table>
            <thead>
              <tr>
                <th>{{ t('workspace.admin.clientes.colCliente') }}</th>
                <th>{{ t('workspace.admin.clientes.colProyecto') }}</th>
                <th>{{ t('workspace.admin.clientes.colAvance') }}</th>
                <th class="num">{{ t('workspace.admin.clientes.colPendientes') }}</th>
                <th>{{ t('workspace.admin.clientes.colNivel') }}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="c in clientes"
                :key="c.id"
              >
                <td>
                  <b>{{ c.empresa }}</b>
                  <StatusChip
                    v-if="c.id === DEMO_CLIENTE_ID"
                    variant="lima"
                    >{{ t('workspace.admin.clientes.demoBadge') }}
                  </StatusChip>
                  <StatusChip
                    v-if="c.cuenta !== 'activa'"
                    :variant="c.cuenta === 'suspendido' ? 'pend' : 'prox'"
                    :title="
                      c.cuenta === 'suspendido'
                        ? (t('workspace.cuenta.suspendedHint') as string)
                        : undefined
                    "
                    >{{ t(`workspace.cuenta.state.${c.cuenta}`) }}
                  </StatusChip>
                  <br />
                  <span class="suave">{{ c.contacto }}</span>
                </td>
                <td>{{ c.tipo }}</td>
                <td>
                  <div class="progreso-mini">
                    <ProgressBar :percent="c.progreso" />
                    <span class="num">{{ c.progreso }}%</span>
                  </div>
                </td>
                <td class="num">{{ c.pendientes }}</td>
                <td>{{ t(`workspace.levels.${c.nivel}`) }}</td>
                <td>
                  <NuxtLink
                    :to="`/preview/${c.id}`"
                    class="btn-chico"
                  >
                    {{ t('workspace.admin.clientes.viewPortal') }}
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </BaseCard>

      <BaseCard>
        <h2>{{ t('workspace.admin.clientes.activityTitle') }}</h2>
        <p
          v-if="!activityItems.length"
          class="vacio"
        >
          {{ t('workspace.admin.clientes.noActivity') }}
        </p>
        <ActivityFeed
          v-else
          :items="activityItems"
        />
      </BaseCard>
    </section>

    <section
      v-else-if="activeSection === 'tablero'"
      class="panel panel--ancho"
    >
      <PageHeader :title="t('workspace.admin.tablero.title') as string" />
      <TaskBoard />
    </section>

    <section
      v-else-if="activeSection === 'aprobaciones'"
      class="panel panel--ancho"
    >
      <PageHeader :title="t('workspace.admin.aprobaciones.title') as string" />
      <TeamApprovals />
    </section>

    <section
      v-else-if="activeSection === 'documentos'"
      class="panel panel--ancho"
    >
      <PageHeader
        :title="t('workspace.admin.documentos.title') as string"
        :description="t('workspace.admin.documentos.description') as string"
      />
      <DocumentLibrary :team-role="teamRole" />
    </section>

    <section
      v-else-if="activeSection === 'cobranza'"
      class="panel panel--ancho"
    >
      <PageHeader :title="t('workspace.admin.cobranza.title') as string" />
      <CollectionsPanel />
    </section>

    <section
      v-else-if="activeSection === 'modulos'"
      class="seccion"
    >
      <PageHeader :title="t('workspace.admin.modulos.title') as string" />
      <ModulesPanel
        :clientes="clientes"
        :loading="loadingClientes"
        @updated="onModulosUpdated"
      />
    </section>

    <section
      v-else-if="activeSection === 'invitar'"
      class="seccion"
    >
      <PageHeader :title="t('workspace.admin.invitar.title') as string" />
      <div
        v-if="canInviteTeam"
        class="quien"
        role="group"
        :aria-label="t('workspace.admin.invitar.kindLabel') as string"
      >
        <button
          v-for="kind in INVITE_KINDS"
          :key="kind"
          type="button"
          class="btn-chico"
          :class="{ 'btn-prim': inviteKind === kind }"
          :aria-pressed="inviteKind === kind"
          @click="inviteKind = kind"
        >
          {{ t(`workspace.admin.invitar.kind.${kind}`) }}
        </button>
      </div>
      <TeamInvitePanel v-if="canInviteTeam && inviteKind === 'equipo'" />
      <BaseCard v-else>
        <form
          class="form-cliente"
          @submit.prevent="createCliente"
        >
          <div class="campos-cliente">
            <BaseInput
              v-model="newCliente.empresa"
              :label="t('workspace.admin.invitar.empresaPlaceholder') as string"
              required
            />
            <BaseInput
              v-model="newCliente.contacto"
              :label="t('workspace.admin.invitar.contactoPlaceholder') as string"
              required
            />
            <BaseInput
              v-model="newCliente.correo"
              type="email"
              :label="t('workspace.admin.invitar.correoPlaceholder') as string"
              :title="t('workspace.admin.invitar.correoHint') as string"
              required
            />
            <BaseInput
              v-model="newCliente.iniciales"
              :label="t('workspace.admin.invitar.inicialesPlaceholder') as string"
              required
            />
            <BaseInput
              v-model="newCliente.tipo"
              :label="t('workspace.admin.invitar.tipoPlaceholder') as string"
              required
            />
            <BaseInput
              :model-value="String(newCliente.linea)"
              type="number"
              :label="t('workspace.admin.invitar.lineaPlaceholder') as string"
              required
              @update:model-value="(v) => (newCliente.linea = Number(v))"
            />
          </div>
          <PillGroup
            :model-value="newClienteModulos"
            :legend="t('workspace.admin.invitar.modulosLegend') as string"
            :options="moduloOptions"
            multi
            @update:model-value="(v) => (newClienteModulos = v as string[])"
          />
          <div class="brief-admin">
            <h2>{{ t('workspace.admin.invitar.briefSectionTitle') }}</h2>
            <p class="suave">{{ t('workspace.admin.invitar.briefSectionHint') }}</p>
            <section
              v-for="stepId in BRIEF_STEP_ORDER"
              :key="stepId"
              class="brief-paso"
            >
              <h3>{{ t(`brief.steps.${stepId}.title`) }}</h3>
              <div class="brief-campos">
                <template
                  v-for="field in BRIEF_STEP_FIELDS[stepId]"
                  :key="field.id"
                >
                  <BaseInput
                    v-if="field.type === 'text' || field.type === 'email' || field.type === 'tel'"
                    :model-value="briefFieldValueText(field.id)"
                    :type="field.type"
                    :label="t(field.labelKey) as string"
                    @update:model-value="(v) => setBriefField(field.id, v)"
                  />
                  <BaseTextarea
                    v-else-if="field.type === 'textarea'"
                    :model-value="briefFieldValueText(field.id)"
                    :label="t(field.labelKey) as string"
                    @update:model-value="(v) => setBriefField(field.id, v)"
                  />
                  <PillGroup
                    v-else
                    :model-value="briefFieldValuePills(field.id)"
                    :legend="t(field.labelKey) as string"
                    :options="briefOptions(field.optionsKey!)"
                    :multi="field.type === 'pills-multi'"
                    @update:model-value="(v) => setBriefField(field.id, v)"
                  />
                </template>
              </div>
            </section>
          </div>

          <button
            type="submit"
            class="btn-chico btn-prim"
            :disabled="creating"
          >
            {{ t('workspace.admin.invitar.submitButton') }}
          </button>
          <p
            v-if="createMessage"
            class="suave mensaje"
            :class="{ 'mensaje--error': createIsError }"
          >
            {{ createMessage }}
          </p>
        </form>
      </BaseCard>
    </section>
  </div>
</template>

<style scoped>
.admin-console {
  display: grid;
  gap: clamp(18px, 2.4vw, 28px);
}
.seccion {
  display: grid;
  gap: clamp(16px, 2vw, 24px);
  max-width: 920px;
}
.seccion--ancha {
  max-width: 1200px;
}
.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.vacio {
  color: var(--ws-gray);
  margin: 0;
}
.suave {
  color: var(--ws-gray);
  font-size: 12.5px;
}
h2 {
  font: 700 17px/1.2 var(--font-primary);
  letter-spacing: -0.02em;
  margin: 0;
}
.tabla-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  min-width: 560px;
}
th {
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ws-gray);
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
}
th.num {
  text-align: right;
}
td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  vertical-align: middle;
}
td.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.progreso-mini {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 130px;
}
.progreso-mini .barra,
.progreso-mini > :first-child {
  flex: 1;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
.btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.quien {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.form-cliente {
  /* Same tokens ClientBriefForm.vue sets on its own root — BaseInput/BaseTextarea/
     PillGroup read --brief-fg/--brief-bg and render unstyled without them. */
  --brief-fg: var(--ws-ink);
  --brief-bg: var(--ws-paper);
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.campos-cliente {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px 24px;
}
.brief-admin {
  flex-basis: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin: 8px 0;
  padding-top: 16px;
  border-top: 1px solid var(--ws-hairline);
}
.mensaje {
  flex-basis: 100%;
  margin: 0;
}
.mensaje--error {
  color: var(--ws-danger, #c0392b);
  font-weight: 600;
}
.brief-paso h3 {
  margin: 0 0 12px;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ws-gray);
}
.brief-campos {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
</style>
