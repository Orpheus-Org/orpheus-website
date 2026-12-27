<script setup lang="ts">
/**
 * Scripts (portal mock, `panelGuiones`): every piece's script with its state,
 * the form to start one, and the open script's hook, scenes and shots.
 * Production writes it and sends it to approval; Dirección approves it with
 * the client; once approved it is recorded.
 */
import {
  canMoveScript,
  CONTENT_CHANNELS,
  CONTENT_FORMATS,
  CONTENT_STAGE_TONE,
  type ProductionState,
  type Scene,
  type Script,
  SCRIPT_STATE_TONE,
  SCRIPT_STATES,
  type ScriptState,
} from '~/config/production'
import type { TeamRole } from '~/config/workspaceNav'
import { shortDay } from '~/utils/salesFormat'
import { shotListHtml } from '~/utils/shotList'

const props = defineProps<{ state: ProductionState; teamRole: TeamRole | null }>()
const emit = defineEmits<{ update: [state: ProductionState]; schedule: [scriptId: string] }>()
/** The script that is open. */
const openId = defineModel<string | null>('openId', { required: true })

const { t } = useLocale()
const tg = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.produccion.guiones.${key}`, params) as string
const stateName = (state: ScriptState) => t(`workspace.produccion.scriptState.${state}`) as string

const { busy, error, save } = useProductionSave((state) => emit('update', state))

const empresaOf = (clienteId: string) =>
  props.state.clientes.find((c) => c.id === clienteId)?.empresa ?? ''

// What needs someone first: waiting for approval, then drafts.
const ORDER: Record<ScriptState, number> = { por_aprobar: 0, borrador: 1, aprobado: 2, grabado: 3 }
const list = computed(() =>
  [...props.state.guiones].sort((a, b) => ORDER[a.estado] - ORDER[b.estado])
)

// --- new script ---
const form = reactive({
  titulo: '',
  clienteId: props.state.clientes[0]?.id ?? '',
  duracion: '',
  formato: CONTENT_FORMATS[0] as string,
  canal: CONTENT_CHANNELS[0] as string,
  pieceId: '',
})
/** The client's publications that have no script yet. */
const freePieces = computed(() => {
  const taken = new Set(props.state.guiones.map((g) => g.pieceId))
  return props.state.piezas.filter(
    (p) => p.clienteId === form.clienteId && !taken.has(p.id) && p.etapa !== 'publicado'
  )
})
watch(
  () => form.clienteId,
  () => (form.pieceId = '')
)
watch(
  () => form.pieceId,
  (id) => {
    const piece = props.state.piezas.find((p) => p.id === id)
    if (piece)
      Object.assign(form, { titulo: piece.titulo, formato: piece.formato, canal: piece.canal })
  }
)
const titleInput = ref<HTMLInputElement>()
async function create() {
  if (!form.titulo.trim()) return titleInput.value?.focus()
  const { pieceId, ...body } = form
  const saved = await save<ProductionState & { scriptId: string }>('/api/scripts', 'POST', {
    ...body,
    ...(pieceId ? { pieceId } : {}),
  })
  if (!saved) return
  openId.value = saved.scriptId
  Object.assign(form, { titulo: '', duracion: '', pieceId: '' })
}

// --- the open script, edited on a copy until it is saved ---
const open = computed(() => props.state.guiones.find((g) => g.id === openId.value) ?? null)
const draft = reactive({ gancho: '', cta: '', duracion: '', notas: '', escenas: [] as Scene[] })
watch(
  open,
  (script, before) => {
    // The same script coming back from a save keeps what is being typed.
    if (!script || (before && before.id === script.id && busy.value)) return
    Object.assign(draft, {
      gancho: script.gancho,
      cta: script.cta,
      duracion: script.duracion,
      notas: script.notas,
      escenas: script.escenas.map((scene) => ({ ...scene })),
    })
  },
  { immediate: true }
)
const piece = computed(() => props.state.piezas.find((p) => p.id === open.value?.pieceId) ?? null)
/** The recording (not the delivery) this script is booked on. */
const shoot = computed(
  () =>
    props.state.rodajes.find(
      (r) => r.tipo !== 'entrega' && !!open.value && r.guiones.includes(open.value.id)
    ) ?? null
)
const can = (to: ScriptState) =>
  !!open.value && canMoveScript(props.teamRole, open.value.estado, to)

const savedNote = ref('')
async function persist(estado?: ScriptState) {
  if (!open.value) return false
  savedNote.value = ''
  const saved = await save(`/api/scripts/${open.value.id}`, 'PATCH', {
    ...draft,
    ...(estado ? { estado } : {}),
  })
  if (saved)
    savedNote.value = estado ? tg(`moved.${estado}`, { titulo: open.value.titulo }) : tg('saved')
  return !!saved
}
watch(openId, () => (savedNote.value = ''))
async function scheduleShoot() {
  if (open.value && (await persist())) emit('schedule', open.value.id)
}
function showShots(script: Script) {
  const html = shotListHtml({ ...script, ...draft }, empresaOf(script.clienteId), {
    suffix: tg('shots.suffix'),
    hook: tg('shots.hook'),
    shot: tg('scene.shot'),
    action: tg('scene.action'),
    voice: tg('scene.voice'),
    closing: tg('shots.closing'),
    notes: tg('notes'),
  })
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

const detail = ref<HTMLElement>()
async function select(id: string) {
  openId.value = id
  await nextTick()
  if (window.innerWidth < 900) detail.value?.scrollIntoView({ block: 'start' })
}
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
    <div class="grid-2 guiones">
      <div class="col">
        <BaseCard data-seccion="guiones">
          <div class="t-head">
            <h2 class="v-titulo">{{ tg('listTitle') }}</h2>
            <span class="acciones">
              <ToneChip
                v-for="estado in SCRIPT_STATES"
                :key="estado"
                :tone="SCRIPT_STATE_TONE[estado]"
                >{{ stateName(estado) }}</ToneChip
              >
            </span>
          </div>
          <div class="lista">
            <button
              v-for="script in list"
              :key="script.id"
              type="button"
              class="fila g-item"
              :class="{ on: script.id === openId }"
              :data-guion="script.id"
              @click="select(script.id)"
            >
              <span>
                <b>{{ script.titulo }}</b>
                <small
                  >{{ empresaOf(script.clienteId) }} · {{ script.formato }} · {{ script.canal
                  }}<template v-if="script.duracion"> · {{ script.duracion }}</template></small
                >
              </span>
              <ToneChip :tone="SCRIPT_STATE_TONE[script.estado]">{{
                stateName(script.estado)
              }}</ToneChip>
            </button>
            <p
              v-if="!list.length"
              class="vacio"
            >
              {{ tg('empty') }}
            </p>
          </div>
        </BaseCard>

        <BaseCard>
          <h2 class="v-titulo">{{ tg('newTitle') }}</h2>
          <form
            v-if="state.clientes.length"
            class="form-grid"
            data-form="guion"
            @submit.prevent="create"
          >
            <label class="campo">
              {{ tg('client') }}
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
              {{ tg('publication') }}
              <select
                v-model="form.pieceId"
                data-campo="pieza"
              >
                <option value="">{{ tg('noPublication') }}</option>
                <option
                  v-for="p in freePieces"
                  :key="p.id"
                  :value="p.id"
                >
                  {{ shortDay(p.fecha) }} · {{ p.titulo }}
                </option>
              </select>
            </label>
            <label class="campo ancho">
              {{ tg('piece') }}
              <input
                ref="titleInput"
                v-model="form.titulo"
                maxlength="120"
                :placeholder="tg('piecePlaceholder')"
              />
            </label>
            <label class="campo">
              {{ tg('format') }}
              <select v-model="form.formato">
                <option
                  v-for="format in CONTENT_FORMATS"
                  :key="format"
                >
                  {{ format }}
                </option>
              </select>
            </label>
            <label class="campo">
              {{ tg('channel') }}
              <select v-model="form.canal">
                <option
                  v-for="channel in CONTENT_CHANNELS"
                  :key="channel"
                >
                  {{ channel }}
                </option>
              </select>
            </label>
            <label class="campo">
              {{ tg('duration') }}
              <input
                v-model="form.duracion"
                maxlength="30"
                :placeholder="tg('durationPlaceholder')"
              />
            </label>
            <div class="ancho">
              <button
                type="submit"
                class="btn-chico btn-prim"
                :disabled="busy"
              >
                {{ tg('create') }}
              </button>
            </div>
          </form>
          <p
            v-else
            class="vacio"
          >
            {{ t('workspace.produccion.noClients') }}
          </p>
        </BaseCard>
      </div>

      <div
        ref="detail"
        class="col ancla"
      >
        <BaseCard
          v-if="open"
          data-seccion="guion-abierto"
        >
          <div class="t-head">
            <div>
              <span class="label suave"
                >{{ empresaOf(open.clienteId) }} · {{ open.formato }} · {{ open.canal }}</span
              >
              <h2 class="v-titulo">{{ open.titulo }}</h2>
            </div>
            <ToneChip :tone="SCRIPT_STATE_TONE[open.estado]">{{ stateName(open.estado) }}</ToneChip>
          </div>
          <div class="g-meta">
            <span
              v-if="piece"
              class="acciones"
            >
              {{ tg('publishes') }} <b>{{ shortDay(piece.fecha) }}</b>
              <ToneChip :tone="CONTENT_STAGE_TONE[piece.etapa]">{{
                t(`workspace.produccion.stage.${piece.etapa}`)
              }}</ToneChip>
            </span>
            <span v-if="shoot"
              >{{ tg('records') }} <b>{{ shortDay(shoot.fecha) }} · {{ shoot.hora }}</b
              ><template v-if="shoot.lugar"> · {{ shoot.lugar }}</template></span
            >
            <span
              v-else
              class="suave"
              >{{ tg('noShoot') }}</span
            >
          </div>
          <form
            class="form-grid"
            data-form="guion-edicion"
            @submit.prevent="persist()"
          >
            <label class="campo ancho">
              {{ tg('hook') }}
              <input
                v-model="draft.gancho"
                maxlength="600"
                data-campo="gancho"
              />
            </label>
            <div class="ancho">
              <span class="label suave">{{ tg('scenes') }}</span>
              <div
                class="g-escenas"
                role="table"
                :aria-label="tg('scenes')"
              >
                <div
                  class="g-esc g-esc-cab"
                  role="row"
                >
                  <span role="columnheader">#</span>
                  <span role="columnheader">{{ tg('scene.shot') }}</span>
                  <span role="columnheader">{{ tg('scene.action') }}</span>
                  <span role="columnheader">{{ tg('scene.voice') }}</span>
                  <span />
                </div>
                <div
                  v-for="(scene, i) in draft.escenas"
                  :key="i"
                  class="g-esc campo"
                  role="row"
                  :data-escena="i"
                >
                  <span class="dato">{{ String(i + 1).padStart(2, '0') }}</span>
                  <input
                    v-model="scene.toma"
                    maxlength="600"
                    :aria-label="tg('scene.shotOf', { n: i + 1 })"
                  />
                  <textarea
                    v-model="scene.accion"
                    rows="2"
                    maxlength="600"
                    :aria-label="tg('scene.actionOf', { n: i + 1 })"
                  />
                  <textarea
                    v-model="scene.voz"
                    rows="2"
                    maxlength="600"
                    :aria-label="tg('scene.voiceOf', { n: i + 1 })"
                  />
                  <button
                    type="button"
                    class="btn-chico btn-link"
                    :aria-label="tg('scene.remove', { n: i + 1 })"
                    @click="draft.escenas.splice(i, 1)"
                  >
                    ×
                  </button>
                </div>
              </div>
              <button
                type="button"
                class="btn-chico mas"
                data-accion="agregar-escena"
                :disabled="draft.escenas.length >= 40"
                @click="draft.escenas.push({ toma: '', accion: '', voz: '' })"
              >
                {{ tg('scene.add') }}
              </button>
            </div>
            <label class="campo">
              {{ tg('closing') }}
              <input
                v-model="draft.cta"
                maxlength="600"
              />
            </label>
            <label class="campo">
              {{ tg('duration') }}
              <input
                v-model="draft.duracion"
                maxlength="30"
              />
            </label>
            <label class="campo ancho">
              {{ tg('notes') }}
              <textarea
                v-model="draft.notas"
                rows="3"
                maxlength="2000"
              />
            </label>
            <div class="ancho acciones">
              <button
                type="submit"
                class="btn-chico"
                :disabled="busy"
              >
                {{ tg('save') }}
              </button>
              <button
                v-if="can('por_aprobar')"
                type="button"
                class="btn-chico btn-prim"
                data-estado="por_aprobar"
                :disabled="busy"
                @click="persist('por_aprobar')"
              >
                {{ tg('send') }}
              </button>
              <button
                v-if="can('aprobado')"
                type="button"
                class="btn-chico btn-prim"
                data-estado="aprobado"
                :disabled="busy"
                @click="persist('aprobado')"
              >
                {{ tg('approve') }}
              </button>
              <span
                v-else-if="open.estado === 'por_aprobar'"
                class="suave"
                >{{ tg('waiting') }}</span
              >
              <button
                v-if="can('grabado')"
                type="button"
                class="btn-chico btn-prim"
                data-estado="grabado"
                :disabled="busy"
                @click="persist('grabado')"
              >
                {{ tg('markRecorded') }}
              </button>
              <button
                v-if="can('borrador')"
                type="button"
                class="btn-chico"
                data-estado="borrador"
                :disabled="busy"
                @click="persist('borrador')"
              >
                {{ tg('backToDraft') }}
              </button>
              <button
                v-if="!shoot && open.estado !== 'grabado'"
                type="button"
                class="btn-chico"
                data-accion="agendar"
                :disabled="busy"
                @click="scheduleShoot"
              >
                {{ tg('schedule') }}
              </button>
              <button
                type="button"
                class="btn-chico btn-link"
                data-accion="tomas"
                @click="showShots(open)"
              >
                {{ tg('shots.open') }}
              </button>
            </div>
            <p
              v-if="savedNote"
              class="aviso ancho"
              role="status"
            >
              {{ savedNote }}
            </p>
          </form>
        </BaseCard>
        <BaseCard v-else>
          <p class="vacio">{{ tg('pick') }}</p>
        </BaseCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
.g-item {
  background: none;
  border-width: 1px 0 0;
  border-color: var(--ws-hairline);
  border-style: solid;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  width: 100%;
}
.g-item:first-child {
  border-top: 0;
}
.g-item.on b {
  text-decoration: underline;
}
h2 + .form-grid {
  margin-top: 14px;
}
.g-meta {
  display: flex;
  gap: 8px 18px;
  flex-wrap: wrap;
  align-items: center;
  font-size: 13.5px;
  margin: 12px 0 16px;
}
.g-escenas {
  display: grid;
  gap: 6px;
  margin-top: 6px;
}
.g-esc {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) minmax(0, 1.2fr) minmax(0, 1.2fr) 26px;
  gap: 6px;
  align-items: start;
}
.g-esc-cab span {
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ws-gray);
}
.g-esc .dato {
  padding-top: 10px;
  font-weight: 400;
}
.g-esc .btn-link {
  text-decoration: none;
  font-size: 18px;
  padding: 0;
  justify-content: center;
}
.mas {
  margin-top: 8px;
}
.ancla {
  scroll-margin-top: 80px;
}
@media (max-width: 900px) {
  .guiones {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 560px) {
  /* Three fields side by side do not fit: each scene stacks its fields. */
  .g-esc {
    grid-template-columns: 26px minmax(0, 1fr) 26px;
  }
  .g-esc-cab {
    display: none;
  }
  .g-esc textarea,
  .g-esc input {
    grid-column: 2;
  }
  .g-esc .btn-chico {
    grid-column: 3;
    grid-row: 1;
  }
}
</style>
