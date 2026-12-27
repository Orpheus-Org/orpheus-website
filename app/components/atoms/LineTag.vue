<script
  setup
  lang="ts"
>
/**
 * LineTag - the mock's `.tag[data-n]` chip: a service-line number badge + label,
 * reused on team member cards and case-study cards alike. Border/text color is
 * `currentColor`, inherited from whatever ink color the section around it sets.
 */
defineProps<{ n: number; label: string; color: string; textColor: string }>()
</script>

<template>
  <li class="tag">
    <span
      class="tag-n"
      :style="{ background: color, color: textColor }"
      >{{
        n
      }}</span
    >
    {{ label }}
  </li>
</template>

<style scoped>
.tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1.5px solid currentColor;
  border-radius: 999px;
  padding: 6px 12px 6px 5px;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 14px;
  line-height: 1;
}
.tag-n {
  width: 20px;
  height: 20px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: 11px;
  line-height: 1;
  flex: none;
}
</style>
