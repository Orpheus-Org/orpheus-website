<script setup lang="ts">
/**
 * The three automation modules a client's project can have (portal mock,
 * `VISTAS.flujos` / `.pruebas` / `.documentacion`): its automations drawn step
 * by step, its test cases with their results, and its technical notes.
 *
 * `editable` is a team member who manages projects looking at the client's
 * portal: the same page, plus the controls that write it.
 */
import {
  type DocItem,
  FLOW_STATES,
  type FlowItem,
  type FlowState,
  type ModuleKind,
  TEST_RESULTS,
  type TestItem,
  type TestResult,
} from '~/config/clientModules'
import { OPTIONAL_MODULE_LINE } from '~/config/workspaceNav'

const props = defineProps<{ clienteId: string; modulo: ModuleKind; editable?: boolean }>()

type Item = FlowItem | TestItem | DocItem

const { t } = useLocale()
const tm = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.client.modulos.${key}`, params) as string

const items = ref<Item[] | null>(null)
/** The client's automations, to pick the one a test case belongs to. */
const flowNames = ref<string[]>([])
const loadError = ref('')
const formError = ref('')
const busy = ref(false)

const list = <T,>(modulo: ModuleKind) =>
  $fetch<{ data: T[] }>(`/api/modules/${modulo}?clienteId=${props.clienteId}`).then((r) => r.data)

async function load() {
  try {
    items.value = await list<Item>(props.modulo)
    if (props.modulo === 'pruebas' && props.editable)
      flowNames.value = (await list<FlowItem>('flujos')).map((flow) => flow.title)
    loadError.value = ''
  } catch {
    loadError.value = tm('loadFailed')
  }
}
onMounted(load)

const flows = computed(() => (props.modulo === 'flujos' ? (items.value as FlowItem[]) : []))
const tests = computed(() => (props.modulo === 'pruebas' ? (items.value as TestItem[]) : []))
const docs = computed(() => (props.modulo === 'documentacion' ? (items.value as DocItem[]) : []))

const passed = computed(() => tests.value.filter((test) => test.estado === 'pasa').length)
const passedPercent = computed(() =>
  Math.round((passed.value / Math.max(1, tests.value.length)) * 100)
)
/** What the page header says under the title: for tests, how many pass. */
const summary = computed(() =>
  props.modulo === 'pruebas' && items.value
    ? tm('pruebas.summary', { ok: passed.value, n: tests.value.length })
    : tm(`${props.modulo}.description`)
)

async function run(action: () => Promise<unknown>) {
  if (busy.value) return false
  busy.value = true
  formError.value = ''
  try {
    await action()
    await load()
    return true
  } catch {
    formError.value = tm('saveFailed')
    return false
  } finally {
    busy.value = false
  }
}
// `$fetch<unknown>` on purpose, here and below: left to infer, a route written
// as a template string is matched against every API route and TypeScript gives
// up on the depth.
const patch = (id: string, body: object) =>
  run(() => $fetch<unknown>(`/api/module-items/${id}`, { method: 'PATCH', body }))
const remove = (id: string) =>
  run(() => $fetch<unknown>(`/api/module-items/${id}`, { method: 'DELETE' }))

const form = reactive({ title: '', estado: '', ejec: '', pasos: '', flujo: '', desc: '' })
async function add() {
  const title = form.title.trim()
  if (!title) {
    formError.value = tm('needTitle')
    return
  }
  let body: object
  if (props.modulo === 'flujos') {
    const pasos = form.pasos
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean)
    if (!pasos.length) {
      formError.value = tm('flujos.needSteps')
      return
    }
    body = { title, estado: form.estado || 'borrador', payload: { ejec: form.ejec, pasos } }
  } else if (props.modulo === 'pruebas') {
    body = { title, estado: form.estado || 'pendiente', payload: { flujo: form.flujo } }
  } else {
    body = { title, payload: { desc: form.desc } }
  }
  const ok = await run(() =>
    $fetch<unknown>(`/api/modules/${props.modulo}`, {
      method: 'POST',
      body: { clienteId: props.clienteId, ...body },
    })
  )
  if (ok) Object.assign(form, { title: '', estado: '', ejec: '', pasos: '', flujo: '', desc: '' })
}

const FLOW_VARIANT: Record<FlowState, 'curso' | 'pend' | 'prox'> = {
  activo: 'curso',
  prueba: 'pend',
  borrador: 'prox',
}
/** The line a flow is drawn with: running, being tested, or not yet. */
const FLOW_COLOR: Record<FlowState, string> = {
  activo: 'var(--ws-esmeralda)',
  prueba: 'var(--ws-lima)',
  borrador: 'var(--ws-sheet-2)',
}
const TEST_VARIANT: Record<TestResult, 'curso' | 'rojo' | 'pend'> = {
  pasa: 'curso',
  falla: 'rojo',
  pendiente: 'pend',
}
const value = (event: Event) => (event.target as HTMLSelectElement).value
</script>

<template>
  <div class="modulo">
    <PageHeader
      :title="t(`workspace.nav.${modulo}`) as string"
      :description="summary"
    >
      <template #actions><LineBullet :n="OPTIONAL_MODULE_LINE[modulo]" /></template>
    </PageHeader>
    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>
    <p
      v-else-if="!items"
      class="suave"
    >
      {{ t('workspace.common.loading') }}
    </p>

    <template v-else>
      <p
        v-if="formError"
        class="error"
        role="alert"
      >
        {{ formError }}
      </p>

      <!-- ============ Flujos ============ -->
      <template v-if="modulo === 'flujos'">
        <BaseCard
          v-for="flow in flows"
          :key="flow.id"
          class="flujo"
        >
          <div class="t-head">
            <h2>{{ flow.title }}</h2>
            <span class="meta">
              <select
                v-if="editable"
                :value="flow.estado"
                :disabled="busy"
                :aria-label="tm('flujos.stateOf', { title: flow.title })"
                @change="patch(flow.id, { estado: value($event) })"
              >
                <option
                  v-for="state in FLOW_STATES"
                  :key="state"
                  :value="state"
                >
                  {{ tm(`flujos.state.${state}`) }}
                </option>
              </select>
              <StatusChip
                v-else
                :variant="FLOW_VARIANT[flow.estado]"
                >{{ tm(`flujos.state.${flow.estado}`) }}</StatusChip
              >
              <span class="dato suave">{{ flow.payload.ejec || '—' }}</span>
              <button
                v-if="editable"
                type="button"
                class="liga"
                :disabled="busy"
                @click="remove(flow.id)"
              >
                {{ tm('remove') }}
              </button>
            </span>
          </div>
          <ol
            class="flujo-linea"
            :style="{ '--c': FLOW_COLOR[flow.estado] }"
          >
            <li
              v-for="(paso, i) in flow.payload.pasos"
              :key="i"
              class="nodo"
            >
              <span
                class="p"
                aria-hidden="true"
              />{{ paso }}
            </li>
          </ol>
        </BaseCard>
        <p
          v-if="!flows.length"
          class="suave"
        >
          {{ tm('flujos.empty') }}
        </p>
      </template>

      <!-- ============ Pruebas ============ -->
      <BaseCard v-else-if="modulo === 'pruebas'">
        <ProgressBar :percent="passedPercent" />
        <div class="tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>{{ tm('pruebas.colCase') }}</th>
                <th>{{ tm('pruebas.colFlow') }}</th>
                <th>{{ tm('pruebas.colResult') }}</th>
                <th v-if="editable" />
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="test in tests"
                :key="test.id"
              >
                <td>{{ test.title }}</td>
                <td class="suave">{{ test.payload.flujo || '—' }}</td>
                <td>
                  <select
                    v-if="editable"
                    :value="test.estado"
                    :disabled="busy"
                    :aria-label="tm('pruebas.resultOf', { title: test.title })"
                    @change="patch(test.id, { estado: value($event) })"
                  >
                    <option
                      v-for="result in TEST_RESULTS"
                      :key="result"
                      :value="result"
                    >
                      {{ tm(`pruebas.result.${result}`) }}
                    </option>
                  </select>
                  <StatusChip
                    v-else
                    :variant="TEST_VARIANT[test.estado]"
                    >{{ tm(`pruebas.result.${test.estado}`) }}</StatusChip
                  >
                </td>
                <td v-if="editable">
                  <button
                    type="button"
                    class="liga"
                    :disabled="busy"
                    @click="remove(test.id)"
                  >
                    {{ tm('remove') }}
                  </button>
                </td>
              </tr>
              <tr v-if="!tests.length">
                <td
                  :colspan="editable ? 4 : 3"
                  class="suave"
                >
                  {{ tm('pruebas.empty') }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </BaseCard>

      <!-- ============ Documentación técnica ============ -->
      <template v-else>
        <div
          v-if="docs.length"
          class="cards"
        >
          <BaseCard
            v-for="doc in docs"
            :key="doc.id"
          >
            <span class="ic"><BaseIcon name="libro" /></span>
            <h2>{{ doc.title }}</h2>
            <p class="suave">{{ doc.payload.desc }}</p>
            <button
              v-if="editable"
              type="button"
              class="liga"
              :disabled="busy"
              @click="remove(doc.id)"
            >
              {{ tm('remove') }}
            </button>
          </BaseCard>
        </div>
        <p
          v-else
          class="suave"
        >
          {{ tm('documentacion.empty') }}
        </p>
      </template>

      <!-- ============ team: add a row ============ -->
      <BaseCard v-if="editable">
        <form
          class="form"
          novalidate
          @submit.prevent="add"
        >
          <h3>{{ tm(`${modulo}.addTitle`) }}</h3>
          <label class="campo">
            <span>{{ tm(`${modulo}.titleLabel`) }}</span>
            <input
              v-model="form.title"
              maxlength="120"
            />
          </label>
          <template v-if="modulo === 'flujos'">
            <label class="campo">
              <span>{{ tm('flujos.stateLabel') }}</span>
              <select v-model="form.estado">
                <option value="">{{ tm('flujos.state.borrador') }}</option>
                <option value="prueba">{{ tm('flujos.state.prueba') }}</option>
                <option value="activo">{{ tm('flujos.state.activo') }}</option>
              </select>
            </label>
            <label class="campo">
              <span>{{ tm('flujos.runsLabel') }}</span>
              <input
                v-model="form.ejec"
                maxlength="60"
                :placeholder="tm('flujos.runsPlaceholder')"
              />
            </label>
            <label class="campo ancho">
              <span>{{ tm('flujos.stepsLabel') }}</span>
              <textarea
                v-model="form.pasos"
                rows="4"
                :placeholder="tm('flujos.stepsPlaceholder')"
              />
            </label>
          </template>
          <template v-else-if="modulo === 'pruebas'">
            <label class="campo">
              <span>{{ tm('pruebas.colFlow') }}</span>
              <select v-model="form.flujo">
                <option value="">—</option>
                <option
                  v-for="name in flowNames"
                  :key="name"
                  :value="name"
                >
                  {{ name }}
                </option>
              </select>
            </label>
          </template>
          <label
            v-else
            class="campo ancho"
          >
            <span>{{ tm('documentacion.descLabel') }}</span>
            <input
              v-model="form.desc"
              maxlength="400"
            />
          </label>
          <div class="ancho">
            <button
              class="btn-chico btn-prim"
              type="submit"
              :disabled="busy"
            >
              {{ tm('add') }}
            </button>
          </div>
        </form>
      </BaseCard>
    </template>
  </div>
</template>

<style scoped>
.modulo {
  display: grid;
  gap: clamp(14px, 2vw, 22px);
}
.t-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.meta {
  display: flex;
  gap: 8px;
  align-items: center;
}
h2 {
  font: 800 18px var(--font-headers);
  margin: 0;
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
.dato {
  font-family: var(--font-secondary);
  font-size: 13px;
}
/* A flow reads as a metro line: one station per step, the first one filled. */
.flujo-linea {
  list-style: none;
  margin: 0;
  display: flex;
  align-items: flex-start;
  overflow-x: auto;
  padding: 6px 2px 10px;
}
.nodo {
  flex: 1 0 118px;
  position: relative;
  display: grid;
  justify-items: center;
  gap: 6px;
  text-align: center;
  font-size: 12px;
  line-height: 1.25;
  padding: 0 4px;
}
.nodo .p {
  position: relative;
  z-index: 1;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--ws-paper);
  border: 6px solid var(--c);
}
.nodo:first-child .p {
  background: var(--c);
  border-color: var(--ws-ink);
}
.nodo + .nodo::before {
  content: '';
  position: absolute;
  top: 9px;
  right: 50%;
  width: 100%;
  height: 8px;
  background: var(--c);
}
.tabla-wrap {
  overflow-x: auto;
  margin-top: 14px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14.5px;
}
th {
  text-align: left;
  font: 400 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 0 10px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
}
td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  vertical-align: middle;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.cards :deep(.card) {
  display: grid;
  gap: 8px;
  align-content: start;
}
.ic {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--ws-sheet);
  display: grid;
  place-items: center;
}
select {
  height: 32px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 0 8px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 13px;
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
  justify-self: start;
}
.form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.ancho {
  grid-column: 1 / -1;
}
.campo {
  display: grid;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
}
.campo input,
.campo select,
.campo textarea {
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 8px 10px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 14px;
  font-weight: 400;
}
.campo input,
.campo select {
  height: 38px;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 13px;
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
