<script setup lang="ts">
/**
 * The sales workspace (portal mock, the `V()` panels): Mi espacio with the
 * illustrated desk, the interest board, client briefs, the agenda, the price
 * list and commissions. Ventas has all of it; Dirección sees the board and
 * commissions, as sections of its own console.
 *
 * One request (`GET /api/leads`) carries everything; every change answers with
 * the whole workspace again, so the screens never drift apart.
 */
import {
  type DeskDatos,
  type DeskObjectDef,
  type DeskObjectId,
  escDesk,
} from '~/composables/useEscritorio'
import { brandConfig } from '~/config/brand'
import {
  type Appointment,
  APPOINTMENT_MODE_LABELS,
  APPOINTMENT_TYPE_LABELS,
  type AppointmentType,
  calendarUrl,
  COMMISSION_ADMIN_ROLES,
  isOpenStage,
  LEAD_CONVERT_ROLES,
  LEAD_STAGES,
  leadCommission,
  leadValue,
  type SalesSection,
  type SalesState,
} from '~/config/sales'
import { TARIFAS } from '~/config/tarifas'
import { navIds, teamNav, type TeamRole } from '~/config/workspaceNav'
import { mexicoToday, mxn, rango, shortDay } from '~/utils/salesFormat'

const props = defineProps<{ teamRole: TeamRole | null; section: SalesSection }>()
const emit = defineEmits<{ navigate: [section: SalesSection] }>()

