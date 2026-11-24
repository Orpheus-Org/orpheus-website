<script setup lang="ts">
/**
 * The five-tab client workspace (tareas/documentos/aprobaciones/brief/
 * facturación) — extracted from `/portal/index.vue` (phase 2) so it can be
 * reused both by a client's own `/portal` session and by `/preview/[id]`,
 * where `equipo` views any client's workspace under their own session.
 * `equipo` viewers additionally get small inline "create" controls per tab
 * (tasks/approvals/document-requests) — the same equipo-only endpoints
 * already used server-side, just newly wired to a form.
 */
const props = defineProps<{ clienteId: string }>()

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

const supabase = useSupabaseClient()

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
const isEquipo = computed(() => meResponse.value?.data?.role === 'equipo')

type Tab = 'tareas' | 'documentos' | 'aprobaciones' | 'brief' | 'facturacion'
const TABS: { id: Tab; label: string }[] = [
  { id: 'tareas', label: 'Tareas' },
  { id: 'documentos', label: 'Documentos' },
  { id: 'aprobaciones', label: 'Aprobaciones' },
  { id: 'brief', label: 'Brief' },
  { id: 'facturacion', label: 'Facturación' },
]

const activeTab = ref<Tab>('tareas')
const loading = ref(false)
const tasks = ref<Task[]>([])
const documents = ref<DocumentRow[]>([])
const approvals = ref<Approval[]>([])
const invoices = ref<Invoice[]>([])
const changeComment = ref<Record<string, string>>({})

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
  } finally {
    loading.value = false
  }
}

onMounted(() => loadTab('tareas'))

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

// --- upload control (any role) — the one piece of phase 2 never wired to a form ---

const uploadCategory = ref('general')
const uploading = ref(false)
async function uploadFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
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
    input.value = ''
  }
}
</script>

