<script
  setup
  lang="ts"
>
/** The workspace's `.cabeza` page header (portal mock). */
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <header class="cabeza">
    <div>
      <h1>{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
    </div>
    <div
      v-if="$slots.actions"
      class="acc"
    >
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.cabeza {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.cabeza h1 {
  font: 700 clamp(26px, 3vw, 36px) / 1.05 var(--font-primary);
  letter-spacing: -0.035em;
  margin: 0;
}
.cabeza p {
  color: var(--ws-gray);
  margin: 6px 0 0;
}
.acc {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
