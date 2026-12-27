<script
  setup
  lang="ts"
>
/**
 * The five-section client workspace (tareas/documentos/aprobaciones/brief/
 * facturación) — extracted from `/portal/index.vue` (phase 2) so it can be
 * reused both by a client's own `/portal` session and by `/preview/[id]`,
 * where `equipo` views any client's workspace under their own session.
 * `equipo` viewers additionally get small inline "create" controls per
 * section (tasks/approvals/document-requests) — the same equipo-only
 * endpoints already used server-side, just newly wired to a form.
 *
 * Six sections now (Inicio added in phase 4, with the illustrated desk).
 * Navigation lives in `WorkspaceShell`'s sidebar, not an in-component tab
 * bar — `activeTab`/`loadTab` are exposed so the parent page can drive
 * section switching from the sidebar's `select` event; the nav item list
 * itself is `CLIENT_TABS` in `~/config/workspaceNav`, read directly by the
 * parent (not through this expose) so the sidebar renders on the first SSR
 * pass without waiting for this component to mount.
 */
const props = defineProps<{ clienteId: string }>()

interface Brief {
  status: 'pending' | 'submitted'
}
interface Me {
  userId: string
  role: 'cliente' | 'equipo'
  clienteId: string | null
}
interface Task {
  id: string
  title: string
  detail: string | null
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
}
interface Approval {
  id: string
  title: string
  detail: string | null
  status: string
  comment: string | null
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

import {
  DESK_COL,
  type DeskDatos,
  type DeskObjectDef,
  type DeskObjectId,
} from '~/composables/useEscritorio'

const supabase = useSupabaseClient()
const { t } = useLocale()

type Tab = 'inicio' | 'tareas' | 'documentos' | 'aprobaciones' | 'brief' | 'facturacion'
const activeTab = ref<Tab>('inicio')

// `defineExpose` must come before any top-level `await` — `loadTab` below is a hoisted
// function declaration, so forward-referencing it here is safe. The nav item list itself
// (`CLIENT_TABS`) is read by the parent directly from `~/config/workspaceNav` rather than
// through this expose, so the sidebar renders correctly on the very first SSR pass.
defineExpose({ activeTab, loadTab })

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
const isEquipo = computed(() => meResponse.value?.data?.role === 'equipo')

const loading = ref(false)
const tasks = ref<Task[]>([])
const documents = ref<DocumentRow[]>([])
const approvals = ref<Approval[]>([])
const invoices = ref<Invoice[]>([])
const brief = ref<Brief | null>(null)
const changeComment = ref<Record<string, string>>({})

const clientTasks = computed(() => tasks.value.filter((t) => t.owner === 'cliente'))
const teamTasks = computed(() => tasks.value.filter((t) => t.owner === 'equipo'))

function taskIcon(task: Task): string {
  const text = `${task.title} ${task.detail ?? ''}`.toLowerCase()
  if (text.includes('sube') || text.includes('archivo') || text.includes('upload')) return 'subir'
  if (text.includes('brief') || text.includes('formulario')) return 'form'
  if (text.includes('aprob') || text.includes('revisa')) return 'sello'
  return 'doc'
}

function withCliente(path: string) {
  return `${path}?clienteId=${props.clienteId}`
}

async function loadTab(tab: Tab) {
  activeTab.value = tab
  loading.value = true
  try {
    if (tab === 'tareas')
      tasks.value = (await $fetch<{ data: Task[] }>(withCliente('/api/tasks'))).data
    if (tab === 'documentos')
      documents.value = (await $fetch<{ data: DocumentRow[] }>(withCliente('/api/documents'))).data
    if (tab === 'aprobaciones')
      approvals.value = (await $fetch<{ data: Approval[] }>(withCliente('/api/approvals'))).data
    if (tab === 'facturacion')
      invoices.value = (
        await $fetch<{ data: Invoice[] }>(withCliente('/api/billing/invoices'))
      ).data
    if (tab === 'inicio') {
      const [t, d, a, i, b] = await Promise.all([
        $fetch<{ data: Task[] }>(withCliente('/api/tasks')),
        $fetch<{ data: DocumentRow[] }>(withCliente('/api/documents')),
        $fetch<{ data: Approval[] }>(withCliente('/api/approvals')),
        $fetch<{ data: Invoice[] }>(withCliente('/api/billing/invoices')),
        $fetch<{ data: Brief }>(withCliente('/api/brief')),
      ])
      tasks.value = t.data
      documents.value = d.data
      approvals.value = a.data
      invoices.value = i.data
      brief.value = b.data
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => loadTab('inicio'))

function onDeskNavigate(target: string) {
  loadTab(target as Tab)
}

async function toggleTask(task: Task) {
  await $fetch(`/api/tasks/${task.id}`, {
    method: 'PATCH',
    body: { status: task.status === 'done' ? 'todo' : 'done' },
  })
  await loadTab('tareas')
}

async function approve(approval: Approval) {
  await $fetch(`/api/approvals/${approval.id}`, { method: 'PATCH', body: { status: 'approved' } })
  await loadTab('aprobaciones')
}

async function requestChanges(approval: Approval) {
  const comment = changeComment.value[approval.id]?.trim()
  if (!comment) return
  await $fetch(`/api/approvals/${approval.id}`, {
    method: 'PATCH',
    body: { status: 'changes_requested', comment },
  })
  delete changeComment.value[approval.id]
  await loadTab('aprobaciones')
}

function approvalVariant(status: string): 'curso' | 'rojo' | 'prox' {
  if (status === 'approved') return 'curso'
  if (status === 'changes_requested') return 'rojo'
  return 'prox'
}
function approvalLabel(status: string): string {
  if (status === 'approved') return t('workspace.client.aprobaciones.statusApproved') as string
  if (status === 'changes_requested')
    return t('workspace.client.aprobaciones.statusChanges') as string
  return t('workspace.client.aprobaciones.statusPending') as string
}

// --- equipo-only: create controls, reusing the already-built equipo-only endpoints ---

const newTask = reactive({ title: '', owner: 'cliente' as 'cliente' | 'equipo' })
async function createTask() {
  if (!newTask.title.trim()) return
  await $fetch('/api/tasks', {
    method: 'POST',
    body: { clienteId: props.clienteId, owner: newTask.owner, title: newTask.title },
  })
  newTask.title = ''
  await loadTab('tareas')
}

const newApproval = reactive({ title: '', detail: '' })
async function createApproval() {
  if (!newApproval.title.trim()) return
  await $fetch('/api/approvals', {
    method: 'POST',
    body: {
      clienteId: props.clienteId,
      title: newApproval.title,
      detail: newApproval.detail || undefined,
    },
  })
  newApproval.title = ''
  newApproval.detail = ''
  await loadTab('aprobaciones')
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
  await loadTab('documentos')
}

// --- upload control (any role), now wired to both the file input and real drag-and-drop ---

const uploadCategory = ref('general')
const uploading = ref(false)
const dragOver = ref(false)

async function uploadOneFile(file: File) {
  uploading.value = true
  try {
    const category = uploadCategory.value.trim() || 'general'
    const path = `${props.clienteId}/client_upload/${category}/${Date.now()}-${file.name}`
    const { error } = await supabase.storage.from('client-files').upload(path, file)
    if (error) throw error
    await $fetch('/api/documents', {
      method: 'POST',
      body: {
        clienteId: props.clienteId,
        direction: 'client_upload',
        category,
        bucketPath: path,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      },
    })
    await loadTab('documentos')
  } finally {
    uploading.value = false
  }
}

async function uploadFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  await uploadOneFile(file)
  input.value = ''
}

async function onDrop(event: DragEvent) {
  dragOver.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) await uploadOneFile(file)
}

function documentVariant(status: string): 'curso' | 'rojo' | 'pend' | 'prox' {
  if (status === 'approved') return 'curso'
  if (status === 'changes_requested') return 'rojo'
  if (status === 'requested') return 'pend'
  return 'prox'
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
const projectPercent = computed(() =>
  tasks.value.length ? Math.round((doneTasks.value / tasks.value.length) * 100) : 0
)
const pendingTasks = computed(() => tasks.value.filter((t) => t.status !== 'done'))
const pendingApprovals = computed(() => approvals.value.filter((a) => a.status === 'pending'))
const pendingDocs = computed(() => documents.value.filter((d) => d.status === 'requested'))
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
  telefono: nextInvoice.value ? '!' : '',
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
      actions: [{ label: dk('laptop.action'), target: 'tareas', primary: true }],
    },
    corcho: {
      n: 6,
      nombre: dk('corcho.nombre'),
      body: pendingApprovals.value.length
        ? `<span class="label suave">${dk('corcho.label')}</span><h3>${dk('corcho.pending', { n: pendingApprovals.value.length })}</h3><div class="dk-notas">${pendingApprovals.value
            .map(
              (a) =>
                `<div class="dk-nota" style="--c:var(--ws-lima)"><span class="label">${dk('corcho.notaLabel')}</span><b>${a.title}</b></div>`
            )
            .join('')}</div>`
        : `<span class="label suave">${dk('corcho.label')}</span><h3>${dk('corcho.allDone')}</h3>`,
      actions: [{ label: dk('corcho.action'), target: 'aprobaciones', primary: true }],
    },
    cuaderno: {
      n: 1,
      nombre: dk('cuaderno.nombre'),
      body: pendingTasks.value.length
        ? `<span class="label suave">${dk('cuaderno.label')}</span><h3>${dk('cuaderno.pending', { n: pendingTasks.value.length })}</h3><div class="dk-lista">${pendingTasks.value
            .slice(0, 5)
            .map((task) => `<div><div><b>${task.title}</b></div></div>`)
            .join('')}</div>`
        : `<span class="label suave">${dk('cuaderno.label')}</span><h3>${dk('cuaderno.allDone')}</h3>`,
      actions: [{ label: dk('cuaderno.action'), target: 'tareas', primary: true }],
    },
    carpeta: {
      n: 4,
      nombre: dk('carpeta.nombre'),
      body: pendingDocs.value.length
        ? `<span class="label suave">${dk('carpeta.labelPending')}</span><h3>${dk('carpeta.pending', { n: pendingDocs.value.length })}</h3>`
        : `<span class="label suave">${dk('carpeta.labelDefault')}</span><h3>${dk('carpeta.allSent')}</h3>`,
      actions: [{ label: dk('carpeta.action'), target: 'documentos', primary: true }],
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
      body: nextInvoice.value
        ? `<span class="label suave">${dk('telefono.labelPending')}</span><h3>${nextInvoice.value.concept}</h3>`
        : `<span class="label suave">${dk('telefono.labelDefault')}</span><h3>${dk('telefono.noPending')}</h3>`,
      actions: [{ label: dk('telefono.action'), target: 'facturacion', primary: true }],
    },
    camara: {
      n: 2,
      nombre: dk('camara.nombre'),
      body: documents.value.length
        ? `<span class="label suave">${dk('camara.label')}</span><h3>${dk('camara.count', { n: documents.value.length })}</h3>`
        : `<span class="label suave">${dk('camara.labelDefault')}</span><h3>${dk('camara.none')}</h3>`,
      actions: [{ label: dk('camara.action'), target: 'documentos', primary: true }],
    },
  }
})
</script>

