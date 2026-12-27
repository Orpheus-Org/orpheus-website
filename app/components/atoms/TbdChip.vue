<script
  setup
  lang="ts"
>
/**
 * TbdChip - the mock's `.pd` "POR DEFINIR: …" placeholder chip, centralized.
 *
 * Fixed look regardless of section theme (matches the mock: always lima bg / tinta
 * text+border) — the chip's own colors never changed between light/dark sections in
 * the source mock, so unlike section-level components this needs no `theme` prop.
 *
 * @example <TbdChip :label="`${t('footer.placeholder')}: foto`" />
 */
import { brandConfig, serviceLines } from '~/config/brand'

defineProps<{ label: string }>()

const chipBg = serviceLines.ia
const chipFg = brandConfig.dark.background
</script>

<template>
  <span class="tbd-chip">{{ label }}</span>
</template>

<style scoped>
.tbd-chip {
  display: inline-block;
  background: v-bind('chipBg');
  color: v-bind('chipFg');
  border: 1px dashed v-bind('chipFg');
  font-family: var(--font-secondary);
  font-size: 12px;
  line-height: 1.3;
  padding: 3px 8px;
}
</style>
