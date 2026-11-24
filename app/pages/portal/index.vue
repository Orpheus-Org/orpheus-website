<script setup lang="ts">
/**
 * Role split, same deploy: `cliente` sessions get their own `ClientWorkspace`
 * (via `me.clienteId`); `equipo` sessions get the admin console below (client
 * list + "nuevo cliente") — `/preview/[id]` is where equipo actually manages
 * a given client, reusing the same `ClientWorkspace` with extra equipo-only
 * controls (see that component).
 */
import { DEMO_CLIENTE_ID } from '~/config/demoClient'

definePageMeta({ layout: 'portal' })

interface TeamMember {
  corto: string
  rol: string
  color: string
}
interface Me {
  userId: string
  role: 'cliente' | 'equipo'
  clienteId: string | null
  teamMember?: TeamMember | null
}
interface Cliente {
  id: string
  empresa: string
  contacto: string
  correo: string
  tipo: string
  linea: number
}

const supabase = useSupabaseClient()
const user = useSupabaseUser()

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
const me = computed(() => meResponse.value?.data ?? null)

const clientes = ref<Cliente[]>([])
const loadingClientes = ref(false)
async function loadClientes() {
  loadingClientes.value = true
  try {
    clientes.value = (await $fetch<{ data: Cliente[] }>('/api/clientes')).data
  } finally {
    loadingClientes.value = false
  }
}

watch(
  me,
  (value) => {
    if (value?.role === 'equipo') loadClientes()
  },
  { immediate: true }
)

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

    <ClientWorkspace
      v-if="me?.role === 'cliente' && me.clienteId"
      :cliente-id="me.clienteId"
    />

    <template v-else-if="me?.role === 'equipo'">
      <section class="panel admin-panel">
        <p
          v-if="me.teamMember"
          class="meta"
        >
          Hola, {{ me.teamMember.corto }}.
        </p>

        <h2>Clientes</h2>
        <p
          v-if="loadingClientes"
          class="estado"
        >
          Cargando…
        </p>
        <p
          v-else-if="!clientes.length"
          class="vacio"
        >
          Sin clientes todavía.
        </p>
        <ul class="lista">
          <li
            v-for="c in clientes"
            :key="c.id"
            class="fila"
          >
            <div>
              <p class="titulo">
                {{ c.empresa }}
                <span
                  v-if="c.id === DEMO_CLIENTE_ID"
                  class="badge"
                  >Demo
                </span>
              </p>
              <p class="detalle">{{ c.contacto }} · {{ c.correo }}</p>
            </div>
            <NuxtLink
              :to="`/preview/${c.id}`"
              class="btn-mini"
            >
              vista previa
            </NuxtLink>
          </li>
        </ul>

        <form
          class="nuevo-cliente"
          @submit.prevent="createCliente"
        >
          <h3>Nuevo cliente</h3>
          <input
            v-model="newCliente.empresa"
            placeholder="Empresa"
            class="input-mini"
            required
          />
          <input
            v-model="newCliente.contacto"
            placeholder="Contacto"
            class="input-mini"
            required
          />
          <input
            v-model="newCliente.correo"
            type="email"
            placeholder="Correo"
            class="input-mini"
            required
          />
          <input
            v-model="newCliente.iniciales"
            placeholder="Iniciales"
            class="input-mini"
            maxlength="3"
            required
          />
          <input
            v-model="newCliente.tipo"
            placeholder="Tipo"
            class="input-mini"
            required
          />
          <input
            v-model.number="newCliente.linea"
            type="number"
            min="1"
            placeholder="Línea"
            class="input-mini"
            required
          />
          <button
            type="submit"
            class="btn-mini"
            :disabled="creating"
          >
            crear cliente
          </button>
          <span
            v-if="createMessage"
            class="meta"
            >{{ createMessage }}
          </span>
        </form>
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
.panel {
  max-width: 720px;
}
.admin-panel h2 {
  margin: 0 0 12px;
  font-size: 18px;
}
.admin-panel h3 {
  margin: 0 0 12px;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: color-mix(in srgb, var(--color-brand-base) 70%, transparent);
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
.badge {
  display: inline-block;
  margin-left: 8px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border: 1px solid var(--color-brand-base);
  border-radius: 999px;
  padding: 1px 8px;
}
.nuevo-cliente {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px dashed color-mix(in srgb, var(--color-brand-base) 20%, transparent);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.nuevo-cliente h3 {
  flex-basis: 100%;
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
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
.input-mini {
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
