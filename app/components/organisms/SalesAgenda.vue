<script setup lang="ts">
/**
 * The sales agenda (portal mock, `panelAgenda`): the month's appointments with
 * prospects, and the form that books one. Booking saves it here; the Google
 * Calendar link opens the event filled in, for the seller to save and invite the
 * prospect.
 */
import {
  type Appointment,
  APPOINTMENT_DURATIONS,
  APPOINTMENT_MODE_LABELS,
  APPOINTMENT_MODES,
  APPOINTMENT_TYPE_LABELS,
  APPOINTMENT_TYPES,
  type AppointmentType,
  calendarUrl,
  isOpenStage,
  type SalesState,
} from '~/config/sales'
import { mexicoToday, shortDay } from '~/utils/salesFormat'

const props = defineProps<{
  state: SalesState
  /** Set when another screen asked to book for a prospect ("agendar"). */
  preset: { leadId: string; tipo: AppointmentType } | null
}>()
const emit = defineEmits<{ update: [state: SalesState] }>()

const { t } = useLocale()
const tv = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.ventas.agenda.${key}`, params) as string

const today = mexicoToday()
const leadOf = (cita: Appointment) => props.state.leads.find((lead) => lead.id === cita.leadId)
const empresaOf = (cita: Appointment) => leadOf(cita)?.empresa ?? tv('prospect')

/** Each kind of appointment keeps its color everywhere; its name is always
 * written next to it. */
const TYPE_COLOR: Record<AppointmentType, string> = {
  diagnostico: 'var(--ws-lima)',
  seguimiento: 'var(--ws-aqua)',
  propuesta: 'var(--ws-rosa)',
  cierre: 'var(--ws-naranja)',
}

// --- the month on screen: the next appointment's, or this one ---
const upcoming = props.state.citas
  .filter((cita) => cita.fecha >= today)
  .map((cita) => cita.fecha)
  .sort()[0]
const month = ref((upcoming ?? today).slice(0, 7))
function shiftMonth(by: number) {
  const [y, m] = month.value.split('-').map(Number) as [number, number]
  month.value = new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7)
}
const monthName = computed(() => {
  const [y, m] = month.value.split('-').map(Number) as [number, number]
  const name = new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, 1)))
  return name.charAt(0).toUpperCase() + name.slice(1)
})
const weekdays = Array.from({ length: 7 }, (_, i) =>
  new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' })
    // 2024-01-01 was a Monday.
    .format(new Date(Date.UTC(2024, 0, 1 + i)))
    .replace('.', '')
)
const ofMonth = computed(() =>
  props.state.citas
    .filter((cita) => cita.fecha.startsWith(month.value))
    .sort((a, b) => (a.fecha + a.hora < b.fecha + b.hora ? -1 : 1))
)
const cells = computed(() => {
  const [y, m] = month.value.split('-').map(Number) as [number, number]
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, i) => {
      const iso = `${month.value}-${String(i + 1).padStart(2, '0')}`
      return { n: i + 1, iso, citas: ofMonth.value.filter((cita) => cita.fecha === iso) }
    }),
  ]
})

function gcal(cita: Appointment) {
  const lead = leadOf(cita)
  const tipo = APPOINTMENT_TYPE_LABELS[cita.tipo]
  return calendarUrl(cita, {
    title: tv('eventTitle', { tipo, empresa: empresaOf(cita) }),
    details: tv('eventDetails', {
      tipo,
      contacto: lead?.contacto || empresaOf(cita),
      empresa: empresaOf(cita),
      modalidad: APPOINTMENT_MODE_LABELS[cita.modalidad],
      notas: cita.notas,
    }).trim(),
  })
}

// --- booking ---
const openLeads = computed(() => props.state.leads.filter((lead) => isOpenStage(lead.etapa)))
const form = reactive({
  leadId: '',
  tipo: 'diagnostico' as AppointmentType,
  modalidad: APPOINTMENT_MODES[0] as (typeof APPOINTMENT_MODES)[number],
  fecha: today,
  hora: '10:00',
  duracion: 60,
  notas: '',
})
const formEl = ref<HTMLElement | null>(null)
watch(
  () => props.preset,
  async (preset) => {
    if (!preset) return
    form.leadId = preset.leadId
    form.tipo = preset.tipo
    await nextTick()
    formEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  },
  { immediate: true, flush: 'post' }
)
watchEffect(() => {
  if (!openLeads.value.some((lead) => lead.id === form.leadId))
    form.leadId = openLeads.value[0]?.id ?? ''
})

const busy = ref(false)
const error = ref('')
const booked = ref<Appointment | null>(null)
async function book() {
  busy.value = true
  error.value = ''
  booked.value = null
  try {
    const res = await $fetch<{ data: SalesState & { citaId: string } }>('/api/appointments', {
      method: 'POST',
      body: { ...form, duracion: Number(form.duracion), notas: form.notas.trim() },
    })
    emit('update', res.data)
    month.value = form.fecha.slice(0, 7)
    booked.value = res.data.citas.find((cita) => cita.id === res.data.citaId) ?? null
    form.notas = ''
  } catch {
    error.value = t('workspace.ventas.saveError') as string
  } finally {
    busy.value = false
  }
}
async function markDone(cita: Appointment) {
  error.value = ''
  try {
    const res = await $fetch<{ data: SalesState }>(`/api/appointments/${cita.id}`, {
      method: 'PATCH',
      body: { hecha: true },
    })
    emit('update', res.data)
  } catch {
    error.value = t('workspace.ventas.saveError') as string
  }
}
</script>

<template>
  <div class="v-panel">
    <p class="suave">{{ tv('description') }}</p>
    <div class="grid-2 agenda">
      <div class="col">
        <BaseCard>
          <div class="t-head">
            <div class="mes">
              <button
                type="button"
                class="btn-chico"
                :aria-label="tv('prev')"
                @click="shiftMonth(-1)"
              >
                ←
              </button>
              <h2
                class="v-titulo"
                aria-live="polite"
              >
                {{ monthName }}
              </h2>
              <button
                type="button"
                class="btn-chico"
                :aria-label="tv('next')"
                @click="shiftMonth(1)"
              >
                →
              </button>
            </div>
            <ul class="leyenda">
              <li
                v-for="tipo in APPOINTMENT_TYPES"
                :key="tipo"
              >
                <span
                  class="muestra"
                  :style="{ background: TYPE_COLOR[tipo] }"
                />{{ APPOINTMENT_TYPE_LABELS[tipo] }}
              </li>
            </ul>
          </div>
          <div
            class="cal"
            :aria-label="tv('gridAria')"
          >
            <div class="cal-sem">
              <span
                v-for="day in weekdays"
                :key="day"
                >{{ day }}</span
              >
            </div>
            <div class="cal-grid">
              <div
                v-for="(cell, i) in cells"
                :key="cell?.iso ?? `v${i}`"
                class="dia"
                :class="{ 'vacio-d': !cell, hoy: cell?.iso === today }"
              >
                <template v-if="cell">
                  <span class="dia-n">{{ cell.n }}</span>
                  <a
                    v-for="cita in cell.citas"
                    :key="cita.id"
                    class="post"
                    :class="{ hecha: cita.hecha }"
                    :href="gcal(cita)"
                    target="_blank"
                    rel="noopener"
                    :style="{ background: TYPE_COLOR[cita.tipo] }"
                    :title="`${APPOINTMENT_TYPE_LABELS[cita.tipo]} · ${empresaOf(cita)} · ${cita.hora}`"
                    ><b>{{ cita.hora }}</b
                    ><span>{{ empresaOf(cita) }}</span></a
                  >
                </template>
              </div>
            </div>
          </div>
        </BaseCard>

        <BaseCard data-seccion="citas-mes">
          <h2 class="v-titulo">{{ tv('monthList') }}</h2>
          <div class="lista">
            <div
              v-for="cita in ofMonth"
              :key="cita.id"
              class="fila"
              :data-cita="cita.id"
            >
              <div>
                <b>{{ APPOINTMENT_TYPE_LABELS[cita.tipo] }} · {{ empresaOf(cita) }}</b>
                <small
                  >{{ shortDay(cita.fecha) }} · {{ cita.hora }} ·
                  {{ tv('minutes', { n: cita.duracion }) }} ·
                  {{ APPOINTMENT_MODE_LABELS[cita.modalidad]
                  }}{{ cita.notas ? ` · ${cita.notas}` : '' }}</small
                >
              </div>
              <span class="acciones">
                <a
                  class="btn-chico"
                  :href="gcal(cita)"
                  target="_blank"
                  rel="noopener"
                  >{{ tv('calendar') }}</a
                >
                <StatusChip
                  v-if="cita.hecha"
                  variant="hecho"
                  >{{ tv('done') }}</StatusChip
                >
                <button
                  v-else
                  type="button"
                  class="btn-chico"
                  @click="markDone(cita)"
                >
                  {{ tv('markDone') }}
                </button>
              </span>
            </div>
            <p
              v-if="!ofMonth.length"
              class="vacio"
            >
              {{ tv('none') }}
            </p>
          </div>
        </BaseCard>
      </div>

      <div class="col">
        <BaseCard>
          <h2
            ref="formEl"
            class="v-titulo ancla"
          >
            {{ tv('form.title') }}
          </h2>
          <p
            v-if="!openLeads.length"
            class="vacio"
          >
            {{ tv('form.noLeads') }}
          </p>
          <form
            v-else
            class="form-grid"
            data-form="cita"
            @submit.prevent="book"
          >
            <label class="campo ancho"
              ><span>{{ tv('form.lead') }}</span>
              <select
                v-model="form.leadId"
                required
              >
                <option
                  v-for="lead in openLeads"
                  :key="lead.id"
                  :value="lead.id"
                >
                  {{ lead.empresa }}{{ lead.contacto ? ` · ${lead.contacto}` : '' }}
                </option>
              </select></label
            >
            <label class="campo"
              ><span>{{ tv('form.tipo') }}</span>
              <select v-model="form.tipo">
                <option
                  v-for="tipo in APPOINTMENT_TYPES"
                  :key="tipo"
                  :value="tipo"
                >
                  {{ APPOINTMENT_TYPE_LABELS[tipo] }}
                </option>
              </select></label
            >
            <label class="campo"
              ><span>{{ tv('form.modalidad') }}</span>
              <select v-model="form.modalidad">
                <option
                  v-for="mode in APPOINTMENT_MODES"
                  :key="mode"
                  :value="mode"
                >
                  {{ APPOINTMENT_MODE_LABELS[mode] }}
                </option>
              </select></label
            >
            <label class="campo"
              ><span>{{ tv('form.fecha') }}</span>
              <input
                v-model="form.fecha"
                type="date"
                required
                :min="today"
            /></label>
            <label class="campo"
              ><span>{{ tv('form.hora') }}</span>
              <input
                v-model="form.hora"
                type="time"
                required
                step="900"
            /></label>
            <label class="campo"
              ><span>{{ tv('form.duracion') }}</span>
              <select v-model.number="form.duracion">
                <option
                  v-for="minutes in APPOINTMENT_DURATIONS"
                  :key="minutes"
                  :value="minutes"
                >
                  {{ tv('minutes', { n: minutes }) }}
                </option>
              </select></label
            >
            <label class="campo ancho"
              ><span>{{ tv('form.notas') }}</span>
              <textarea
                v-model="form.notas"
                rows="2"
                maxlength="1000"
              />
            </label>
            <div class="ancho pie-form">
              <button
                type="submit"
                class="btn-chico btn-prim"
                :disabled="busy"
              >
                {{ tv('form.submit') }}
              </button>
              <p
                v-if="booked"
                class="aviso"
                role="status"
              >
                {{ tv('booked') }}
                <a
                  :href="gcal(booked)"
                  target="_blank"
                  rel="noopener"
                  >{{ tv('openCalendar') }}</a
                >
              </p>
              <p
                v-if="error"
                class="error"
                role="alert"
              >
                {{ error }}
              </p>
              <p class="suave chico">{{ tv('form.note') }}</p>
            </div>
          </form>
        </BaseCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
.agenda {
  grid-template-columns: minmax(0, 1.7fr) minmax(280px, 1fr);
}
.mes {
  display: flex;
  gap: 8px;
  align-items: center;
}
.leyenda {
  list-style: none;
  display: flex;
  gap: 4px 12px;
  flex-wrap: wrap;
  padding: 0;
  margin: 0;
  font-size: 12.5px;
}
.leyenda li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.muestra {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}
.cal-sem,
.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}
.cal-sem span {
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 4px;
}
.dia {
  min-height: 92px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 5px;
  display: grid;
  gap: 4px;
  align-content: start;
  min-width: 0;
}
.dia.vacio-d {
  border: 0;
}
.dia.hoy {
  border: 2px solid var(--ws-ink);
}
.dia-n {
  font: 600 12px var(--font-primary);
  color: var(--ws-gray);
}
.post {
  border-radius: 6px;
  padding: 4px 6px;
  font: 500 11px/1.25 var(--font-primary);
  color: var(--ws-ink);
  text-decoration: none;
  display: grid;
  min-width: 0;
}
.post b {
  font-weight: 700;
}
/* The hour always shows; the name gets what is left of the day's cell. */
.post span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.post.hecha {
  opacity: 0.5;
  text-decoration: line-through;
}
.ancla {
  scroll-margin-top: 80px;
}
.pie-form {
  display: grid;
  gap: 8px;
  justify-items: start;
}
.pie-form p {
  margin: 0;
}
@media (max-width: 900px) {
  .agenda {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 640px) {
  /* Seven columns do not fit a phone: the month's list below says the same. */
  .cal {
    display: none;
  }
}
</style>
