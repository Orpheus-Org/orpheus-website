<script setup lang="ts">
/**
 * The content and production workspace (portal mock, the production panels and
 * a client folder's content calendar): Mi espacio with the illustrated desk,
 * the shooting and delivery calendar, scripts, clients' material and the
 * content calendar. Producción has all of it; Dirección reaches the four
 * screens from its own console.
 *
 * One request (`GET /api/production`) carries everything; every change answers
 * with the whole workspace again, so the screens never drift apart.
 */
import {
  type DeskDatos,
  type DeskObjectDef,
  type DeskObjectId,
  escDesk,
} from '~/composables/useEscritorio'
import { brandConfig } from '~/config/brand'
import {
  type MaterialFolder,
  type ProductionSection,
  type ProductionState,
  SCRIPT_STATE_TONE,
  SHOOT_TYPE_TONE,
} from '~/config/production'
import { navIds, teamNav, type TeamRole } from '~/config/workspaceNav'
import { addDays } from '~/utils/collections'
import { mexicoToday, shortDay } from '~/utils/salesFormat'

import '~/assets/css/team-panels.css'

const props = defineProps<{ teamRole: TeamRole | null; section: ProductionSection }>()
const emit = defineEmits<{ navigate: [section: ProductionSection] }>()

const { t } = useLocale()
const tp = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.produccion.${key}`, params) as string

const sections = computed(() => navIds(teamNav(props.teamRole)))

const state = ref<ProductionState | null>(null)
const loadFailed = ref(false)
async function load() {
  loadFailed.value = false
  try {
    state.value = (await $fetch<{ data: ProductionState }>('/api/production')).data
    if (!state.value.clientes.some((c) => c.id === clienteId.value))
      clienteId.value = state.value.clientes[0]?.id ?? ''
  } catch {
    loadFailed.value = true
  }
}
onMounted(load)
// Coming back to the desk reads again: the rest of the team works here too.
watch(
  () => props.section,
  (section) => {
    if (section === 'espacio') void load()
  }
)

// --- what one screen asks of another ---
/** The client whose calendar and material are on screen. */
const clienteId = ref('')
const scriptOpen = ref<string | null>(null)
const shootPreset = ref<{ scriptId: string } | null>(null)
const folderPreset = ref<MaterialFolder | null>(null)
function openScript(scriptId: string) {
  scriptOpen.value = scriptId
  emit('navigate', 'guiones')
}
function scheduleScript(scriptId: string) {
  shootPreset.value = { scriptId }
  emit('navigate', 'rodajes')
}
function uploadDelivery(id: string) {
  clienteId.value = id
  folderPreset.value = 'externo'
  emit('navigate', 'material')
}

// --- Mi espacio ---
const today = mexicoToday()
const weekEnd = addDays(today, 7)
const empresaOf = (id: string) => state.value?.clientes.find((c) => c.id === id)?.empresa ?? ''
const scripts = computed(() => state.value?.guiones ?? [])
const toRecord = computed(() => scripts.value.filter((g) => g.estado === 'aprobado'))
const toApprove = computed(() => scripts.value.filter((g) => g.estado === 'por_aprobar'))
const recordedPct = computed(() =>
  scripts.value.length
    ? Math.round(
        (scripts.value.filter((g) => g.estado === 'grabado').length / scripts.value.length) * 100
      )
    : 0
)
const upcoming = computed(() =>
  (state.value?.rodajes ?? []).filter((r) => !r.hecho && r.fecha >= today)
)
const thisWeek = computed(() => upcoming.value.filter((r) => r.fecha <= weekEnd))
const recordings = computed(() => thisWeek.value.filter((r) => r.tipo !== 'entrega'))
const deliveries = computed(() => upcoming.value.filter((r) => r.tipo === 'entrega'))
const editing = computed(() =>
  (state.value?.material ?? []).filter(
    (f) => !f.deCliente && !f.visible && f.carpeta === 'editados'
  )
)
const recentFiles = computed(
  () => (state.value?.material ?? []).filter((f) => f.fecha >= addDays(today, -7)).length
)
const typeName = (tipo: string) => tp(`shootType.${tipo}`)

const deskDatos = computed<DeskDatos>(() => ({
  quien: tp('espacio.desk.quien'),
  pct: recordedPct.value,
  proyecto: tp('espacio.desk.proyecto'),
  pantallaLabel: tp('espacio.desk.pantalla'),
  pie: tp('espacio.desk.pie', { guiones: toRecord.value.length, fechas: upcoming.value.length }),
  lineaCol: brandConfig.light.secondary,
  notas: 0,
  bolsas: 0,
  cuaderno: toRecord.value.length + toApprove.value.length,
  cuadernoLabel: tp('espacio.desk.cuadernoLabel'),
  carpeta: state.value?.clientes.length ?? 0,
  carpetaLabel: tp('espacio.desk.carpetaLabel'),
  telefono: '',
  tazaLabel: tp('espacio.desk.tazaLabel'),
  camara: tp('espacio.desk.camaraLabel'),
}))

/** The desk draws these bodies as HTML: everything that comes from data goes
 * through `escDesk`. */
const deskObjects = computed<Partial<Record<DeskObjectId, DeskObjectDef>>>(() => {
  const dk = (path: string, params?: Record<string, string | number>) =>
    tp(`espacio.desk.${path}`, params)
  const none = (text: string) => `<p class="suave">${text}</p>`
  const objects: Partial<Record<DeskObjectId, DeskObjectDef>> = {
    laptop: {
      n: 2,
      nombre: dk('laptop.nombre'),
      dark: true,
      body: `<span class="label suave">${dk('laptop.label')}</span><h3>${dk('laptop.count', { n: editing.value.length })}</h3>
        <div class="dk-lista">${
          editing.value
            .slice(0, 5)
            .map(
              (file) =>
                `<div><div><b>${escDesk(file.nombre)}</b><small>${escDesk(empresaOf(file.clienteId))}</small></div></div>`
            )
            .join('') || none(dk('laptop.none'))
        }</div>`,
      actions: [{ label: dk('laptop.action'), target: 'material', primary: true }],
    },
    cuaderno: {
      n: 2,
      nombre: dk('cuaderno.nombre'),
      body: `<span class="label suave">${dk('cuaderno.label')}</span><h3>${dk('cuaderno.count', { n: toRecord.value.length })}</h3>
        <div class="dk-lista">${
          [...toRecord.value, ...toApprove.value]
            .slice(0, 6)
            .map(
              (script) =>
                `<div><div><b>${escDesk(script.titulo)}</b><small>${escDesk(empresaOf(script.clienteId))} · ${script.formato}${script.duracion ? ` · ${escDesk(script.duracion)}` : ''}</small></div><span class="suave">${tp(`scriptState.${script.estado}`)}</span></div>`
            )
            .join('') || none(dk('cuaderno.none'))
        }</div>`,
      actions: [{ label: dk('cuaderno.action'), target: 'guiones', primary: true }],
    },
    camara: {
      n: 5,
      nombre: dk('camara.nombre'),
      body: `<span class="label suave">${dk('camara.label')}</span><h3>${dk('camara.title')}</h3>
        <div class="dk-lista">${
          upcoming.value
            .slice(0, 6)
            .map(
              (shoot) =>
                `<div><div><b>${escDesk(shoot.titulo)}</b><small>${escDesk(empresaOf(shoot.clienteId))} · ${shoot.hora}${shoot.lugar ? ` · ${escDesk(shoot.lugar)}` : ''}</small></div><span>${shortDay(shoot.fecha)} · ${typeName(shoot.tipo)}</span></div>`
            )
            .join('') || none(dk('camara.none'))
        }</div>`,
      actions: [{ label: dk('camara.action'), target: 'rodajes', primary: true }],
    },
    taza: {
      n: 3,
      nombre: dk('taza.nombre'),
      body: `<span class="label suave">${dk('taza.label')}</span><h3>${dk('taza.nombre')}</h3>
        <div class="dk-lista">${
          thisWeek.value
            .map(
              (shoot) =>
                `<div><div><b>${typeName(shoot.tipo)} · ${escDesk(shoot.titulo)}</b><small>${escDesk(empresaOf(shoot.clienteId))}${shoot.lugar ? ` · ${escDesk(shoot.lugar)}` : ''}</small></div><span>${shortDay(shoot.fecha)} · ${shoot.hora}</span></div>`
            )
            .join('') || none(dk('taza.none'))
        }</div>`,
      actions: [{ label: dk('taza.action'), target: 'rodajes', primary: true }],
    },
    carpeta: {
      n: 4,
      nombre: dk('carpeta.nombre'),
      body: `<span class="label suave">${dk('carpeta.label')}</span><h3>${dk('carpeta.count', { n: state.value?.clientes.length ?? 0 })}</h3>
        <div class="dk-lista">${(state.value?.clientes ?? [])
          .map((cliente) => {
            const n = (state.value?.material ?? []).filter((f) => f.clienteId === cliente.id).length
            return `<div><div><b>${escDesk(cliente.empresa)}</b></div><span class="suave">${dk('carpeta.files', { n })}</span></div>`
          })
          .join('')}</div>`,
      actions: [{ label: dk('carpeta.action'), target: 'material', primary: true }],
    },
  }
  // An object only offers the way to a section this role actually has.
  for (const object of Object.values(objects))
    object.actions = object.actions.filter((a) => sections.value.includes(a.target))
  return objects
})
function onDeskNavigate(target: string) {
  if (sections.value.includes(target)) emit('navigate', target as ProductionSection)
}
</script>

<template>
  <div
    class="produccion team-panels"
    :data-seccion-produccion="section"
  >
    <PageHeader
      :title="
        section === 'espacio' ? tp('espacio.title') : (t(`workspace.nav.${section}`) as string)
      "
      :description="tp(`${section}.header`)"
    />
    <p
      v-if="loadFailed"
      class="error"
      role="alert"
    >
      {{ tp('loadError') }}
    </p>
    <p
      v-else-if="!state"
      class="suave"
    >
      {{ tp('loading') }}
    </p>

    <template v-else>
      <template v-if="section === 'espacio'">
        <div class="kpis">
          <KpiTile
            :label="tp('espacio.kpiGrabaciones')"
            :value="recordings.length"
            :detail="tp('espacio.kpiGrabacionesDetail')"
          />
          <KpiTile
            :label="tp('espacio.kpiEntrega')"
            :value="deliveries[0] ? shortDay(deliveries[0].fecha) : '—'"
            :detail="
              deliveries[0]
                ? tp('espacio.kpiEntregaDetail', {
                    empresa: empresaOf(deliveries[0].clienteId),
                    n: deliveries.length,
                  })
                : tp('espacio.kpiEntregaNone')
            "
          />
          <KpiTile
            :label="tp('espacio.kpiGuiones')"
            :value="toRecord.length"
            :detail="tp('espacio.kpiGuionesDetail', { n: toApprove.length })"
          />
          <KpiTile
            :label="tp('espacio.kpiMaterial')"
            :value="recentFiles"
            :detail="tp('espacio.kpiMaterialDetail')"
          />
        </div>
        <DeskScene
          :subtitle="tp('espacio.header')"
          :datos="deskDatos"
          :objects="deskObjects"
          @navigate="onDeskNavigate"
        />
        <div class="grid-2">
          <BaseCard data-seccion="semana">
            <div class="t-head">
              <h2 class="v-titulo">{{ tp('espacio.week') }}</h2>
              <button
                type="button"
                class="btn-chico"
                @click="emit('navigate', 'rodajes')"
              >
                {{ tp('espacio.seeCalendar') }}
              </button>
            </div>
            <div class="lista">
              <div
                v-for="shoot in thisWeek"
                :key="shoot.id"
                class="fila"
              >
                <div>
                  <b>{{ shoot.titulo }}</b>
                  <small
                    >{{ empresaOf(shoot.clienteId) }} · {{ shortDay(shoot.fecha) }} ·
                    {{ shoot.hora }}</small
                  >
                </div>
                <ToneChip :tone="SHOOT_TYPE_TONE[shoot.tipo]">{{ typeName(shoot.tipo) }}</ToneChip>
              </div>
              <p
                v-if="!thisWeek.length"
                class="vacio"
              >
                {{ tp('espacio.noWeek') }}
              </p>
            </div>
          </BaseCard>
          <BaseCard data-seccion="guiones-pendientes">
            <div class="t-head">
              <h2 class="v-titulo">{{ tp('espacio.scripts') }}</h2>
              <button
                type="button"
                class="btn-chico"
                @click="emit('navigate', 'guiones')"
              >
                {{ tp('espacio.seeScripts') }}
              </button>
            </div>
            <div class="lista">
              <div
                v-for="script in [...toRecord, ...toApprove]"
                :key="script.id"
                class="fila"
              >
                <div>
                  <b>{{ script.titulo }}</b>
                  <small>{{ empresaOf(script.clienteId) }} · {{ script.formato }}</small>
                </div>
                <ToneChip :tone="SCRIPT_STATE_TONE[script.estado]">{{
                  tp(`scriptState.${script.estado}`)
                }}</ToneChip>
              </div>
              <p
                v-if="!toRecord.length && !toApprove.length"
                class="vacio"
              >
                {{ tp('espacio.noScripts') }}
              </p>
            </div>
          </BaseCard>
        </div>
      </template>

      <ProductionShoots
        v-else-if="section === 'rodajes'"
        :state="state"
        :today="today"
        :preset="shootPreset"
        @update="state = $event"
        @script="openScript"
        @deliver="uploadDelivery"
      />
      <ProductionScripts
        v-else-if="section === 'guiones'"
        v-model:open-id="scriptOpen"
        :state="state"
        :team-role="teamRole"
        @update="state = $event"
        @schedule="scheduleScript"
      />
      <ProductionMaterial
        v-else-if="section === 'material'"
        v-model:cliente-id="clienteId"
        :state="state"
        :folder-preset="folderPreset"
        @update="state = $event"
      />
      <ContentCalendar
        v-else-if="section === 'calendario'"
        v-model:cliente-id="clienteId"
        :state="state"
        :today="today"
        :team-role="teamRole"
        @update="state = $event"
      />
    </template>
  </div>
</template>
