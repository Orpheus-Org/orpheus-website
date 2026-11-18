<script setup lang="ts">
/**
 * BaseInput - the Client Brief wizard's text-field style (`.b-campo` + `.brief input`):
 * uppercase label, underline-only border, papel text on the brief's dark/tinta modal.
 * No plain-text-field atom existed yet (only BaseButton/BaseMarkdown) — scoped-CSS +
 * `v-bind()` like the organisms, since this is a fixed dark-modal look, not a
 * Tailwind-brand-class atom like BaseButton.
 */
import { brandConfig } from '~/config/brand'

withDefaults(
  defineProps<{
    modelValue: string
    label: string
    type?: string
    required?: boolean
    placeholder?: string
    autocomplete?: string
  }>(),
  { type: 'text', required: false, placeholder: undefined, autocomplete: undefined }
)

defineEmits<{ 'update:modelValue': [value: string] }>()

const id = useId()
const tinta = brandConfig.dark
const tintaBase = tinta.base
</script>

<template>
  <div class="b-campo">
    <label :for="id">
      {{ label
      }}<span
        v-if="required"
        class="b-req"
      >
        *</span
      >
    </label>
    <input
      :id="id"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
  </div>
</template>

<style scoped>
.b-campo {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.b-campo label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
}
.b-req {
  color: v-bind('tintaBase');
}
input {
  font: inherit;
  font-size: 16px;
  color: v-bind('tintaBase');
  background: transparent;
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, v-bind('tintaBase') 24%, transparent);
  padding: 8px 0;
  border-radius: 0;
  width: 100%;
}
input:focus {
  outline: none;
  border-bottom-color: v-bind('tintaBase');
}
</style>
