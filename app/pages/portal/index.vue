<script setup lang="ts">
/**
 * Client workspace shell — phase 2 MVP. Deliberately light: one page, five
 * tabs backed directly by the server/api/{tasks,documents,approvals,brief,
 * billing} routes, no attempt yet at the mock's full desktop/kanban look.
 * `equipo` sessions get a placeholder — the team-side console needs the
 * admin panel (still out of scope, see the phase-2 plan).
 */
definePageMeta({ layout: 'portal' })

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
interface Brief {
  status: string
  answers: Record<string, unknown>
}

const supabase = useSupabaseClient()
const user = useSupabaseUser()

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
const me = computed(() => meResponse.value?.data ?? null)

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
const brief = ref<Brief | null>(null)
const changeComment = ref<Record<string, string>>({})

async function loadTab(tab: Tab) {
  activeTab.value = tab
  loading.value = true
  try {
    if (tab === 'tareas') tasks.value = (await $fetch<{ data: Task[] }>('/api/tasks')).data
    if (tab === 'documentos')
      documents.value = (await $fetch<{ data: DocumentRow[] }>('/api/documents')).data
    if (tab === 'aprobaciones')
      approvals.value = (await $fetch<{ data: Approval[] }>('/api/approvals')).data
    if (tab === 'brief') brief.value = (await $fetch<{ data: Brief }>('/api/brief')).data
    if (tab === 'facturacion')
      invoices.value = (await $fetch<{ data: Invoice[] }>('/api/billing/invoices')).data
  } finally {
    loading.value = false
  }
}

watch(
  me,
  (value) => {
    if (value?.role === 'cliente') loadTab('tareas')
  },
  { immediate: true }
)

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

async function onLogout() {
  await supabase.auth.signOut()
  await navigateTo('/portal/login')
}
</script>

<template>
  <div class="workspace">
    <header class="top">
      <p class="bienvenida">{{ user?.email }}</p>
      <button
        type="button"
        class="salir"
        @click="onLogout"
      >
        cerrar sesión
      </button>
    </header>

    <template v-if="me?.role === 'cliente'">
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
              >{{ approval.status }}</span
            >
          </li>
        </ul>
      </section>

      <section
        v-else-if="activeTab === 'brief'"
        class="panel"
      >
        <p class="meta">Estado: {{ brief?.status ?? 'pendiente' }}</p>
        <p class="vacio">
          El formulario completo de brief se edita desde la página pública del brief; aquí solo se
          muestra el estado por ahora.
        </p>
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
    </template>

    <template v-else-if="me?.role === 'equipo'">
      <section class="panel">
        <p class="vacio">El panel de equipo todavía no existe — es un incremento aparte.</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.workspace {
  min-height: 100vh;
  background: var(--color-brand-background);
  color: var(--color-brand-base);
  font-family: var(--font-primary);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.bienvenida {
  margin: 0;
  font-weight: 500;
}
.salir {
  border: 1.5px solid var(--color-brand-base);
  border-radius: 999px;
  height: 36px;
  padding: 0 16px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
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
