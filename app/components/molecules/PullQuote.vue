<script
  setup
  lang="ts"
>
/**
 * Quote - the mock's `.cita` pull-quote: large italic serif, closing clause in the
 * IA line color. Only ever used on a dark/tinta section so far (Enfoque) — colors
 * are fixed to that composition, not theme-prop-driven (revisit if a light-section
 * use ever appears).
 *
 * @example <Quote lead="Con raíces," accent="sin miedo al cambio." />
 */
import { brandConfig, serviceLines } from '~/config/brand'

defineProps<{ lead: string; accent: string }>()

const tintaBase = brandConfig.dark.base
const lineIa = serviceLines.ia
</script>

<template>
  <p class="cita">
    {{ lead }} <span>{{ accent }}</span>
  </p>
</template>

<style scoped>
.cita {
  margin-top: clamp(64px, 9vw, 120px);
  font-family: var(--font-quote);
  font-style: italic;
  font-weight: 400;
  font-size: clamp(30px, 4vw, 56px);
  line-height: 1.1;
  max-width: 24ch;
  color: v-bind('tintaBase');
}
.cita span {
  color: v-bind('lineIa');
}
</style>
