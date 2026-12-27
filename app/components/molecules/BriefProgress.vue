<script
  setup
  lang="ts"
>
/**
 * BriefProgress - the Client Brief wizard's dot/segment stepper (`ruta()` in the
 * mock). `position` 0..titles.length-1 is a form step, `titles.length` is the
 * schedule step.
 */
defineProps<{ position: number; titles: string[] }>()
</script>

<template>
  <div>
    <div
      class="b-ruta"
      aria-hidden="true"
    >
      <template
        v-for="(_title, i) in titles"
        :key="i"
      >
        <span
          v-if="i > 0"
          class="b-tramo"
          :class="i <= position ? 'hecho' : ''"
        />
        <span
          class="b-est"
          :class="i < position ? 'hecha' : i === position ? 'actual' : ''"
        />
      </template>
      <span
        class="b-tramo"
        :class="position >= titles.length ? 'hecho' : ''"
      />
      <span
        class="b-est b-est--cita"
        :class="position === titles.length ? 'actual' : ''"
      />
    </div>
    <div class="b-ruta-txt">
      <span>{{
        position < titles.length ? `Paso ${position + 1} de ${titles.length}` : 'Último paso'
      }}</span>
      <span>{{ position < titles.length ? titles[position] : 'Agenda' }}</span>
    </div>
  </div>
</template>

<style scoped>
.b-ruta {
  display: flex;
  align-items: center;
  margin-block: 28px 8px;
}
.b-est {
  flex: 0 0 auto;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.24);
  background: var(--brief-bg);
}
.b-est.hecha {
  background: var(--brief-fg);
  border-color: var(--brief-fg);
}
.b-est.actual {
  background: var(--brief-ia);
  border-color: var(--brief-ia);
}
.b-est--cita {
  width: 18px;
  height: 18px;
  border-color: var(--brief-accent);
}
.b-est--cita.actual {
  background: var(--brief-accent);
  border-color: var(--brief-accent);
}
.b-tramo {
  flex: 1 1 auto;
  height: 4px;
  background: rgba(255, 255, 255, 0.24);
}
.b-tramo.hecho {
  background: var(--brief-fg);
}
.b-ruta-txt {
  display: flex;
  justify-content: space-between;
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
</style>
