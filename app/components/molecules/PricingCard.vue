<script setup lang="ts">
/**
 * PricingCard - the mock's `.forma` engagement-model card (`#servicios` `.formas`):
 * either the highlighted "Membresía mensual" or the plain "Proyecto puntual".
 */
import { brandConfig } from '~/config/brand'

defineProps<{
  eyebrow: string
  eyebrowColor: string
  title: string
  items: string[]
  pricingLabel: string
  pricingPending: string
  principal?: boolean
}>()

const tinta = brandConfig.dark
const tintaBase = tinta.base
const papel = brandConfig.light
const papelBg = papel.background
</script>

<template>
  <div
    class="forma"
    :class="{ 'forma--principal': principal }"
  >
    <span
      class="label"
      :style="{ color: eyebrowColor }"
      >{{ eyebrow }}</span
    >
    <h3>{{ title }}</h3>
    <ul>
      <li
        v-for="item in items"
        :key="item"
      >
        {{ item }}
      </li>
    </ul>
    <div class="precio">
      <span class="label precio-label">{{ pricingLabel }}</span>
      <TbdChip :label="pricingPending" />
    </div>
  </div>
</template>

<style scoped>
.forma {
  border: 1.5px solid color-mix(in srgb, v-bind('tintaBase') 24%, transparent);
  padding: clamp(22px, 2.6vw, 36px);
  display: grid;
  gap: 16px;
  align-content: start;
}
.forma--principal {
  border-color: v-bind('papelBg');
}
.label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.precio-label {
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
}
h3 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(34px, 3.6vw, 52px);
  line-height: 0.95;
  text-transform: uppercase;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 8px;
}
li {
  display: flex;
  gap: 12px;
  font-size: 17px;
  color: color-mix(in srgb, v-bind('tintaBase') 84%, transparent);
}
li::before {
  content: '';
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: 9px;
  border-radius: 50%;
  background: var(--color-line-ia);
}
.precio {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  border-top: 1px solid color-mix(in srgb, v-bind('tintaBase') 24%, transparent);
  padding-top: 16px;
}
</style>
