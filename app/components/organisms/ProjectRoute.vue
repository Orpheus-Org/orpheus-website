<script setup lang="ts">
/**
 * "Progreso del proyecto" — the client's project as a metro line: the current
 * phase and next milestone on top, then every station with its milestones, and
 * the project's history (mock's `VISTAS.progreso`).
 *
 * With `editable` (a team member who manages projects, in `/preview/[id]`) the
 * same view grows the controls to build and move the route: add or remove
 * phases and milestones, tick a milestone, date it, and say where the project
 * is. Every change is one request that answers with the whole route, so what is
 * on screen is always what is stored.
 */
import {
  currentPhase,
  milestoneIsDone,
  nextMilestone,
  routeDate,
  type RoutePhase,
  routeIsFinished,
  SUGGESTED_ROUTE,
} from '~/utils/projectRoute'

const props = defineProps<{
  clienteId: string
  phases: RoutePhase[]
  /** Project progress as the rest of the portal shows it. */
  percent: number
  /** Service-line color of this client's project. */
  color: string
  activityItems: { color: string; text: string; time: string }[]
  editable?: boolean
}>()
const emit = defineEmits<{ 'update:phases': [phases: RoutePhase[]] }>()

const { t } = useLocale()

const current = computed(() => currentPhase(props.phases))
const finished = computed(() => routeIsFinished(props.phases))
const next = computed(() => nextMilestone(props.phases))
const stationLeft = (i: number) =>
  props.phases.length > 1 ? (i / (props.phases.length - 1)) * 100 : 0

// --- team editing -----------------------------------------------------------

const busy = ref(false)
const error = ref('')
async function change(url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: object) {
  if (busy.value) return false
  busy.value = true
  error.value = ''
  try {
    const res = await $fetch<{ data: RoutePhase[] }>(url, { method, body })
    emit('update:phases', res.data)
    return true
  } catch (err) {
    const serverMessage =
      err && typeof err === 'object' && 'data' in err
        ? (err as { data?: { error?: { message?: string } } }).data?.error?.message
        : undefined
    error.value = t('workspace.client.ruta.edit.failed', {
      reason: serverMessage ?? (err instanceof Error ? err.message : ''),
    }) as string
    return false
  } finally {
    busy.value = false
  }
}

const newPhase = ref('')
async function addPhases(phases: { nombre: string; hitos?: string[] }[]) {
  return change('/api/phases', 'POST', { clienteId: props.clienteId, phases })
}
async function addPhase() {
  const nombre = newPhase.value.trim()
  if (nombre && (await addPhases([{ nombre }]))) newPhase.value = ''
}

const newMilestone = reactive<Record<string, { nombre: string; fecha: string }>>({})
function milestoneDraft(phaseId: string) {
  return (newMilestone[phaseId] ??= { nombre: '', fecha: '' })
}
async function addMilestone(phase: RoutePhase) {
  const draft = milestoneDraft(phase.id)
  const nombre = draft.nombre.trim()
  if (!nombre) return
  const ok = await change(`/api/phases/${phase.id}/milestones`, 'POST', {
    nombre,
    fecha: draft.fecha || null,
  })
  if (ok) Object.assign(draft, { nombre: '', fecha: '' })
}

function renamePhase(phase: RoutePhase, event: Event) {
  const nombre = (event.target as HTMLInputElement).value.trim()
  if (nombre && nombre !== phase.nombre) void change(`/api/phases/${phase.id}`, 'PATCH', { nombre })
}
function removePhase(phase: RoutePhase) {
  if (
    confirm(t('workspace.client.ruta.edit.confirmRemovePhase', { nombre: phase.nombre }) as string)
  )
    void change(`/api/phases/${phase.id}`, 'DELETE')
}
</script>

