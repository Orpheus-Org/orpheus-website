<script setup lang="ts">
/** Which client's work is on screen (portal mock, `.pm-clientes`). */
import type { ProductionClient } from '~/config/production'

defineProps<{ clientes: ProductionClient[]; label: string }>()
const selected = defineModel<string>({ required: true })
</script>

<template>
  <div
    class="clientes"
    role="tablist"
    :aria-label="label"
  >
    <button
      v-for="cliente in clientes"
      :key="cliente.id"
      type="button"
      role="tab"
      class="btn-chico"
      :class="{ 'btn-prim': cliente.id === selected }"
      :aria-selected="cliente.id === selected"
      :data-cliente="cliente.id"
      @click="selected = cliente.id"
    >
      {{ cliente.empresa }}
    </button>
  </div>
</template>

<style scoped>
.clientes {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
