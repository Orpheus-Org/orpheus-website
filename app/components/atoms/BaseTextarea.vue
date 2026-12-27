<script
  setup
  lang="ts"
>
/**
 * BaseTextarea - the Client Brief wizard's multi-line field (`.b-campo` + the mock's
 * `.brief textarea` override: boxed border instead of the input's underline). See
 * BaseInput for the sibling single-line field and the shared dark-surface rationale.
 */
defineProps<{ modelValue: string; label: string; required?: boolean }>()
defineEmits<{ 'update:modelValue': [value: string] }>()

const id = useId()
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
    <textarea
      :id="id"
      :value="modelValue"
      @input="$emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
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
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
}
.b-req {
  color: var(--brief-fg);
}
textarea {
  font: inherit;
  font-size: 16px;
  color: var(--brief-fg);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid color-mix(in srgb, var(--brief-fg) 24%, transparent);
  padding: 12px 14px;
  min-height: 112px;
  resize: vertical;
  width: 100%;
  border-radius: 0;
}
textarea:focus {
  outline: none;
  border-color: var(--brief-fg);
}
</style>
