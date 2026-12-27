<script
  setup
  lang="ts"
>
/** The workspace's `.barra` generic progress bar (portal mock). */
withDefaults(defineProps<{ percent: number; color?: string }>(), {
  color: 'var(--ws-ink)',
})
</script>

<template>
  <div class="barra">
    <i :style="{ width: `${Math.max(0, Math.min(100, percent))}%`, background: color }" />
  </div>
</template>

<style scoped>
.barra {
  height: 8px;
  border-radius: 999px;
  background: var(--ws-sheet-2);
  overflow: hidden;
}
.barra i {
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