<template>
  <div class="workspace-body">
    <section
      v-if="loading"
      class="estado"
    >
      {{ t('workspace.common.loading') }}
    </section>

    <section
      v-else-if="activeTab === 'inicio'"
      class="panel panel--ancho"
    >
      <div class="kpis">
        <KpiTile
          :label="t('workspace.client.inicio.kpiTareasPendientes') as string"
          :value="pendingTasks.length"
        />
        <KpiTile
          :label="t('workspace.client.inicio.kpiAprobaciones') as string"
          :value="pendingApprovals.length"
          :detail="t('workspace.client.inicio.kpiAprobacionesDetail') as string"
        />
        <KpiTile
          :label="t('workspace.client.inicio.kpiAvance') as string"
          :value="`${projectPercent}%`"
          :detail="t('workspace.client.inicio.kpiAvanceDetail') as string"
        />
      </div>
      <DeskScene
        :subtitle="t('workspace.client.inicio.deskSubtitle') as string"
        :datos="deskDatos"
        :objects="deskObjects"
        @navigate="onDeskNavigate"
      />
    </section>

    <section
      v-else-if="activeTab === 'tareas'"
      class="panel"
    >
      <PageHeader
        :title="t('workspace.client.tareas.title') as string"
        :description="t('workspace.client.tareas.description') as string"
      />
      <div class="grid-2">
        <BaseCard>
          <div class="t-head">
            <h2>{{ t('workspace.client.tareas.yourTurn') }}</h2>
          </div>
          <p
            v-if="!clientTasks.length"
            class="vacio"
          >
            {{ t('workspace.client.tareas.noneYours') }}
          </p>
          <div
            v-for="task in clientTasks"
            :key="task.id"
            class="accion"
            :class="{ hecha: task.status === 'done' }"
          >
            <span class="ic"><BaseIcon :name="taskIcon(task)" /></span>
            <div>
              <b>{{ task.title }}</b>
              <small v-if="task.detail">{{ task.detail }}</small>
            </div>
            <div class="der">
              <StatusChip
                v-if="task.status === 'done'"
                variant="hecho"
                >{{ t('workspace.client.tareas.done') }}
              </StatusChip>
              <button
                v-else
                type="button"
                class="btn-mini"
                @click="toggleTask(task)"
              >
                {{ t('workspace.client.tareas.markDone') }}
              </button>
            </div>
          </div>
        </BaseCard>

        <BaseCard>
          <div class="t-head">
            <h2>{{ t('workspace.client.tareas.orpheusTurn') }}</h2>
          </div>
          <p
            v-if="!teamTasks.length"
            class="vacio"
          >
            {{ t('workspace.client.tareas.noneOrpheus') }}
          </p>
          <div
            v-for="task in teamTasks"
            :key="task.id"
            class="accion"
            :class="{ hecha: task.status === 'done' }"
          >
            <span class="ic"><BaseIcon :name="taskIcon(task)" /></span>
            <div>
              <b>{{ task.title }}</b>
              <small v-if="task.detail">{{ task.detail }}</small>
            </div>
            <div class="der">
              <StatusChip :variant="task.status === 'done' ? 'hecho' : 'prox'">
                {{ task.status === 'done' ? t('workspace.client.tareas.delivered') : task.status }}
              </StatusChip>
            </div>
          </div>
        </BaseCard>
      </div>

      <BaseCard v-if="isEquipo">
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
      v-else-if="activeTab === 'documentos'"
      class="panel"
    >
      <PageHeader
        :title="t('workspace.client.documentos.title') as string"
        :description="t('workspace.client.documentos.description') as string"
      />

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

      <BaseCard>
        <div class="t-head">
          <h2>{{ t('workspace.client.documentos.yourDocs') }}</h2>
        </div>
        <p
          v-if="!documents.length"
          class="vacio"
        >
          {{ t('workspace.client.documentos.noneYet') }}
        </p>
        <div
          v-else
          class="tabla-wrap"
        >
          <table>
            <thead>
              <tr>
                <th>{{ t('workspace.client.documentos.colFile') }}</th>
                <th>{{ t('workspace.client.documentos.colStatus') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="doc in documents"
                :key="doc.id"
              >
                <td>
                  <span class="archivo-nombre">
                    <BaseIcon
                      name="doc"
                      :size="16"
                    />
                    {{
                      doc.fileName ??
                      `${t('workspace.client.documentos.requestedPrefix')} ${doc.category}`
                    }}
                  </span>
                </td>
                <td>
                  <StatusChip :variant="documentVariant(doc.status)">{{ doc.status }}</StatusChip>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </BaseCard>

      <BaseCard v-if="isEquipo">
        <form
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
    </section>

    <section
      v-else-if="activeTab === 'aprobaciones'"
      class="panel"
    >
      <PageHeader
        :title="t('workspace.client.aprobaciones.title') as string"
        :description="t('workspace.client.aprobaciones.description') as string"
      />
      <p
        v-if="!approvals.length"
        class="vacio"
      >
        {{ t('workspace.client.aprobaciones.noneYet') }}
      </p>
      <div class="cards">
        <BaseCard
          v-for="approval in approvals"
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
            <h2>{{ approval.title }}</h2>
            <StatusChip :variant="approvalVariant(approval.status)">
              {{ approvalLabel(approval.status) }}
            </StatusChip>
          </div>
          <p
            v-if="approval.detail"
            class="suave"
          >
            {{ approval.detail }}
          </p>
          <div
            v-if="approval.status === 'pending'"
            class="acciones"
          >
            <button
              type="button"
              class="btn-mini"
              @click="approve(approval)"
            >
              {{ t('workspace.client.aprobaciones.approve') }}
            </button>
            <input
              v-model="changeComment[approval.id]"
              type="text"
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
          <p
            v-else-if="approval.comment"
            class="suave"
          >
            <b>{{ t('workspace.client.aprobaciones.commentLabel') }}</b> {{ approval.comment }}
          </p>
        </BaseCard>
      </div>

      <BaseCard v-if="isEquipo">
        <form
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
          <button
            type="submit"
            class="btn-mini"
          >
            {{ t('workspace.client.aprobaciones.addButton') }}
          </button>
        </form>
      </BaseCard>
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
                        invoice.status
                      }}</StatusChip>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </BaseCard>
        </div>

        <BaseCard>
          <div class="t-head">
            <h2>{{ t('workspace.client.facturacion.fiscalTitle') }}</h2>
          </div>
          <p class="vacio">{{ t('workspace.client.facturacion.fiscalNone') }}</p>
        </BaseCard>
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
  font: 700 17px / 1.2 var(--font-primary);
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
  aspect-ratio: 16 / 10;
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
</style>
