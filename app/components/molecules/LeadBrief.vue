<script setup lang="ts">
/**
 * A Client Brief's answers, read-only, in the wizard's own steps and labels
 * (portal mock, `briefDetalle`). The same component reads a prospect's brief and
 * a client's: both store the shape of `app/config/briefFields.ts`.
 */
import { BRIEF_STEP_FIELDS, BRIEF_STEP_ORDER } from '~/config/briefFields'

const props = defineProps<{ answers: Record<string, string | string[]> }>()
const { t } = useLocale()

const steps = computed(() =>
  BRIEF_STEP_ORDER.map((id) => ({
    id,
    title: t(`brief.steps.${id}.title`) as string,
    fields: BRIEF_STEP_FIELDS[id].map((field) => {
      const value = props.answers[field.id]
      return {
        id: field.id,
        label: t(field.labelKey) as string,
        value: (Array.isArray(value) ? value.join(', ') : (value ?? '')).trim(),
      }
    }),
  }))
)
</script>

<template>
  <div class="brief">
    <section
      v-for="step in steps"
      :key="step.id"
    >
      <span class="label">{{ step.title }}</span>
      <dl>
        <div
          v-for="field in step.fields"
          :key="field.id"
        >
          <dt>{{ field.label }}</dt>
          <dd>{{ field.value || '—' }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.brief {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: clamp(14px, 2vw, 22px);
}
section {
  border-top: 2px solid var(--ws-ink);
  padding-top: 10px;
  display: grid;
  gap: 8px;
  align-content: start;
}
.label {
  font: 700 11px/1.3 var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
}
dl {
  display: grid;
  gap: 8px;
  margin: 0;
}
dt {
  font-size: 12px;
  color: var(--ws-gray);
}
dd {
  margin: 0;
  font-size: 14px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