<template>
  <div class="ruta">
    <PageHeader
      :title="t('workspace.client.ruta.title') as string"
      :description="
        (phases.length
          ? t('workspace.client.ruta.percentDone', { pct: percent })
          : t('workspace.client.ruta.emptyDescription')) as string
      "
    />

    <BaseCard
      v-if="!phases.length"
      class="vacia"
    >
      <p>
        {{
          t(editable ? 'workspace.client.ruta.edit.emptyTeam' : 'workspace.client.ruta.emptyBody')
        }}
      </p>
      <button
        v-if="editable"
        type="button"
        class="btn-mini prim"
        :disabled="busy"
        @click="addPhases(SUGGESTED_ROUTE)"
      >
        {{ t('workspace.client.ruta.edit.useSuggested') }}
      </button>
    </BaseCard>

    <BaseCard
      v-else
      dark
      class="proy"
    >
      <div class="t-head">
        <div>
          <span class="label suave-osc">{{ t('workspace.client.ruta.currentLabel') }}</span>
          <h2>{{ finished ? t('workspace.client.ruta.finished') : (current?.nombre ?? '') }}</h2>
        </div>
        <span class="pct">{{ percent }}%</span>
      </div>
      <div
        class="linea"
        :style="{ '--c': color }"
        role="img"
        :aria-label="
          t('workspace.client.ruta.lineLabel', {
            pct: percent,
            fase: finished ? t('workspace.client.ruta.finished') : (current?.nombre ?? ''),
          }) as string
        "
      >
        <span class="via" />
        <span
          class="avance"
          :style="{ width: `${Math.min(100, percent)}%` }"
        />
        <span
          v-for="(phase, i) in phases"
          :key="phase.id"
          class="est"
          :class="phase.estado"
          :style="{ left: `${stationLeft(i)}%` }"
        />
        <svg
          class="tren"
          viewBox="0 0 24 24"
          :style="{ left: `${Math.min(100, percent)}%` }"
          aria-hidden="true"
        >
          <rect
            x="5"
            y="3"
            width="14"
            height="14"
            rx="4"
            fill="currentColor"
          />
          <path
            d="M8 21l2-4M16 21l-2-4"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
          <circle
            cx="9"
            cy="13"
            r="1.3"
            class="tren-hueco"
          />
          <circle
            cx="15"
            cy="13"
            r="1.3"
            class="tren-hueco"
          />
          <rect
            x="8"
            y="6"
            width="8"
            height="4"
            rx="1"
            class="tren-hueco"
          />
        </svg>
      </div>
      <div
        class="fases"
        :style="{ '--n': phases.length, '--c': color }"
      >
        <div
          v-for="phase in phases"
          :key="phase.id"
          class="fase"
          :class="phase.estado"
        >
          <b>{{ phase.nombre }}</b>
          <span>{{ t(`workspace.client.ruta.state.${phase.estado}`) }}</span>
        </div>
      </div>
      <div class="hito">
        <span class="label suave-osc">{{ t('workspace.client.ruta.nextLabel') }}</span>
        <strong>
          <template v-if="next">
            {{ next.nombre }}<template v-if="next.fecha"> · {{ routeDate(next.fecha) }}</template>
          </template>
          <template v-else>{{ t('workspace.client.ruta.nextNone') }}</template>
        </strong>
      </div>
    </BaseCard>

    <div
      v-if="phases.length || editable"
      class="grid-2"
    >
      <BaseCard>
        <div class="t-head">
          <h2>{{ t('workspace.client.ruta.stationsCount', { n: phases.length }) }}</h2>
        </div>
        <div
          class="mapa-ruta"
          :style="{ '--c': color }"
        >
          <div
            v-for="phase in phases"
            :key="phase.id"
            class="parada"
            :class="phase.estado"
          >
            <h3>
              <input
                v-if="editable"
                class="nombre-fase"
                :value="phase.nombre"
                :aria-label="t('workspace.client.ruta.edit.phaseName') as string"
                :disabled="busy"
                @change="renamePhase(phase, $event)"
              />
              <template v-else>{{ phase.nombre }}</template>
              <StatusChip
                :variant="
                  phase.estado === 'hecha' ? 'hecho' : phase.estado === 'actual' ? 'curso' : 'prox'
                "
              >
                {{ t(`workspace.client.ruta.chip.${phase.estado}`) }}
              </StatusChip>
            </h3>
            <ul>
              <li
                v-for="m in phase.milestones"
                :key="m.id"
                :class="{ ok: milestoneIsDone(phase, m) }"
              >
                <label v-if="editable && phase.estado !== 'hecha'">
                  <input
                    type="checkbox"
                    :checked="m.done"
                    :disabled="busy"
                    @change="
                      change(`/api/milestones/${m.id}`, 'PATCH', {
                        done: ($event.target as HTMLInputElement).checked,
                      })
                    "
                  />
                  {{ m.nombre }}
                </label>
                <span
                  v-else
                  class="hito-nombre"
                  >{{ m.nombre }}</span
                >
                <template v-if="editable">
                  <input
                    type="date"
                    class="fecha"
                    :value="m.fecha ?? ''"
                    :aria-label="
                      t('workspace.client.ruta.edit.milestoneDate', { nombre: m.nombre }) as string
                    "
                    :disabled="busy"
                    @change="
                      change(`/api/milestones/${m.id}`, 'PATCH', {
                        fecha: ($event.target as HTMLInputElement).value || null,
                      })
                    "
                  />
                  <button
                    type="button"
                    class="quitar"
                    :aria-label="
                      t('workspace.client.ruta.edit.removeMilestone', {
                        nombre: m.nombre,
                      }) as string
                    "
                    :disabled="busy"
                    @click="change(`/api/milestones/${m.id}`, 'DELETE')"
                  >
                    ×
                  </button>
                </template>
                <small v-else-if="m.fecha">{{ routeDate(m.fecha) }}</small>
              </li>
            </ul>
            <template v-if="editable">
              <form
                class="mini-form"
                @submit.prevent="addMilestone(phase)"
              >
                <input
                  v-model="milestoneDraft(phase.id).nombre"
                  type="text"
                  class="input-mini"
                  :placeholder="t('workspace.client.ruta.edit.newMilestone') as string"
                  :aria-label="
                    t('workspace.client.ruta.edit.newMilestoneFor', {
                      nombre: phase.nombre,
                    }) as string
                  "
                />
                <input
                  v-model="milestoneDraft(phase.id).fecha"
                  type="date"
                  class="input-mini fecha"
                  :aria-label="t('workspace.client.ruta.edit.newMilestoneDate') as string"
                />
                <button
                  type="submit"
                  class="btn-mini"
                  :disabled="busy"
                >
                  {{ t('workspace.client.ruta.edit.addMilestone') }}
                </button>
              </form>
              <div class="acc-fase">
                <button
                  v-if="phase.estado !== 'actual'"
                  type="button"
                  class="btn-mini"
                  :disabled="busy"
                  @click="change(`/api/phases/${phase.id}`, 'PATCH', { estado: 'actual' })"
                >
                  {{ t('workspace.client.ruta.edit.setCurrent') }}
                </button>
                <button
                  v-else
                  type="button"
                  class="btn-mini prim"
                  :disabled="busy"
                  @click="change(`/api/phases/${phase.id}`, 'PATCH', { estado: 'hecha' })"
                >
                  {{ t('workspace.client.ruta.edit.complete') }}
                </button>
                <button
                  type="button"
                  class="btn-mini peligro"
                  :disabled="busy"
                  @click="removePhase(phase)"
                >
                  {{ t('workspace.client.ruta.edit.removePhase') }}
                </button>
              </div>
            </template>
          </div>
        </div>
        <form
          v-if="editable"
          class="mini-form nueva-fase"
          @submit.prevent="addPhase"
        >
          <input
            v-model="newPhase"
            type="text"
            class="input-mini"
            :placeholder="t('workspace.client.ruta.edit.newPhase') as string"
            :aria-label="t('workspace.client.ruta.edit.newPhase') as string"
          />
          <button
            type="submit"
            class="btn-mini"
            :disabled="busy"
          >
            {{ t('workspace.client.ruta.edit.addPhase') }}
          </button>
        </form>
        <p
          v-if="error"
          class="error"
          role="alert"
        >
          {{ error }}
        </p>
      </BaseCard>

      <BaseCard>
        <div class="t-head">
          <h2>{{ t('workspace.client.ruta.historyTitle') }}</h2>
        </div>
        <p
          v-if="!activityItems.length"
          class="vacio"
        >
          {{ t('workspace.client.actividad.empty') }}
        </p>
        <ActivityFeed
          v-else
          :items="activityItems"
        />
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.ruta {
  display: grid;
  gap: clamp(16px, 2vw, 24px);
}
.t-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
h2 {
  font: 700 17px/1.2 var(--font-primary);
  letter-spacing: -0.02em;
  margin: 0;
}
.label {
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.suave-osc {
  color: var(--ws-gray-soft);
}
.vacio,
.vacia p {
  color: var(--ws-gray);
  margin: 0;
}
.vacia {
  display: grid;
  gap: 14px;
  justify-items: start;
}
.proy {
  display: grid;
  gap: 16px;
}
.proy h2 {
  font: 700 22px/1.1 var(--font-primary);
  margin-top: 6px;
}
.pct {
  font: 400 clamp(44px, 5vw, 64px) / 0.9 var(--font-logo);
}
.linea {
  position: relative;
  height: 42px;
  margin: 4px 12px 0;
}
.linea .via,
.linea .avance {
  position: absolute;
  left: 0;
  top: 15px;
  height: 10px;
  border-radius: 999px;
}
.linea .via {
  right: 0;
  background: rgba(255, 255, 255, 0.16);
}
.linea .avance {
  background: var(--c);
  transition: width 0.8s cubic-bezier(0.22, 1, 0.36, 1);
}
.linea .est {
  position: absolute;
  top: 8px;
  width: 24px;
  height: 24px;
  margin-left: -12px;
  border-radius: 50%;
  background: var(--ws-ink);
  border: 4px solid rgba(255, 255, 255, 0.3);
}
.linea .est.hecha {
  background: var(--ws-paper);
  border-color: var(--ws-paper);
}
.linea .est.actual {
  border-color: var(--c);
}
.linea .tren {
  position: absolute;
  top: -6px;
  margin-left: -15px;
  width: 30px;
  height: 30px;
  color: var(--c);
  transition: left 0.8s cubic-bezier(0.22, 1, 0.36, 1);
}
.tren-hueco {
  fill: var(--ws-ink);
}
.fases {
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  gap: 8px;
}
.fase {
  display: grid;
  gap: 3px;
  min-width: 0;
}
.fase b {
  font-weight: 600;
  font-size: 13.5px;
  overflow-wrap: anywhere;
}
.fase span {
  color: var(--ws-gray-soft);
  font-size: 12px;
}
.fase.actual b {
  color: var(--c);
}
.hito {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid var(--ws-hairline-on-ink);
  padding-top: 12px;
  flex-wrap: wrap;
}
.hito strong {
  font-size: 16px;
}
.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: clamp(16px, 2vw, 24px);
  align-items: start;
}
.mapa-ruta {
  position: relative;
  display: grid;
  padding-left: 56px;
  margin-top: 16px;
}
.mapa-ruta::before {
  content: '';
  position: absolute;
  left: 19px;
  top: 14px;
  bottom: 14px;
  width: 12px;
  border-radius: 999px;
  background: var(--ws-sheet-2);
}
/* The stretch already travelled: from each finished station down to the next. */
.parada.hecha:not(:last-child)::after {
  content: '';
  position: absolute;
  left: -37px;
  top: 19px;
  bottom: -19px;
  width: 12px;
  background: var(--c);
}
.parada {
  position: relative;
  padding: 4px 0 28px;
  display: grid;
  gap: 8px;
}
.parada::before {
  content: '';
  position: absolute;
  left: -47px;
  top: 4px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--ws-paper);
  border: 6px solid var(--ws-sheet-2);
  box-sizing: border-box;
  z-index: 1;
}
.parada.hecha::before {
  border-color: var(--c);
}
.parada.actual::before {
  border-color: var(--ws-ink);
  background: var(--c);
}
.parada h3 {
  font: 700 18px/1.2 var(--font-primary);
  letter-spacing: -0.02em;
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  margin: 0;
}
.nombre-fase {
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  border: 0;
  border-bottom: 1.5px dashed var(--ws-hairline);
  background: none;
  padding: 0 0 2px;
  min-width: 0;
  width: min(100%, 14em);
}
.parada ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}
.parada li {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 14px;
  color: var(--ws-gray);
}
.parada li.ok {
  color: var(--ws-ink);
}
.parada li .hito-nombre::before {
  content: '';
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid currentColor;
  margin-right: 8px;
}
.parada li.ok .hito-nombre::before {
  background: var(--ws-ink);
  border-color: var(--ws-ink);
}
.parada li label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.parada li input[type='checkbox'] {
  width: 16px;
  height: 16px;
  accent-color: var(--ws-ink);
  margin: 0;
}
.parada li small {
  color: var(--ws-gray);
  font-size: 12.5px;
  margin-left: auto;
}
.fecha {
  margin-left: auto;
  font: inherit;
  font-size: 12.5px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 2px 6px;
  background: var(--ws-paper);
  color: var(--ws-ink);
}
.quitar {
  border: 0;
  background: none;
  color: var(--ws-gray);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  padding: 0 4px;
}
.mini-form {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.input-mini {
  flex: 1;
  min-width: 140px;
  height: 34px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 0 10px;
  font: inherit;
  font-size: 13.5px;
  background: var(--ws-paper);
  color: var(--ws-ink);
}
.input-mini.fecha {
  flex: none;
  min-width: 0;
  margin-left: 0;
}
.btn-mini {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 34px;
  padding: 0 14px;
  background: transparent;
  color: var(--ws-ink);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.btn-mini.prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.btn-mini.peligro {
  border-color: var(--ws-hairline);
  color: var(--ws-gray);
}
.btn-mini:disabled {
  opacity: 0.5;
  cursor: default;
}
.acc-fase {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.nueva-fase {
  margin-top: 4px;
}
.error {
  color: var(--ws-rojo);
  font-weight: 600;
  font-size: 13.5px;
  margin: 10px 0 0;
}
@media (max-width: 640px) {
  .fases {
    grid-template-columns: 1fr 1fr;
  }
}
@media (prefers-reduced-motion: reduce) {
  .linea .avance,
  .linea .tren {
    transition: none;
  }
}
</style>
