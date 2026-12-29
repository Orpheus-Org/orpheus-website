<script setup lang="ts">
/**
 * "Reportes" — a client's indicators with their trend, the week-by-week chart
 * and the team's recommendations (portal mock, `VISTAS.reportes`).
 *
 * `editable` is a team member who keeps results up to date looking at the
 * client's portal: the same page, plus the forms that write it.
 */
import type { ClientReport, ReportKpi } from '~/config/clientModules'

const props = defineProps<{ clienteId: string; editable?: boolean }>()

const { t } = useLocale()
const tr = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.client.reportes.${key}`, params) as string

const report = ref<ClientReport | null>(null)
const loadError = ref('')
const formError = ref('')
const busy = ref(false)

onMounted(async () => {
  try {
    report.value = (
      await $fetch<{ data: ClientReport }>(`/api/reports?clienteId=${props.clienteId}`)
    ).data
  } catch {
    loadError.value = tr('loadFailed')
  }
})

/** Every write answers with the whole report, so the page is never half-updated. */
async function write(url: string, method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', body?: object) {
  if (busy.value) return false
  busy.value = true
  formError.value = ''
  try {
    report.value = (await $fetch<{ data: ClientReport }>(url, { method, body })).data
    return true
  } catch {
    formError.value = tr('saveFailed')
    return false
  } finally {
    busy.value = false
  }
}

/** "9, 10, 12.5" → [9, 10, 12.5]; `null` when anything in it is not a number. */
function parseNumbers(text: string): number[] | null {
  const parts = text
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean)
  const numbers = parts.map(Number)
  return parts.length && numbers.every((n) => Number.isFinite(n)) ? numbers : null
}

// --- indicators
const kpiForm = reactive({ id: '', nombre: '', valor: '', delta: '', serie: '' })
function editKpi(kpi: ReportKpi) {
  Object.assign(kpiForm, {
    id: kpi.id,
    nombre: kpi.nombre,
    valor: kpi.valor,
    delta: kpi.delta ?? '',
    serie: kpi.serie.join(', '),
  })
}
function resetKpi() {
  Object.assign(kpiForm, { id: '', nombre: '', valor: '', delta: '', serie: '' })
}
async function saveKpi() {
  const serie = parseNumbers(kpiForm.serie)
  if (!kpiForm.nombre.trim() || !kpiForm.valor.trim()) {
    formError.value = tr('needNameValue')
    return
  }
  if (!serie || serie.length < 2) {
    formError.value = tr('needSeries')
    return
  }
  const body = {
    nombre: kpiForm.nombre,
    valor: kpiForm.valor,
    delta: kpiForm.delta || null,
    serie,
  }
  const ok = kpiForm.id
    ? await write(`/api/reports/kpis/${kpiForm.id}`, 'PATCH', body)
    : await write('/api/reports/kpis', 'POST', { clienteId: props.clienteId, ...body })
  if (ok) resetKpi()
}
async function removeKpi(kpi: ReportKpi) {
  if ((await write(`/api/reports/kpis/${kpi.id}`, 'DELETE')) && kpiForm.id === kpi.id) resetKpi()
}

// --- weekly chart
const weekForm = reactive({ titulo: '', unidad: '', valores: '' })
watch(
  () => report.value?.weekly,
  (weekly) => {
    weekForm.titulo = weekly?.titulo ?? ''
    weekForm.unidad = weekly?.unidad ?? ''
    weekForm.valores = weekly?.datos.map((d) => d.valor).join(', ') ?? ''
  },
  { immediate: true }
)
async function saveWeek() {
  const valores = parseNumbers(weekForm.valores)
  if (!weekForm.titulo.trim() || !valores || valores.some((v) => v < 0)) {
    formError.value = tr('needWeek')
    return
  }
  await write('/api/reports/weekly', 'PUT', {
    clienteId: props.clienteId,
    titulo: weekForm.titulo,
    unidad: weekForm.unidad,
    // Weeks are numbered in order: S1 is the oldest.
    datos: valores.map((valor, i) => ({ etiqueta: `S${i + 1}`, valor })),
  })
}
const removeWeek = () =>
  write('/api/reports/weekly', 'PUT', { clienteId: props.clienteId, titulo: '-', datos: [] })

// --- recommendations
const recoText = ref('')
async function addReco() {
  if (!recoText.value.trim()) return
  if (
    await write('/api/reports/recommendations', 'POST', {
      clienteId: props.clienteId,
      body: recoText.value,
    })
  )
    recoText.value = ''
}

/** The mock cycles the bullets through three service lines. */
const RECO_LINES = [1, 3, 2]
</script>

<template>
  <div class="reportes">
    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>
    <p
      v-else-if="!report"
      class="suave"
    >
      {{ t('workspace.common.loading') }}
    </p>

    <template v-else>
      <div
        v-if="report.kpis.length"
        class="kpis"
      >
        <div
          v-for="kpi in report.kpis"
          :key="kpi.id"
          class="kpi"
        >
          <span class="label">{{ kpi.nombre }}</span>
          <span class="v">{{ kpi.valor }}</span>
          <span class="d"
            ><b v-if="kpi.delta">{{ kpi.delta }}</b>
            {{ tr('inWeeks', { n: kpi.serie.length }) }}</span
          >
          <SparkLine
            :serie="kpi.serie"
            :label="tr('trendOf', { nombre: kpi.nombre, n: kpi.serie.length })"
          />
          <span
            v-if="editable"
            class="acciones"
          >
            <button
              type="button"
              class="liga"
              @click="editKpi(kpi)"
            >
              {{ tr('edit') }}
            </button>
            <button
              type="button"
              class="liga"
              :disabled="busy"
              @click="removeKpi(kpi)"
            >
              {{ tr('remove') }}
            </button>
          </span>
        </div>
      </div>
      <BaseCard v-else>
        <h2>{{ tr('emptyTitle') }}</h2>
        <p class="suave">{{ tr('emptyBody') }}</p>
      </BaseCard>

      <div
        v-if="report.weekly || report.recommendations.length"
        class="grid-2"
      >
        <BaseCard v-if="report.weekly">
          <h2>{{ report.weekly.titulo }}</h2>
          <WeekBars
            :titulo="report.weekly.titulo"
            :unidad="report.weekly.unidad"
            :datos="report.weekly.datos"
          />
        </BaseCard>
        <BaseCard v-if="report.recommendations.length">
          <h2>{{ tr('recommendations') }}</h2>
          <div class="reco">
            <div
              v-for="(reco, i) in report.recommendations"
              :key="reco.id"
            >
              <LineBullet :n="RECO_LINES[i % 3]!" />
              <p>
                {{ reco.body }}
                <button
                  v-if="editable"
                  type="button"
                  class="liga"
                  :disabled="busy"
                  @click="write(`/api/reports/recommendations/${reco.id}`, 'DELETE')"
                >
                  {{ tr('remove') }}
                </button>
              </p>
            </div>
          </div>
        </BaseCard>
      </div>

      <BaseCard
        v-if="editable"
        class="edicion"
      >
        <h2>{{ tr('editTitle') }}</h2>
        <p class="suave">{{ tr('editIntro') }}</p>
        <p
          v-if="formError"
          class="error"
          role="alert"
        >
          {{ formError }}
        </p>

        <form
          class="form"
          data-form="kpi"
          novalidate
          @submit.prevent="saveKpi"
        >
          <h3>{{ kpiForm.id ? tr('kpiEditing') : tr('kpiNew') }}</h3>
          <label class="campo">
            <span>{{ tr('kpiName') }}</span>
            <input
              v-model="kpiForm.nombre"
              maxlength="60"
              :placeholder="tr('kpiNamePlaceholder')"
            />
          </label>
          <label class="campo">
            <span>{{ tr('kpiValue') }}</span>
            <input
              v-model="kpiForm.valor"
              maxlength="20"
              placeholder="18.4k"
            />
          </label>
          <label class="campo">
            <span>{{ tr('kpiDelta') }}</span>
            <input
              v-model="kpiForm.delta"
              maxlength="20"
              placeholder="+22%"
            />
          </label>
          <label class="campo ancho">
            <span>{{ tr('kpiSeries') }}</span>
            <input
              v-model="kpiForm.serie"
              placeholder="9, 10, 12, 11, 13, 15, 16, 18.4"
            />
          </label>
          <div class="ancho botones">
            <button
              class="btn-chico btn-prim"
              type="submit"
              :disabled="busy"
            >
              {{ kpiForm.id ? tr('kpiSave') : tr('kpiAdd') }}
            </button>
            <button
              v-if="kpiForm.id"
              class="btn-chico"
              type="button"
              @click="resetKpi"
            >
              {{ tr('cancel') }}
            </button>
          </div>
        </form>

        <form
          class="form"
          data-form="semanas"
          novalidate
          @submit.prevent="saveWeek"
        >
          <h3>{{ tr('weekTitle') }}</h3>
          <label class="campo">
            <span>{{ tr('weekName') }}</span>
            <input
              v-model="weekForm.titulo"
              maxlength="80"
              :placeholder="tr('weekNamePlaceholder')"
            />
          </label>
          <label class="campo">
            <span>{{ tr('weekUnit') }}</span>
            <input
              v-model="weekForm.unidad"
              maxlength="30"
              :placeholder="tr('weekUnitPlaceholder')"
            />
          </label>
          <label class="campo ancho">
            <span>{{ tr('weekValues') }}</span>
            <input
              v-model="weekForm.valores"
              placeholder="22, 28, 31, 35, 30, 38, 41, 46"
            />
          </label>
          <div class="ancho botones">
            <button
              class="btn-chico btn-prim"
              type="submit"
              :disabled="busy"
            >
              {{ tr('weekSave') }}
            </button>
            <button
              v-if="report.weekly"
              class="btn-chico"
              type="button"
              :disabled="busy"
              @click="removeWeek"
            >
              {{ tr('weekRemove') }}
            </button>
          </div>
        </form>

        <form
          class="form"
          data-form="reco"
          novalidate
          @submit.prevent="addReco"
        >
          <h3>{{ tr('recoTitle') }}</h3>
          <label class="campo ancho">
            <span>{{ tr('recoLabel') }}</span>
            <input
              v-model="recoText"
              maxlength="400"
            />
          </label>
          <div class="ancho botones">
            <button
              class="btn-chico btn-prim"
              type="submit"
              :disabled="busy"
            >
              {{ tr('recoAdd') }}
            </button>
          </div>
        </form>
      </BaseCard>
    </template>
  </div>
</template>

<style scoped>
.reportes {
  display: grid;
  gap: clamp(14px, 2vw, 22px);
}
.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.kpi {
  background: var(--ws-paper);
  border: 1px solid var(--ws-hairline);
  border-radius: 12px;
  padding: 16px;
  display: grid;
  gap: 6px;
}
.kpi .label {
  font: 700 11px/1.3 var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
}
.kpi .v {
  font: 400 38px/1 var(--font-logo);
  font-variant-numeric: tabular-nums;
}
.kpi .d {
  font-size: 12.5px;
  color: var(--ws-gray);
}
.kpi .d b {
  color: var(--ws-esmeralda);
  font-weight: 600;
}
.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: clamp(14px, 2vw, 22px);
  align-items: start;
}
h2 {
  font: 800 18px var(--font-headers);
  margin: 0 0 10px;
}
h3 {
  grid-column: 1 / -1;
  font: 700 11px/1.3 var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  margin: 0;
}
.suave {
  color: var(--ws-gray);
  font-size: 14px;
  margin: 0;
}
.reco {
  display: grid;
  gap: 10px;
}
.reco > div {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}
.reco p {
  font-size: 14.5px;
  margin: 0;
}
.acciones {
  display: flex;
  gap: 12px;
}
.liga {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-size: 12.5px;
  color: var(--ws-gray);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.edicion {
  display: grid;
  gap: 16px;
}
.edicion h2 {
  margin: 0;
}
.form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--ws-hairline);
}
.ancho {
  grid-column: 1 / -1;
}
.botones {
  display: flex;
  gap: 8px;
}
.campo {
  display: grid;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
}
.campo input {
  height: 38px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 0 10px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 14px;
  font-weight: 400;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 13px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  cursor: pointer;
}
.btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.btn-chico:disabled,
.liga:disabled {
  opacity: 0.5;
  cursor: default;
}
.error {
  color: var(--ws-rojo);
  font-weight: 600;
  margin: 0;
}
</style>
