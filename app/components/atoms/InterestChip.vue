<script setup lang="ts">
/** How warm a prospect is (portal mock, `chipInteres`). The word carries the
 * meaning; the color only repeats it. */
import type { LeadInterest } from '~/config/sales'

defineProps<{ interes: LeadInterest }>()
const { t } = useLocale()
</script>

<template>
  <span
    class="chip"
    :class="interes"
    >{{ t(`workspace.ventas.interest.${interes}`) }}</span
  >
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 4px 10px;
  font: 600 12px/1 var(--font-primary);
  white-space: nowrap;
  color: var(--ws-ink);
}
.caliente {
  background: var(--ws-rojo);
  color: var(--ws-paper);
}
.tibio {
  background: var(--ws-naranja);
}
.frio {
  background: var(--ws-aqua);
}
</style>
