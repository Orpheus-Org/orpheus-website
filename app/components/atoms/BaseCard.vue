<script
  setup
  lang="ts"
>
/**
 * The workspace's `.tarjeta` card primitive (portal mock) — white surface,
 * hairline border, 12px radius. `dark` renders the `.plan`/`.osc` ink-on-ink
 * variant (the billing plan card).
 */
withDefaults(defineProps<{ dark?: boolean }>(), { dark: false })
</script>

<template>
  <section
    class="card"
    :class="{ dark }"
  >
    <slot />
  </section>
</template>

<style scoped>
.card {
  background: var(--ws-paper);
  color: var(--ws-ink);
  border: 1px solid var(--ws-hairline);
  border-radius: 12px;
  padding: clamp(16px, 2vw, 24px);
  display: grid;
  gap: 14px;
  min-width: 0;
  align-content: start;
}
.card.dark {
  background: var(--ws-ink);
  color: var(--ws-paper);
  border: 0;
}
</style>
