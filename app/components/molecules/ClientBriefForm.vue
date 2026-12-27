<script
  setup
  lang="ts"
>
/**
 * Authenticated client brief — deliberately separate from the public `/brief`
 * flow / useBriefStore (the anonymous, step-by-step wizard that posts to an
 * external webhook). Reuses the same field catalog (`briefFields.ts`) the
 * `PUT /api/brief` endpoint validates against, and the same field atoms
 * (BaseInput/BaseTextarea/PillGroup), but as one flat form with local state
 * seeded from `GET /api/brief` — no step navigation, no webhook.
 */
import { BRIEF_STEP_FIELDS, BRIEF_STEP_ORDER } from '~/config/briefFields'
import { createEmptyBriefState } from '~/types/brief'

const props = defineProps<{ clienteId: string }>()
const { t } = useLocale()

const status = ref<'pending' | 'submitted'>('pending')
const answers = reactive<Record<string, string | string[]>>({ ...createEmptyBriefState() })
const saving = ref(false)
const savedMessage = ref('')

async function load() {
  const res = await $fetch<{
    data: { status: 'pending' | 'submitted'; answers: Record<string, unknown> }
  }>(`/api/brief?clienteId=${props.clienteId}`)
  status.value = res.data.status
  Object.assign(answers, createEmptyBriefState(), res.data.answers)
}
await load()

// Crash/restart-safe draft of UNSAVED keystrokes. The server (via "Guardar
// progreso") is the real source of truth; this only bridges the gap between
// edits and the next save. Keyed per client, cleared the moment anything
// reaches the server (save/submit) and on logout (onLogout wipes every
// `orpheus:portal-draft:` key). restore() runs after the server load so a local
// draft only ever layers the latest unsaved edits on top.
const briefDraft = useDraftPersistence<Record<string, string | string[]>>({
  key: `orpheus:portal-draft:brief:${props.clienteId}`,
  get: () => ({ ...answers }),
  set: (v) => Object.assign(answers, v),
  isEmpty: (v) => Object.values(v).every((val) => (Array.isArray(val) ? val.length === 0 : !val)),
})
onMounted(() => briefDraft.restore())

function fieldValueText(id: string) {
  return answers[id] as string
}
function fieldValuePills(id: string) {
  return answers[id] as string | string[]
}
function setField(id: string, value: string | string[]) {
  answers[id] = value
}
function options(key: string) {
  return t(key) as unknown as string[]
}

async function save(submit: boolean) {
  saving.value = true
  savedMessage.value = ''
  try {
    const res = await $fetch<{ data: { status: 'pending' | 'submitted' } }>('/api/brief', {
      method: 'PUT',
      body: { clienteId: props.clienteId, answers, submit },
    })
    status.value = res.data.status
    savedMessage.value = submit ? 'Brief enviado.' : 'Progreso guardado.'
    // Now that these answers are on the server, the local draft is redundant.
    briefDraft.clear()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="client-brief">
    <p class="meta">Estado: {{ status === 'submitted' ? 'enviado' : 'pendiente' }}</p>

    <section
      v-for="stepId in BRIEF_STEP_ORDER"
      :key="stepId"
      class="paso"
    >
      <h3>{{ t(`brief.steps.${stepId}.title`) }}</h3>
      <div class="campos">
        <template
          v-for="field in BRIEF_STEP_FIELDS[stepId]"
          :key="field.id"
        >
          <BaseInput
            v-if="field.type === 'text' || field.type === 'email' || field.type === 'tel'"
            :model-value="fieldValueText(field.id)"
            :type="field.type"
            :label="t(field.labelKey) as string"
            :required="field.required"
            @update:model-value="(v) => setField(field.id, v)"
          />
          <BaseTextarea
            v-else-if="field.type === 'textarea'"
            :model-value="fieldValueText(field.id)"
            :label="t(field.labelKey) as string"
            @update:model-value="(v) => setField(field.id, v)"
          />
          <PillGroup
            v-else
            :model-value="fieldValuePills(field.id)"
            :legend="t(field.labelKey) as string"
            :options="options(field.optionsKey!)"
            :multi="field.type === 'pills-multi'"
            @update:model-value="(v) => setField(field.id, v)"
          />
        </template>
      </div>
    </section>

    <div class="acciones">
      <button
        type="button"
        class="btn-mini"
        :disabled="saving"
        @click="save(false)"
      >
        Guardar progreso
      </button>
      <button
        type="button"
        class="btn-mini btn-mini--prim"
        :disabled="saving"
        @click="save(true)"
      >
        Enviar brief
      </button>
      <span
        v-if="savedMessage"
        class="meta"
        >{{ savedMessage }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.client-brief {
  /* Always rendered inside WorkspaceShell's fixed-light workspace now — uses its
     --ws-* tokens, not --color-brand-* (which flips with the app's dark/light
     toggle and would otherwise pair pale text with this component's own light
     BaseCard background). */
  --brief-fg: var(--ws-ink);
  --brief-bg: var(--ws-paper);
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 560px;
}
.meta {
  font-size: 13px;
  color: var(--ws-gray);
}
.paso h3 {
  margin: 0 0 12px;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ws-gray);
}
.campos {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.acciones {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.btn-mini {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 36px;
  padding: 0 16px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}
.btn-mini--prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.btn-mini:disabled {
  opacity: 0.6;
  cursor: default;
}
</style>
