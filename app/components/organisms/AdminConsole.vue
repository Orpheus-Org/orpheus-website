<script setup lang="ts">
/**
 * The admin side of the workspace (`/portal` as `equipo`) — three sections
 * (Mi espacio / Clientes y proyectos / Invitar cliente), restyled against
 * the portal mock's "Panel del equipo" using the shared design-system
 * primitives. Section switching is local component state, not routes — same
 * pattern as `ClientWorkspace.vue`'s tabs — since `WorkspaceShell`'s sidebar
 * nav (wired up separately) drives it via a `select` event once integrated.
 */
import {
  DESK_COL,
  type DeskDatos,
  type DeskObjectDef,
  type DeskObjectId,
} from '~/composables/useEscritorio'
import { DEMO_CLIENTE_ID } from '~/config/demoClient'

interface Cliente {
  id: string
  empresa: string
  contacto: string
  correo: string
  tipo: string
  linea: number
  progreso: number
  pendientes: number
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

type Section = 'espacio' | 'clientes' | 'invitar'
const activeSection = ref<Section>('espacio')

// Navigation lives in `WorkspaceShell`'s sidebar — `activeSection` is exposed so the
// parent page can drive section switching from its `select` event, same pattern as
// `ClientWorkspace.vue`'s `activeTab`. The nav item list itself is `ADMIN_SECTIONS` in
// `~/config/workspaceNav`, read directly by the parent so the sidebar renders on the
// first SSR pass without waiting for this component to mount.
defineExpose({ activeSection })

const clientes = ref<Cliente[]>([])
const loadingClientes = ref(false)
const misTareas = ref<MyTask[]>([])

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

onMounted(() => {
  loadClientes()
  loadMisTareas()
})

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
  else activeSection.value = target as Section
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
  proyecto: `Avance promedio de ${clientes.value.length} proyectos`,
  pantallaLabel: 'AGENCY ADMIN',
  pie: `${misTareasAbiertas.value} tareas abiertas a tu nombre · ${esperandoCliente.value} en espera del cliente`,
  lineaCol: DESK_COL[3]!,
  notas: esperandoCliente.value,
  bolsas: Math.min(4, clientes.value.length),
  cuaderno: misTareasAbiertas.value,
  cuadernoLabel: 'MIS TAREAS',
  carpeta: clientes.value.length,
  carpetaLabel: 'CLIENTES',
  telefono: '+',
  tazaLabel: 'SEMANA',
  camara: 'DEMO',
}))

const deskObjects = computed<Partial<Record<DeskObjectId, DeskObjectDef>>>(() => ({
  laptop: {
    n: 1,
    nombre: 'Avance general',
    dark: true,
    body: `<span class="label suave">Todo el equipo</span><h3>${avancePromedio.value}%</h3><p class="suave">avance promedio de ${clientes.value.length} proyectos</p>`,
    actions: [{ label: 'ver clientes', target: 'clientes', primary: true }],
  },
  corcho: {
    n: 6,
    nombre: 'Esperando al cliente',
    body: `<span class="label suave">Acciones y aprobaciones</span><h3>${esperandoCliente.value} en espera</h3>`,
    actions: [{ label: 'ver clientes', target: 'clientes', primary: true }],
  },
  cuaderno: {
    n: 1,
    nombre: 'Mis tareas',
    body: misTareas.value.length
      ? `<span class="label suave">A tu nombre</span><h3>${misTareasAbiertas.value} abiertas</h3><div class="dk-lista">${misTareas.value
          .slice(0, 5)
          .map((t) => `<div><div><b>${t.title}</b></div></div>`)
          .join('')}</div>`
      : `<span class="label suave">A tu nombre</span><h3>No tienes tareas abiertas</h3>`,
    actions: [],
  },
  telefono: {
    n: 5,
    nombre: 'Invitar cliente',
    body: `<span class="label suave">Cliente nuevo</span><h3>Invita a un cliente</h3><p class="suave">${clientes.value.length} clientes activos</p>`,
    actions: [{ label: 'invitar cliente', target: 'invitar', primary: true }],
  },
  taza: {
    n: 3,
    nombre: 'Mi semana',
    body: proximaSemana.value.length
      ? `<span class="label suave">Próximos 7 días</span><h3>${proximaSemana.value.length} entregas</h3>`
      : `<span class="label suave">Próximos 7 días</span><h3>Nada con fecha esta semana</h3>`,
    actions: [],
  },
  carpeta: {
    n: 4,
    nombre: 'Clientes',
    body: `<span class="label suave">Cuenta activos</span><h3>${clientes.value.length} clientes</h3>`,
    actions: [{ label: 'ver clientes y proyectos', target: 'clientes', primary: true }],
  },
  repisa: {
    n: 2,
    nombre: 'Proyectos activos',
    body: `<span class="label suave">Líneas de servicio</span><h3>${clientes.value.length} proyectos</h3>`,
    actions: [{ label: 'ver clientes y proyectos', target: 'clientes', primary: true }],
  },
  camara: {
    n: 2,
    nombre: 'Cliente demo',
    body: `<span class="label suave">Sandbox de pruebas</span><h3>Cliente Demo</h3><p class="suave">Prueba el formulario y la subida de archivos sin tocar datos reales.</p>`,
    actions: [{ label: 'ver cliente demo', target: `/preview/${DEMO_CLIENTE_ID}`, primary: true }],
  },
}))

