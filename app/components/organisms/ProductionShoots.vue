<script setup lang="ts">
/**
 * The shooting and delivery calendar (portal mock, `panelRodajes`): the month
 * with recordings, photo sessions and deliveries, plus the publications
 * production owns; what is coming; and the form to book a date. A date opens
 * in Google Calendar with the client invited, for whoever books it to save.
 */
import {
  type ProductionState,
  SCRIPT_STATE_TONE,
  type Shoot,
  SHOOT_TYPE_TONE,
  SHOOT_TYPES,
  shootCalendarUrl,
  type ShootType,
} from '~/config/production'
import { shortDay } from '~/utils/salesFormat'
import { TONE_STYLE } from '~/utils/tones'

const props = defineProps<{
  state: ProductionState
  today: string
  /** Coming from a script: book its recording. */
  preset: { scriptId: string } | null
}>()
const emit = defineEmits<{
  update: [state: ProductionState]
  script: [scriptId: string]
  deliver: [clienteId: string]
}>()

const { t } = useLocale()
const tr = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.produccion.rodajes.${key}`, params) as string
const typeName = (tipo: ShootType) => t(`workspace.produccion.shootType.${tipo}`) as string

const { busy, error, save } = useProductionSave((state) => emit('update', state))

const clienteOf = (clienteId: string) => props.state.clientes.find((c) => c.id === clienteId)
const empresaOf = (clienteId: string) => clienteOf(clienteId)?.empresa ?? ''
const scriptsOf = (shoot: Shoot) =>
  props.state.guiones.filter((script) => shoot.guiones.includes(script.id))
const gcal = (shoot: Shoot) =>
  shootCalendarUrl(shoot, {
    empresa: empresaOf(shoot.clienteId),
    correo: clienteOf(shoot.clienteId)?.correo,
    guiones: scriptsOf(shoot).map((script) => script.titulo),
  })

// --- the month on screen: the next date's, or this one ---
const pendingDates = computed(() => props.state.rodajes.filter((r) => !r.hecho))
const month = ref(
  (pendingDates.value.find((r) => r.fecha >= props.today)?.fecha ?? props.today).slice(0, 7)
)
const onDay = (iso: string) => props.state.rodajes.filter((r) => r.fecha === iso)
/** What production has to publish that day, so recordings are booked in time. */
const publishedOn = (iso: string) =>
  props.state.piezas.filter((p) => p.fecha === iso && p.responsable === 'produccion')

// --- book a date ---
const form = reactive({
  clienteId: props.state.clientes[0]?.id ?? '',
  tipo: 'grabacion' as ShootType,
  titulo: '',
  fecha: props.today,
  hora: '10:00',
  lugar: '',
  notas: '',
  guiones: [] as string[],
})
const pendingScripts = computed(() =>
  props.state.guiones.filter((g) => g.clienteId === form.clienteId && g.estado !== 'grabado')
)
watch(
  () => form.clienteId,
  () => (form.guiones = form.guiones.filter((id) => pendingScripts.value.some((g) => g.id === id)))
)
const formEl = ref<HTMLFormElement>()
const titleInput = ref<HTMLInputElement>()
watch(
  () => props.preset,
  async (preset) => {
    const script = props.state.guiones.find((g) => g.id === preset?.scriptId)
    if (!script) return
    Object.assign(form, {
      clienteId: script.clienteId,
      tipo: 'grabacion',
      titulo: script.titulo,
      guiones: [script.id],
    })
    await nextTick()
    // Changing the client clears the list; the script goes back in after.
    form.guiones = [script.id]
    formEl.value?.scrollIntoView({ block: 'start' })
  },
  { immediate: true }
)
const booked = ref<Shoot | null>(null)
async function book() {
  if (!form.titulo.trim()) return titleInput.value?.focus()
  const saved = await save<ProductionState & { shootId: string }>('/api/shoots', 'POST', form)
  if (!saved) return
  booked.value = saved.rodajes.find((r) => r.id === saved.shootId) ?? null
  month.value = form.fecha.slice(0, 7)
  Object.assign(form, { titulo: '', lugar: '', notas: '', guiones: [] })
}
const markDone = (shoot: Shoot) => save(`/api/shoots/${shoot.id}`, 'PATCH', { hecho: true })
</script>

<template>
  <div class="v-panel">
    <p
      v-if="error"
      class="error"
      role="alert"
    >
      {{ error }}
    </p>
    <div class="grid-2 rodajes">
      <div class="col">
        <BaseCard class="mes-card">
          <MonthGrid
            v-model="month"
            :today="today"
            :label="tr('gridAria')"
            :prev-label="t('workspace.produccion.prevMonth') as string"
            :next-label="t('workspace.produccion.nextMonth') as string"
          >
            <template #legend>
              <span class="acciones">
                <ToneChip
                  v-for="tipo in SHOOT_TYPES"
                  :key="tipo"
                  :tone="SHOOT_TYPE_TONE[tipo]"
                  >{{ typeName(tipo) }}</ToneChip
                >
                <span class="pub-muestra">↗ {{ tr('publication') }}</span>
              </span>
            </template>
            <template #day="{ iso }">
              <a
                v-for="shoot in onDay(iso)"
                :key="shoot.id"
                class="post"
                :class="{ hecho: shoot.hecho }"
                :href="gcal(shoot)"
                target="_blank"
                rel="noopener"
                :style="TONE_STYLE[SHOOT_TYPE_TONE[shoot.tipo]]"
                :title="`${typeName(shoot.tipo)} · ${empresaOf(shoot.clienteId)} · ${shoot.titulo} · ${shoot.hora}`"
                ><b>{{ shoot.hora }}</b
                ><span>{{ empresaOf(shoot.clienteId) }}</span></a
              >
              <span
                v-for="piece in publishedOn(iso)"
                :key="piece.id"
                class="post pub"
                :title="`${tr('publication')} · ${empresaOf(piece.clienteId)} · ${piece.titulo}`"
                >↗ {{ piece.titulo }}</span
              >
            </template>
          </MonthGrid>
        </BaseCard>

        <BaseCard data-seccion="lo-que-viene">
          <div class="t-head">
            <h2 class="v-titulo">{{ tr('upcoming') }}</h2>
            <span class="suave chico">{{ tr('upcomingHint') }}</span>
          </div>
          <div class="lista">
            <div
              v-for="shoot in pendingDates"
              :key="shoot.id"
              class="fila r-fila"
              :data-rodaje="shoot.id"
            >
              <div>
                <span class="acciones">
                  <ToneChip :tone="SHOOT_TYPE_TONE[shoot.tipo]">{{
                    typeName(shoot.tipo)
                  }}</ToneChip>
                  <b>{{ shoot.titulo }}</b>
                </span>
                <small>
                  {{ empresaOf(shoot.clienteId) }} ·
                  <span :class="{ tarde: shoot.fecha < today }">{{ shortDay(shoot.fecha) }}</span>
                  · {{ shoot.hora }}<template v-if="shoot.lugar"> · {{ shoot.lugar }}</template>
                </small>
                <small v-if="scriptsOf(shoot).length">
                  {{ tr('scripts') }}
                  <button
                    v-for="script in scriptsOf(shoot)"
                    :key="script.id"
                    type="button"
                    class="btn-chico btn-link"
                    @click="emit('script', script.id)"
                  >
                    {{ script.titulo }}
                  </button>
                </small>
                <small v-if="shoot.notas">{{ shoot.notas }}</small>
              </div>
              <span class="acciones r-acc">
                <a
                  class="btn-chico"
                  :href="gcal(shoot)"
                  target="_blank"
                  rel="noopener"
                  >{{ tr('calendar') }}</a
                >
                <button
                  type="button"
                  class="btn-chico"
                  data-accion="hecho"
                  :disabled="busy"
                  @click="markDone(shoot)"
                >
                  {{ shoot.tipo === 'entrega' ? tr('markDelivered') : tr('markDone') }}
                </button>
                <button
                  v-if="shoot.tipo === 'entrega'"
                  type="button"
                  class="btn-chico btn-prim"
                  data-accion="subir-entrega"
                  @click="emit('deliver', shoot.clienteId)"
                >
                  {{ tr('uploadDelivery') }}
                </button>
              </span>
            </div>
            <p
              v-if="!pendingDates.length"
              class="vacio"
            >
              {{ tr('empty') }}
            </p>
          </div>
        </BaseCard>
      </div>

      <div class="col">
        <BaseCard>
          <h2 class="v-titulo">{{ tr('bookTitle') }}</h2>
          <form
            v-if="state.clientes.length"
            ref="formEl"
            class="form-grid ancla"
            data-form="rodaje"
            @submit.prevent="book"
          >
            <label class="campo">
              {{ tr('client') }}
              <select v-model="form.clienteId">
                <option
                  v-for="cliente in state.clientes"
                  :key="cliente.id"
                  :value="cliente.id"
                >
                  {{ cliente.empresa }}
                </option>
              </select>
            </label>
            <label class="campo">
              {{ tr('type') }}
              <select v-model="form.tipo">
                <option
                  v-for="tipo in SHOOT_TYPES"
                  :key="tipo"
                  :value="tipo"
                >
                  {{ typeName(tipo) }}
                </option>
              </select>
            </label>
            <label class="campo ancho">
              {{ tr('what') }}
              <input
                ref="titleInput"
                v-model="form.titulo"
                maxlength="120"
                :placeholder="tr('whatPlaceholder')"
              />
            </label>
            <label class="campo">
              {{ tr('date') }}
              <input
                v-model="form.fecha"
                type="date"
                required
              />
            </label>
            <label class="campo">
              {{ tr('hour') }}
              <input
                v-model="form.hora"
                type="time"
                step="900"
                required
              />
            </label>
            <label class="campo ancho">
              {{ tr('place') }}
              <input
                v-model="form.lugar"
                maxlength="160"
                :placeholder="tr('placePlaceholder')"
              />
            </label>
            <fieldset class="ancho checks">
              <legend>{{ tr('covers') }}</legend>
              <label
                v-for="script in pendingScripts"
                :key="script.id"
              >
                <input
                  v-model="form.guiones"
                  type="checkbox"
                  :value="script.id"
                />
                {{ script.titulo }}
                <ToneChip :tone="SCRIPT_STATE_TONE[script.estado]">{{
                  t(`workspace.produccion.scriptState.${script.estado}`)
                }}</ToneChip>
              </label>
              <span
                v-if="!pendingScripts.length"
                class="suave"
                >{{ tr('noScripts') }}</span
              >
            </fieldset>
            <label class="campo ancho">
              {{ tr('notes') }}
              <textarea
                v-model="form.notas"
                rows="3"
                maxlength="1000"
                :placeholder="tr('notesPlaceholder')"
              />
            </label>
            <div class="ancho pie-form">
              <button
                type="submit"
                class="btn-chico btn-prim"
                :disabled="busy"
              >
                {{ tr('book') }}
              </button>
              <p class="suave chico">{{ tr('bookHint') }}</p>
            </div>
          </form>
          <p
            v-else
            class="vacio"
          >
            {{ t('workspace.produccion.noClients') }}
          </p>
          <p
            v-if="booked"
            class="aviso reservado"
            role="status"
            data-seccion="agendado"
          >
            {{
              tr('booked', {
                tipo: typeName(booked.tipo),
                fecha: shortDay(booked.fecha),
                hora: booked.hora,
              })
            }}
            <a
              class="btn-chico"
              :href="gcal(booked)"
              target="_blank"
              rel="noopener"
              >{{ tr('saveInCalendar') }}</a
            >
          </p>
        </BaseCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
.post b {
  font-weight: 700;
}
.post span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.post.hecho {
  opacity: 0.5;
  text-decoration: line-through;
}
.post.pub {
  display: block;
  background: var(--ws-sheet);
  border: 1px dashed var(--ws-hairline);
}
.pub-muestra {
  font: 600 12px/1 var(--font-primary);
  border: 1px dashed var(--ws-hairline);
  border-radius: 999px;
  padding: 4px 10px;
  white-space: nowrap;
}
/* A date has up to three actions: they go under its text, not beside it. */
.r-fila {
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.r-fila .acciones b {
  font-weight: 600;
}
h2 + .form-grid {
  margin-top: 14px;
}
.checks {
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 10px 12px;
  display: grid;
  gap: 8px;
  font-size: 13.5px;
  min-width: 0;
  margin: 0;
}
.checks legend {
  font-size: 13px;
  font-weight: 600;
  padding: 0 4px;
}
.checks label {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.pie-form {
  display: grid;
  gap: 8px;
  justify-items: start;
}
.reservado {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 14px;
}
.ancla {
  scroll-margin-top: 80px;
}
@media (max-width: 900px) {
  .rodajes {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 640px) {
  /* The month grid is hidden on a phone, so its arrows would move nothing:
     "Lo que viene" lists every date still to do. */
  .mes-card {
    display: none;
  }
}
</style>
