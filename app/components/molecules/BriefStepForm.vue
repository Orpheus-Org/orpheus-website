<script
  setup
  lang="ts"
>
import { BRIEF_STEP_FIELDS, BRIEF_STEP_ORDER } from '~/config/briefFields'
import type { BriefStepId } from '~/types/brief'
import { briefNextPath, briefPrevPath } from '~/utils/briefRoute'

const props = defineProps<{ step: BriefStepId }>()
const { t } = useLocale()
const store = useBriefStore()

const stepIndex = computed(() => BRIEF_STEP_ORDER.indexOf(props.step))
const isLast = computed(() => stepIndex.value === BRIEF_STEP_ORDER.length - 1)
const fields = computed(() => BRIEF_STEP_FIELDS[props.step])
const stepTitles = computed(() =>
  BRIEF_STEP_ORDER.map((id) => t(`brief.steps.${id}.title`) as string)
)

async function onSubmit() {
  if (!store.validateStep(props.step)) return
  // On the last step, fire the brief off (and clear the draft) before advancing to
  // the scheduling screen; briefNextPath maps the last step -> /brief/agenda.
  if (isLast.value) store.submit()
  await navigateTo(briefNextPath(props.step))
}

function goBack() {
  store.error = null
  navigateTo(briefPrevPath(props.step))
}
const stepMeta = computed(
  () => t(`brief.steps.${props.step}`) as unknown as { title: string; help: string }
)

function fieldValueText(id: string) {
  return (store.respuestas as unknown as Record<string, string>)[id]!
}
function fieldValuePills(id: string) {
  return (store.respuestas as unknown as Record<string, string | string[]>)[id]!
}
function setField(id: string, value: string | string[]) {
  ;(store.respuestas as unknown as Record<string, string | string[]>)[id] = value
}
function options(key: string) {
  return t(key) as unknown as string[]
}
</script>

<template>
  <div>
    <BriefProgress
      :position="stepIndex"
      :titles="stepTitles"
    />
    <div class="b-sec-head">
      <h2>
        <span class="b-num">0{{ stepIndex + 1 }}</span>
        {{ stepMeta.title }}
      </h2>
    </div>
    <p class="b-ayuda">{{ stepMeta.help }}</p>
    <form
      class="b-form"
      novalidate
      @submit.prevent="onSubmit"
    >
      <div class="b-fila">
        <template
          v-for="field in fields"
          :key="field.id"
        >
          <div
            v-if="field.type === 'text' || field.type === 'email' || field.type === 'tel'"
            :class="field.half ? '' : 'b-full'"
          >
            <BaseInput
              :model-value="fieldValueText(field.id)"
              :type="field.type"
              :label="t(field.labelKey) as string"
              :required="field.required"
              :placeholder="field.placeholderKey ? (t(field.placeholderKey) as string) : undefined"
              :autocomplete="
                field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : undefined
              "
              @update:model-value="(v) => setField(field.id, v)"
            />
          </div>
          <div
            v-else-if="field.type === 'textarea'"
            class="b-full"
          >
            <BaseTextarea
              :model-value="fieldValueText(field.id)"
              :label="t(field.labelKey) as string"
              @update:model-value="(v) => setField(field.id, v)"
            />
          </div>
          <div
            v-else
            class="b-full"
          >
            <PillGroup
              :model-value="fieldValuePills(field.id)"
              :legend="t(field.labelKey) as string"
              :options="options(field.optionsKey!)"
              :multi="field.type === 'pills-multi'"
              @update:model-value="(v) => setField(field.id, v)"
            />
          </div>
        </template>
      </div>
      <p
        class="b-error"
        role="alert"
      >
        {{ store.error }}
      </p>
      <div class="b-acciones">
        <button
          type="button"
          class="b-btn link"
          @click="goBack"
        >
          {{ stepIndex === 0 ? t('brief.back') : t('brief.previous') }}
        </button>
        <button
          type="submit"
          class="b-btn prim"
        >
          {{ isLast ? t('brief.submit') : t('brief.next') }}
          <span class="b-flecha">→</span>
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.b-sec-head {
  padding-bottom: 12px;
  border-bottom: 1px solid var(--brief-fg);
  margin-top: 36px;
}
.b-sec-head h2 {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 22px;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  display: flex;
  gap: 14px;
  align-items: baseline;
}
.b-num {
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 13px;
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font-variant-numeric: tabular-nums;
}
.b-ayuda {
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font-size: 14px;
  margin: 10px 0 0;
}
.b-fila {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 26px 32px;
  margin-top: 24px;
}
.b-full {
  grid-column: 1 / -1;
}
@media (max-width: 560px) {
  .b-fila {
    grid-template-columns: 1fr;
  }
}
.b-error {
  color: var(--brief-accent);
  font-size: 14px;
  min-height: 1.2em;
  margin: 12px 0 0;
}
.b-acciones {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  flex-wrap: wrap;
}
.b-btn {
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 16px;
  line-height: 1;
  border-radius: 999px;
  height: 48px;
  padding: 0 24px;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  border: 1.5px solid var(--brief-fg);
  background: transparent;
  color: var(--brief-fg);
  text-decoration: none;
}
.b-btn.prim {
  background: var(--brief-fg);
  color: var(--brief-bg);
}
.b-btn.link {
  border-color: transparent;
  padding: 0 4px;
}
.b-flecha {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  font-size: 15px;
  margin-right: -14px;
}
.b-btn.prim .b-flecha {
  background: var(--brief-bg);
  color: var(--brief-fg);
}
</style>
