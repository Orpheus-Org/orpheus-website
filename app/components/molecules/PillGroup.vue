<script setup lang="ts">
/**
 * PillGroup - the Client Brief wizard's toggle-pill fieldset (`.b-grupo`/`.b-pills`/
 * `.b-pill`): single-select (click clears siblings) or multi-select (independent
 * toggle) depending on `multi`, matching the mock's `activarPills()` exactly.
 */
import { brandConfig } from '~/config/brand'

const props = defineProps<{
  modelValue: string | string[]
  options: string[]
  legend: string
  multi?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string | string[]] }>()

const tinta = brandConfig.dark
const tintaBase = tinta.base

function isPressed(option: string) {
  return props.multi ? (props.modelValue as string[]).includes(option) : props.modelValue === option
}

function toggle(option: string) {
  if (props.multi) {
    const current = props.modelValue as string[]
    emit(
      'update:modelValue',
      current.includes(option) ? current.filter((v) => v !== option) : [...current, option]
    )
  } else {
    emit('update:modelValue', option)
  }
}
</script>

<template>
  <fieldset class="b-grupo">
    <legend>{{ legend }}<span v-if="multi"> · puedes elegir varias</span></legend>
    <div class="b-pills">
      <button
        v-for="option in options"
        :key="option"
        type="button"
        class="b-pill"
        :aria-pressed="isPressed(option)"
        @click="toggle(option)"
      >
        <span class="b-cas" />
        {{ option }}
      </button>
    </div>
  </fieldset>
</template>

<style scoped>
.b-grupo {
  border: 0;
  padding: 0;
  margin: 24px 0 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.b-grupo legend {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
}
.b-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.b-pill {
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 15px;
  line-height: 1;
  color: v-bind('tintaBase');
  background: transparent;
  border: 1.5px solid v-bind('tintaBase');
  border-radius: 999px;
  height: 40px;
  padding: 0 18px 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  cursor: pointer;
  transition:
    background 0.15s,
    color 0.15s;
}
.b-pill:hover {
  background: rgba(255, 255, 255, 0.08);
}
.b-cas {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1.5px solid currentColor;
  flex: 0 0 auto;
}
.b-pill[aria-pressed='true'] {
  background: v-bind('tintaBase');
  color: var(--color-brand-background);
}
.b-pill[aria-pressed='true'] .b-cas {
  background: currentColor;
  border-color: currentColor;
}
</style>
