<script
  setup
  lang="ts"
>
/** The workspace's `.kpi` stat tile (portal mock). */
withDefaults(
  defineProps<{
    label: string
    value: string | number
    detail?: string
    tone?: 'danger'
  }>(),
  { detail: undefined, tone: undefined }
)
</script>

<template>
  <div class="kpi">
    <span class="label">{{ label }}</span>
    <span
      class="v"
      :style="tone === 'danger' ? { color: 'var(--ws-rojo)' } : undefined"
      >{{ value }}
    </span>
    <span
      v-if="detail"
      class="d"
      >{{ detail }}
    </span>
  </div>
</template>

<style scoped>
.kpi {
  background: var(--ws-paper);
  border: 1px solid var(--ws-hairline);
  border-radius: 12px;
  padding: 16px;
  display: grid;
  gap: 6px;
}
.kpi .label {
  font: 700 11px / 1.3 var(--font-headers);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ws-gray);
}
.kpi .v {
  font: 400 38px / 1 var(--font-logo);
}
.kpi .d {
  font-size: 12.5px;
  color: var(--ws-gray);
}
</style>
