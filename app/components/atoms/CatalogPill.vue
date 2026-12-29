<script setup lang="ts">
/** A catalog code (`SRV-07`, `MEM-02`) with its service line's color dot (portal
 * mock, `.v-item`). The name is on hover and for screen readers. */
import { serviceLines } from '~/config/brand'
import { catalogItem } from '~/config/sales'

const props = defineProps<{ code: string }>()
const item = computed(() => catalogItem(props.code))
</script>

<template>
  <span
    class="pill"
    :title="item?.nombre"
    :style="{ '--c': serviceLines[item?.linea ?? 'estrategia'] }"
    >{{ code
    }}<span
      v-if="item"
      class="sr"
    >
      {{ item.nombre }}</span
    ></span
  >
</template>

<style scoped>
.pill {
  /* Holds the hidden name: without it the name is placed against the page and
     widens it when the pill sits in a scrolling row. */
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  padding: 2px 8px 2px 5px;
  font: 600 11px/1.3 var(--font-secondary);
  white-space: nowrap;
}
.pill::before {
  content: '';
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--c);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
