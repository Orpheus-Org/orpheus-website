<script
  setup
  lang="ts"
>
/** The workspace's `.chip` status pill (portal mock, exact variant colors). */
withDefaults(defineProps<{ variant?: 'curso' | 'pend' | 'hecho' | 'prox' | 'rojo' | 'lima' }>(), {
  variant: 'prox',
})
</script>

<template>
  <span
    class="chip"
    :class="variant"
  >
    <slot />
  </span>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  padding: 4px 10px;
  font: 600 12px / 1 var(--font-primary);
  white-space: nowrap;
}
.chip.curso {
  background: #e7f2ec;
  color: var(--ws-esmeralda);
}
.chip.pend {
  background: #fde8dc;
  color: #a8430a;
}
.chip.hecho {
  background: var(--ws-sheet-2);
  color: var(--ws-ink);
}
.chip.prox {
  background: var(--ws-sheet);
  color: var(--ws-gray);
  border: 1px solid var(--ws-hairline);
}
.chip.rojo {
  background: #fbe1de;
  color: #a3200f;
}
.chip.lima {
  background: var(--ws-lima);
  color: var(--ws-ink);
}
</style>