<template>
  <div class="workspace-body">
    <nav class="tabs">
      <button
        v-for="t in TABS"
        :key="t.id"
        type="button"
        class="tab"
        :class="{ active: activeTab === t.id }"
        @click="loadTab(t.id)"
      >
        {{ t.label }}
      </button>
    </nav>

    <section
      v-if="loading"
      class="estado"
    >
      Cargando…
    </section>

    <section
      v-else-if="activeTab === 'tareas'"
      class="panel"
    >
      <p
        v-if="!tasks.length"
        class="vacio"
      >
        Sin tareas por ahora.
      </p>
      <ul class="lista">
        <li
          v-for="task in tasks"
          :key="task.id"
          class="fila"
        >
          <label class="check">
            <input
              type="checkbox"
              :checked="task.status === 'done'"
              @change="toggleTask(task)"
            />
            <span>{{ task.title }}</span>
          </label>
          <span class="meta">{{ task.status }}</span>
        </li>
      </ul>

      <form
        v-if="isEquipo"
        class="mini-form"
        @submit.prevent="createTask"
      >
        <input
          v-model="newTask.title"
          type="text"
          placeholder="Nueva tarea"
          class="input-mini"
        />
        <select
          v-model="newTask.owner"
          class="input-mini"
        >
          <option value="cliente">cliente</option>
          <option value="equipo">equipo</option>
        </select>
        <button
          type="submit"
          class="btn-mini"
        >
          + tarea
        </button>
      </form>
    </section>

    <section
      v-else-if="activeTab === 'documentos'"
      class="panel"
    >
      <p
        v-if="!documents.length"
        class="vacio"
      >
        No hay documentos todavía.
      </p>
      <ul class="lista">
        <li
          v-for="doc in documents"
          :key="doc.id"
          class="fila"
        >
          <span>{{ doc.fileName ?? `(solicitado) ${doc.category}` }}</span>
          <span class="meta">{{ doc.status }}</span>
        </li>
      </ul>

      <div class="mini-form">
        <input
          v-model="uploadCategory"
          type="text"
          placeholder="Categoría"
          class="input-mini"
        />
        <input
          type="file"
          :disabled="uploading"
          @change="uploadFile"
        />
      </div>

      <form
        v-if="isEquipo"
        class="mini-form"
        @submit.prevent="requestDocument"
      >
        <input
          v-model="newDocRequest.category"
          type="text"
          placeholder="Solicitar documento (categoría)"
          class="input-mini"
        />
        <button
          type="submit"
          class="btn-mini"
        >
          solicitar
        </button>
      </form>
    </section>

    <section
      v-else-if="activeTab === 'aprobaciones'"
      class="panel"
    >
      <p
        v-if="!approvals.length"
        class="vacio"
      >
        No hay aprobaciones pendientes.
      </p>
      <ul class="lista">
        <li
          v-for="approval in approvals"
          :key="approval.id"
          class="fila fila--aprobacion"
        >
          <div>
            <p class="titulo">{{ approval.title }}</p>
            <p
              v-if="approval.detail"
              class="detalle"
            >
              {{ approval.detail }}
            </p>
          </div>
          <template v-if="approval.status === 'pending'">
            <div class="acciones">
              <button
                type="button"
                class="btn-mini"
                @click="approve(approval)"
              >
                Aprobar
              </button>
              <input
                v-model="changeComment[approval.id]"
                type="text"
                placeholder="Comentario para cambios"
                class="input-mini"
              />
              <button
                type="button"
                class="btn-mini"
                @click="requestChanges(approval)"
              >
                Pedir cambios
              </button>
            </div>
          </template>
          <span
            v-else
            class="meta"
            >{{ approval.status }}
          </span>
        </li>
      </ul>

      <form
        v-if="isEquipo"
        class="mini-form"
        @submit.prevent="createApproval"
      >
        <input
          v-model="newApproval.title"
          type="text"
          placeholder="Nueva aprobación"
          class="input-mini"
        />
        <input
          v-model="newApproval.detail"
          type="text"
          placeholder="Detalle (opcional)"
          class="input-mini"
        />
        <button
          type="submit"
          class="btn-mini"
        >
          + aprobación
        </button>
      </form>
    </section>

    <section
      v-else-if="activeTab === 'brief'"
      class="panel"
    >
      <ClientBriefForm :cliente-id="clienteId" />
    </section>

    <section
      v-else-if="activeTab === 'facturacion'"
      class="panel"
    >
      <p
        v-if="!invoices.length"
        class="vacio"
      >
        Sin facturas todavía.
      </p>
      <ul class="lista">
        <li
          v-for="invoice in invoices"
          :key="invoice.id"
          class="fila"
        >
          <span>{{ invoice.concept }}</span>
          <span class="meta">
            {{ (invoice.subtotal / 100).toFixed(2) }} {{ invoice.currency.toUpperCase() }} ·
            {{ invoice.status }}
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.workspace-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.tab {
  border: 1.5px solid color-mix(in srgb, var(--color-brand-base) 30%, transparent);
  border-radius: 999px;
  height: 34px;
  padding: 0 16px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tab.active {
  border-color: var(--color-brand-base);
  font-weight: 600;
}
.panel {
  max-width: 720px;
}
.vacio {
  color: color-mix(in srgb, var(--color-brand-base) 60%, transparent);
}
.lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.fila {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--color-brand-base) 15%, transparent);
}
.fila--aprobacion {
  flex-direction: column;
  align-items: stretch;
}
.check {
  display: flex;
  align-items: center;
  gap: 8px;
}
.meta {
  font-size: 13px;
  color: color-mix(in srgb, var(--color-brand-base) 60%, transparent);
}
.titulo {
  margin: 0;
  font-weight: 600;
}
.detalle {
  margin: 4px 0 0;
  font-size: 14px;
  color: color-mix(in srgb, var(--color-brand-base) 70%, transparent);
}
.acciones {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}
.mini-form {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px dashed color-mix(in srgb, var(--color-brand-base) 20%, transparent);
  flex-wrap: wrap;
}
.btn-mini {
  border: 1.5px solid var(--color-brand-base);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.input-mini {
  flex: 1;
  min-width: 160px;
  height: 32px;
  border-radius: 999px;
  border: 1.5px solid color-mix(in srgb, var(--color-brand-base) 30%, transparent);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  padding: 0 12px;
}
.estado {
  color: color-mix(in srgb, var(--color-brand-base) 60%, transparent);
}
</style>