const { t } = useLocale()
const tv = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.ventas.${key}`, params) as string

const sections = computed(() => navIds(teamNav(props.teamRole)))
const has = (section: SalesSection) => sections.value.includes(section)
const canEditScheme = computed(
  () => !!props.teamRole && COMMISSION_ADMIN_ROLES.includes(props.teamRole)
)
const canConvert = computed(() => !!props.teamRole && LEAD_CONVERT_ROLES.includes(props.teamRole))

const state = ref<SalesState | null>(null)
const loadFailed = ref(false)
async function load() {
  loadFailed.value = false
  try {
    state.value = (await $fetch<{ data: SalesState }>('/api/leads')).data
  } catch {
    loadFailed.value = true
  }
}
onMounted(load)
// Coming back to the desk or the board reads again: a prospect may have arrived
// from the site meanwhile.
watch(
  () => props.section,
  (section) => {
    if (section === 'espacio' || section === 'pipeline') void load()
  }
)

// --- what one screen asks of another ---
/** The brief that is open, as `lead:<id>` or `cliente:<id>`. */
const briefOpen = ref<string | null>(null)
const citaPreset = ref<{ leadId: string; tipo: AppointmentType } | null>(null)
function openBrief(leadId: string) {
  briefOpen.value = `lead:${leadId}`
  if (has('briefs')) emit('navigate', 'briefs')
}
function schedule(leadId: string) {
  citaPreset.value = { leadId, tipo: 'diagnostico' }
  emit('navigate', 'agenda')
}
/** For a role without the briefs section, the brief opens under the board. */
const inlineBrief = computed(() => {
  if (has('briefs') || !briefOpen.value?.startsWith('lead:')) return null
  return state.value?.leads.find((lead) => `lead:${lead.id}` === briefOpen.value) ?? null
})

// --- Mi espacio ---
const today = mexicoToday()
const leads = computed(() => state.value?.leads ?? [])
const active = computed(() => leads.value.filter((lead) => isOpenStage(lead.etapa)))
const hot = computed(() => active.value.filter((lead) => lead.interes === 'caliente'))
const closed = computed(() => leads.value.filter((lead) => !isOpenStage(lead.etapa)))
const won = computed(() => closed.value.filter((lead) => lead.etapa === 'ganado'))
const closeRate = computed(() =>
  closed.value.length ? Math.round((won.value.length / closed.value.length) * 100) : 0
)
const pipeline = computed(() =>
  active.value.reduce<[number, number]>(
    (sum, lead) => {
      const [min, max] = leadValue(lead)
      return [sum[0] + min, sum[1] + max]
    },
    [0, 0]
  )
)
const followUps = computed(() =>
  active.value
    .filter((lead) => lead.fechaAccion)
    .sort((a, b) => (a.fechaAccion! < b.fechaAccion! ? -1 : 1))
)
const nextAppointments = computed(() =>
  (state.value?.citas ?? []).filter((cita) => !cita.hecha && cita.fecha >= today)
)
const briefCount = computed(
  () =>
    leads.value.filter((lead) => lead.brief && !lead.clienteId).length +
    (state.value?.briefsClientes.length ?? 0)
)
const empresaOf = (cita: Appointment) =>
  leads.value.find((lead) => lead.id === cita.leadId)?.empresa ?? ''
function gcal(cita: Appointment) {
  const lead = leads.value.find((l) => l.id === cita.leadId)
  const tipo = APPOINTMENT_TYPE_LABELS[cita.tipo]
  return calendarUrl(cita, {
    title: tv('agenda.eventTitle', { tipo, empresa: empresaOf(cita) }),
    details: tv('agenda.eventDetails', {
      tipo,
      contacto: lead?.contacto || empresaOf(cita),
      empresa: empresaOf(cita),
      modalidad: APPOINTMENT_MODE_LABELS[cita.modalidad],
      notas: cita.notas,
    }).trim(),
  })
}

const deskDatos = computed<DeskDatos>(() => ({
  quien: tv('espacio.desk.quien'),
  pct: closeRate.value,
  proyecto: tv('espacio.desk.proyecto', { n: active.value.length }),
  pantallaLabel: tv('espacio.desk.pantalla'),
  pie: tv('espacio.desk.pie', { n: hot.value.length, rango: rango(...pipeline.value) }),
  lineaCol: brandConfig.light.accent,
  notas: followUps.value.length,
  bolsas: 0,
  cuaderno: TARIFAS.servicios.length + TARIFAS.membresias.length,
  cuadernoLabel: tv('espacio.desk.cuadernoLabel'),
  carpeta: briefCount.value,
  carpetaLabel: tv('espacio.desk.carpetaLabel'),
  telefono: nextAppointments.value.length || '',
  tazaLabel: tv('espacio.desk.tazaLabel'),
  camara: '',
}))

const NOTE_COLORS = ['var(--ws-lima)', 'var(--ws-rosa)', 'var(--ws-aqua)', 'var(--ws-naranja)']
/** The desk draws these bodies as HTML, and prospects type their own names on
 * the public site: everything that comes from data goes through `escDesk`. */
const deskObjects = computed<Partial<Record<DeskObjectId, DeskObjectDef>>>(() => {
  const dk = (path: string, params?: Record<string, string | number>) =>
    tv(`espacio.desk.${path}`, params)
  const stage = (id: (typeof LEAD_STAGES)[number]) => tv(`stage.${id}`)
  const scheme = state.value?.esquema ?? { mensual: 0, anual: 0 }
  const total = won.value.reduce((sum, lead) => sum + (leadCommission(lead, scheme) ?? 0), 0)
  const objects: Partial<Record<DeskObjectId, DeskObjectDef>> = {
    laptop: {
      n: 1,
      nombre: dk('laptop.nombre'),
      dark: true,
      body: `<span class="label suave">${dk('laptop.label')}</span><h3>${dk('laptop.nombre')}</h3><span class="dk-pct">${closeRate.value}%</span><span class="suave">${dk('laptop.closeRate')}</span>
        <div class="dk-kpis">${LEAD_STAGES.slice(0, 5)
          .map(
            (id) =>
              `<div><b>${leads.value.filter((lead) => lead.etapa === id).length}</b><small>${stage(id)}</small></div>`
          )
          .join('')}</div>
        <p class="suave">${dk('laptop.active')} <b>${rango(...pipeline.value)}</b></p>`,
      actions: [{ label: dk('laptop.action'), target: 'pipeline', primary: true }],
    },
    corcho: {
      n: 6,
      nombre: dk('corcho.nombre'),
      body: `<span class="label suave">${dk('corcho.label')}</span><h3>${dk('corcho.count', { n: followUps.value.length })}</h3>
        <div class="dk-notas">${
          followUps.value
            .slice(0, 6)
            .map(
              (lead, i) =>
                `<div class="dk-nota" style="--c:${NOTE_COLORS[i % 4]};--r:${i % 2 ? 1.5 : -1.5}deg"><span class="label">${escDesk(lead.empresa)} · ${shortDay(lead.fechaAccion!)}</span><b>${escDesk(lead.accion)}</b><small>${stage(lead.etapa)} · ${tv(`interest.${lead.interes}`)}</small></div>`
            )
            .join('') || `<p class="suave">${dk('corcho.none')}</p>`
        }</div>`,
      actions: [{ label: dk('corcho.action'), target: 'pipeline', primary: true }],
    },
    carpeta: {
      n: 4,
      nombre: dk('carpeta.nombre'),
      body: `<span class="label suave">${dk('carpeta.label')}</span><h3>${dk('carpeta.count', { n: briefCount.value })}</h3>
        <div class="dk-lista">${[
          ...leads.value
            .filter((lead) => lead.brief && !lead.clienteId)
            .map((lead) => ({
              empresa: lead.empresa,
              contacto: lead.contacto,
              fecha: lead.brief!.fecha,
              chip: tv(`interest.${lead.interes}`),
            })),
          ...(state.value?.briefsClientes ?? []).map((brief) => ({
            empresa: brief.empresa,
            contacto: brief.contacto,
            fecha: brief.fecha,
            chip: dk('carpeta.cliente'),
          })),
        ]
          .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
          .slice(0, 6)
          .map(
            (row) =>
              `<div><div><b>${escDesk(row.empresa)}</b><small>${escDesk(row.contacto)} · ${shortDay(row.fecha)}</small></div><span class="suave">${row.chip}</span></div>`
          )
          .join('')}</div>`,
      actions: [{ label: dk('carpeta.action'), target: 'briefs', primary: true }],
    },
    telefono: {
      n: 5,
      nombre: dk('telefono.nombre'),
      body: `<span class="label suave">${dk('telefono.label')}</span><h3>${dk('telefono.title')}</h3>
        <div class="dk-lista">${
          nextAppointments.value
            .slice(0, 5)
            .map(
              (cita) =>
                `<div><div><b>${APPOINTMENT_TYPE_LABELS[cita.tipo]} · ${escDesk(empresaOf(cita))}</b><small>${APPOINTMENT_MODE_LABELS[cita.modalidad]} · ${cita.duracion} min</small></div><span>${shortDay(cita.fecha)} · ${cita.hora}</span></div>`
            )
            .join('') || `<p class="suave">${dk('telefono.none')}</p>`
        }</div>`,
      actions: [{ label: dk('telefono.action'), target: 'agenda', primary: true }],
    },
    cuaderno: {
      n: 1,
      nombre: dk('cuaderno.nombre'),
      body: `<span class="label suave">${TARIFAS.version}</span><h3>${dk('cuaderno.title')}</h3>
        <div class="dk-lista">${TARIFAS.servicios
          .map(
            (service) =>
              `<div><div><b>${service.nombre}</b><small>${service.cod}</small></div><span>${rango(service.min, service.max)}${'estimado' in service && service.estimado ? ` · ${dk('cuaderno.estimado')}` : ''}</span></div>`
          )
          .join('')}${TARIFAS.membresias
          .map(
            (plan) =>
              `<div><div><b>${plan.nombre}</b><small>${plan.cod} · ${dk('cuaderno.membresia')}</small></div><span>${mxn(plan.precio)}${dk('cuaderno.mes')}</span></div>`
          )
          .join('')}</div>`,
      actions: [{ label: dk('cuaderno.action'), target: 'tarifas', primary: true }],
    },
    taza: {
      n: 3,
      nombre: dk('taza.nombre'),
      body: `<span class="label suave">${dk('taza.label')}</span><h3>${dk('taza.title', scheme)}</h3>
        <p>${dk('taza.body', scheme)}</p>
        <div class="dk-kpis"><div><b>${mxn(total)}</b><small>${dk('taza.total')}</small></div></div>
        <div class="dk-lista">${won.value
          .map((lead) => {
            const earned = leadCommission(lead, scheme)
            return `<div><div><b>${escDesk(lead.empresa)}</b><small>${lead.items.join(' + ')}</small></div><span>${earned == null ? dk('taza.sinCobro') : mxn(earned)}</span></div>`
          })
          .join('')}</div>`,
      actions: [{ label: dk('taza.action'), target: 'comisiones', primary: true }],
    },
  }
  // An object only offers the way to a section this role actually has.
  for (const object of Object.values(objects))
    object.actions = object.actions.filter((a) => sections.value.includes(a.target))
  return objects
})
function onDeskNavigate(target: string) {
  if (sections.value.includes(target)) emit('navigate', target as SalesSection)
}
</script>

<template>
  <div
    class="ventas"
    :data-seccion-ventas="section"
  >
    <PageHeader
      :title="
        section === 'espacio' ? tv('espacio.title') : (t(`workspace.nav.${section}`) as string)
      "
      :description="
        section === 'espacio'
          ? tv('espacio.description')
          : section === 'pipeline'
            ? tv('pipeline.description')
            : undefined
      "
    />
    <p
      v-if="loadFailed"
      class="error"
      role="alert"
    >
      {{ tv('loadError') }}
    </p>
    <p
      v-else-if="!state && section !== 'tarifas'"
      class="suave"
    >
      {{ tv('loading') }}
    </p>

    <SalesRates v-if="section === 'tarifas'" />

    <template v-else-if="state">
      <template v-if="section === 'espacio'">
        <div class="kpis">
          <KpiTile
            :label="tv('espacio.kpiActivos')"
            :value="active.length"
            :detail="tv('espacio.kpiActivosDetail', { n: hot.length })"
          />
          <KpiTile
            :label="tv('espacio.kpiPipeline')"
            :value="rango(...pipeline)"
            :detail="tv('espacio.kpiPipelineDetail')"
          />
          <KpiTile
            :label="tv('espacio.kpiCierre')"
            :value="`${closeRate}%`"
            :detail="
              tv('espacio.kpiCierreDetail', { ganados: won.length, cerrados: closed.length })
            "
          />
          <KpiTile
            :label="tv('espacio.kpiCitas')"
            :value="nextAppointments.length"
            :detail="tv('espacio.kpiCitasDetail')"
          />
        </div>
        <DeskScene
          :subtitle="tv('espacio.description')"
          :datos="deskDatos"
          :objects="deskObjects"
          @navigate="onDeskNavigate"
        />
        <div class="grid-2">
          <BaseCard data-seccion="seguimientos">
            <div class="t-head">
              <h2 class="v-titulo">{{ tv('espacio.followUps') }}</h2>
              <span class="suave chico">{{
                tv('espacio.followUpsCount', { n: followUps.length })
              }}</span>
            </div>
            <div class="lista">
              <div
                v-for="lead in followUps"
                :key="lead.id"
                class="fila"
              >
                <div>
                  <b>{{ lead.accion }}</b>
                  <small>{{ lead.empresa }} · {{ tv(`stage.${lead.etapa}`) }}</small>
                </div>
                <span class="acciones">
                  <InterestChip :interes="lead.interes" />
                  <span
                    class="dato"
                    :class="lead.fechaAccion! < today ? 'tarde' : 'suave'"
                    >{{ shortDay(lead.fechaAccion!) }}</span
                  >
                </span>
              </div>
              <p
                v-if="!followUps.length"
                class="vacio"
              >
                {{ tv('espacio.noFollowUps') }}
              </p>
            </div>
          </BaseCard>
          <BaseCard data-seccion="proximas-citas">
            <div class="t-head">
              <h2 class="v-titulo">{{ tv('espacio.nextAppointments') }}</h2>
              <button
                v-if="has('agenda')"
                type="button"
                class="btn-chico"
                @click="emit('navigate', 'agenda')"
              >
                {{ tv('espacio.seeAgenda') }}
              </button>
            </div>
            <div class="lista">
              <div
                v-for="cita in nextAppointments.slice(0, 5)"
                :key="cita.id"
                class="fila"
              >
                <div>
                  <b>{{ APPOINTMENT_TYPE_LABELS[cita.tipo] }} · {{ empresaOf(cita) }}</b>
                  <small
                    >{{ shortDay(cita.fecha) }} · {{ cita.hora }} ·
                    {{ APPOINTMENT_MODE_LABELS[cita.modalidad] }}</small
                  >
                </div>
                <a
                  class="btn-chico"
                  :href="gcal(cita)"
                  target="_blank"
                  rel="noopener"
                  >{{ tv('espacio.calendar') }}</a
                >
              </div>
              <p
                v-if="!nextAppointments.length"
                class="vacio"
              >
                {{ tv('espacio.noAppointments') }}
              </p>
            </div>
          </BaseCard>
        </div>
      </template>

      <template v-else-if="section === 'pipeline'">
        <SalesPipeline
          :state="state"
          :can-convert="canConvert"
          :can-schedule="has('agenda')"
          @update="state = $event"
          @brief="openBrief"
          @schedule="schedule"
        />
        <BaseCard
          v-if="inlineBrief?.brief"
          data-seccion="brief-en-tablero"
        >
          <div class="t-head">
            <h2 class="v-titulo">
              {{ tv('pipeline.briefTitle', { empresa: inlineBrief.empresa }) }}
            </h2>
            <button
              type="button"
              class="btn-chico btn-link"
              @click="briefOpen = null"
            >
              {{ tv('pipeline.close') }}
            </button>
          </div>
          <LeadBrief :answers="inlineBrief.brief.answers" />
        </BaseCard>
      </template>

      <SalesBriefs
        v-else-if="section === 'briefs'"
        :state="state"
        :selected="briefOpen"
        :can-schedule="has('agenda')"
        @select="briefOpen = $event"
        @schedule="schedule"
      />
      <SalesAgenda
        v-else-if="section === 'agenda'"
        :state="state"
        :preset="citaPreset"
        @update="state = $event"
      />
      <SalesCommissions
        v-else-if="section === 'comisiones'"
        :state="state"
        :editable="canEditScheme"
        @update="state = $event"
      />
    </template>
  </div>
</template>

<!-- Not scoped on purpose: the five sales screens are separate components that
     share these few shapes (cards' headings, rows, tables, small buttons, form
     fields). Every rule is under `.ventas`, so nothing reaches the rest of the
     workspace. -->
<style>
.ventas {
  display: grid;
  gap: clamp(16px, 2vw, 24px);
  max-width: 1280px;
  min-width: 0;
}
.ventas .v-panel {
  display: grid;
  gap: clamp(14px, 2vw, 22px);
  min-width: 0;
}
.ventas .kpis {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.ventas .v-titulo {
  font: 700 17px/1.2 var(--font-primary);
  letter-spacing: -0.02em;
  margin: 0;
}
.ventas .suave {
  color: var(--ws-gray);
  font-size: 13.5px;
  margin: 0;
}
.ventas .chico {
  font-size: 12.5px;
}
.ventas .label {
  font: 700 11px/1.3 var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  display: block;
}
.ventas .vacio {
  color: var(--ws-gray);
  margin: 0;
  font-size: 13.5px;
}
.ventas .error {
  color: var(--ws-rojo);
  font-size: 13.5px;
  margin: 0;
}
.ventas .aviso {
  font-size: 13.5px;
  margin: 0;
  font-weight: 600;
}
.ventas .tarde {
  color: var(--ws-rojo);
  font-weight: 600;
}
.ventas .dato {
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ventas .t-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.ventas .acciones {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.ventas .grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: clamp(14px, 2vw, 22px);
  align-items: start;
}
.ventas .col {
  display: grid;
  gap: clamp(14px, 2vw, 22px);
  min-width: 0;
}
.ventas .cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.ventas .lista {
  display: grid;
}
.ventas .fila {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid var(--ws-hairline);
}
.ventas .fila:first-child {
  border-top: 0;
}
.ventas .fila b {
  font-weight: 600;
}
.ventas .fila small {
  display: block;
  color: var(--ws-gray);
  font-size: 13px;
}
.ventas .fila .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.ventas .btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  min-height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 13px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  white-space: nowrap;
}
.ventas .btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.ventas .btn-link {
  border-color: transparent;
  background: none;
  text-decoration: underline;
  padding: 0 4px;
}
.ventas .btn-chico:disabled {
  opacity: 0.5;
  cursor: default;
}
.ventas .tabla-wrap {
  overflow-x: auto;
}
.ventas .v-tabla {
  width: 100%;
  border-collapse: collapse;
  min-width: 520px;
}
.ventas .v-tabla th {
  text-align: left;
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 0 10px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
}
.ventas .v-tabla td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  font-size: 13.5px;
  vertical-align: top;
}
.ventas .v-tabla .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.ventas .form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.ventas .form-grid .ancho {
  grid-column: 1 / -1;
}
.ventas .campo {
  display: grid;
  gap: 4px;
  font-size: 13px;
  font-weight: 600;
  min-width: 0;
}
.ventas .campo input,
.ventas .campo select,
.ventas .campo textarea {
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 8px 10px;
  font: inherit;
  font-size: 14px;
  font-weight: 400;
  background: var(--ws-paper);
  color: var(--ws-ink);
  min-width: 0;
  width: 100%;
}
.ventas .campo textarea {
  resize: vertical;
}
.ventas .v-cond {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}
.ventas .v-cond div {
  border-top: 2px solid var(--ws-ink);
  padding-top: 8px;
}
.ventas .v-cond p {
  font-size: 13.5px;
  color: var(--ws-gray);
  margin: 4px 0 0;
}
@media (max-width: 560px) {
  .ventas .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