const newCliente = reactive({
  empresa: '',
  contacto: '',
  correo: '',
  iniciales: '',
  tipo: '',
  linea: 1,
})
const creating = ref(false)
const createMessage = ref('')
async function createCliente() {
  creating.value = true
  createMessage.value = ''
  try {
    const res = await $fetch<{ data: { cliente: Cliente; inviteSent: boolean } }>('/api/clientes', {
      method: 'POST',
      body: { ...newCliente },
    })
    createMessage.value = res.data.inviteSent
      ? `Cliente creado. Invitación enviada a ${res.data.cliente.correo}.`
      : 'Cliente creado. Falta configurar la invitación automática — invita manualmente.'
    Object.assign(newCliente, {
      empresa: '',
      contacto: '',
      correo: '',
      iniciales: '',
      tipo: '',
      linea: 1,
    })
    await loadClientes()
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="admin-console">
    <section
      v-if="activeSection === 'espacio'"
      class="seccion seccion--ancha"
    >
      <PageHeader
        title="Mi espacio"
        description="Toca un objeto para acercarte a esa parte del trabajo."
      />
      <div class="kpis">
        <KpiTile
          label="Mis tareas abiertas"
          :value="misTareasAbiertas"
          detail="asignadas a ti"
        />
        <KpiTile
          label="Atrasadas"
          :value="atrasadas"
          detail="de tus tareas abiertas"
          :tone="atrasadas ? 'danger' : undefined"
        />
        <KpiTile
          label="Esperando al cliente"
          :value="esperandoCliente"
          detail="acciones y aprobaciones"
        />
        <KpiTile
          label="Avance promedio"
          :value="`${avancePromedio}%`"
          :detail="`de ${clientes.length} proyectos`"
        />
      </div>
      <DeskScene
        subtitle="Hola, equipo. Toca un objeto para acercarte a esa parte del trabajo."
        :datos="deskDatos"
        :objects="deskObjects"
        @navigate="onDeskNavigate"
      />
    </section>

    <section
      v-else-if="activeSection === 'clientes'"
      class="seccion"
    >
      <PageHeader title="Clientes y proyectos" />
      <BaseCard>
        <p
          v-if="loadingClientes"
          class="vacio"
        >
          Cargando…
        </p>
        <p
          v-else-if="!clientes.length"
          class="vacio"
        >
          Sin clientes todavía.
        </p>
        <div
          v-else
          class="tabla-wrap"
        >
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Proyecto</th>
                <th>Avance</th>
                <th class="num">Pendientes</th>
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
                  >
                    Demo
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
                <td>
                  <NuxtLink
                    :to="`/preview/${c.id}`"
                    class="btn-chico"
                  >
                    ver portal
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </BaseCard>

      <BaseCard>
        <h2>Actividad de clientes</h2>
        <p class="vacio">Sin actividad reciente todavía.</p>
      </BaseCard>
    </section>

    <section
      v-else-if="activeSection === 'invitar'"
      class="seccion"
    >
      <PageHeader title="Invitar cliente" />
      <BaseCard>
        <form
          class="form-cliente"
          @submit.prevent="createCliente"
        >
          <input
            v-model="newCliente.empresa"
            placeholder="Empresa"
            class="campo"
            required
          />
          <input
            v-model="newCliente.contacto"
            placeholder="Contacto"
            class="campo"
            required
          />
          <input
            v-model="newCliente.correo"
            type="email"
            placeholder="Correo"
            class="campo"
            required
          />
          <input
            v-model="newCliente.iniciales"
            placeholder="Iniciales"
            class="campo"
            maxlength="3"
            required
          />
          <input
            v-model="newCliente.tipo"
            placeholder="Tipo"
            class="campo"
            required
          />
          <input
            v-model.number="newCliente.linea"
            type="number"
            min="1"
            placeholder="Línea"
            class="campo"
            required
          />
          <button
            type="submit"
            class="btn-chico btn-prim"
            :disabled="creating"
          >
            invitar cliente
          </button>
          <p
            v-if="createMessage"
            class="suave"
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
.form-cliente {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
.campo {
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--ws-hairline);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  padding: 0 12px;
}
</style>
