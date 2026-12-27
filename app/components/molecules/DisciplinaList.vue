<script
  setup
  lang="ts"
>
/**
 * DisciplinaList - the mock's `.disc` numbered list (cat-marketing's 9
 * disciplines). Hover-highlight via CSS only, no JS.
 */
defineProps<{
  items: Array<{ n: string; title: string; pending?: string }>
  accentColor: string
}>()
</script>

<template>
  <ol class="disc">
    <li
      v-for="item in items"
      :key="item.n"
      :style="{ '--cc': accentColor }"
    >
      <span class="disc-n">{{ item.n }}</span>
      <span class="disc-t">{{ item.title }}</span>
      <TbdChip
        v-if="item.pending"
        :label="item.pending"
      />
    </li>
  </ol>
</template>

<style scoped>
.disc {
  list-style: none;
  margin: clamp(28px, 4vw, 52px) 0 clamp(48px, 6vw, 88px);
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid currentColor;
}
.disc li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px 14px;
  align-items: baseline;
  padding: 18px 16px 18px 0;
  border-bottom: 1px solid currentColor;
  transition:
    background 150ms,
    padding 150ms;
}
.disc li:hover {
  background: var(--cc);
  padding-left: 12px;
}
.disc-n {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
}
.disc-t {
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: clamp(17px, 1.5vw, 21px);
  line-height: 1.15;
  letter-spacing: -0.02em;
}
.disc li :deep(.tbd-chip) {
  grid-column: 2;
  justify-self: start;
}
</style>
