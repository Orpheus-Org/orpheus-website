<script setup lang="ts">
/**
 * BriefProgress - the Client Brief wizard's dot/segment stepper (`ruta()` in the
 * mock). `position` 0..titles.length-1 is a form step, `titles.length` is the
 * schedule step.
 */
import { brandConfig, serviceLines } from '~/config/brand'

defineProps<{ position: number; titles: string[] }>()

// The brief modal is always the tinta (dark) composition regardless of the app's
// light/dark toggle — same rationale as AppHeader/HeroPortada's flat consts.
const tinta = brandConfig.dark
const tintaBg = tinta.background
const tintaBase = tinta.base
const accent = tinta.accent
const lineIa = serviceLines.ia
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
  background: v-bind('tintaBg');
}
.b-est.hecha {
  background: v-bind('tintaBase');
  border-color: v-bind('tintaBase');
}
.b-est.actual {
  background: v-bind('lineIa');
  border-color: v-bind('lineIa');
}
.b-est--cita {
  width: 18px;
  height: 18px;
  border-color: v-bind('accent');
}
.b-est--cita.actual {
  background: v-bind('accent');
  border-color: v-bind('accent');
}
.b-tramo {
  flex: 1 1 auto;
  height: 4px;
  background: rgba(255, 255, 255, 0.24);
}
.b-tramo.hecho {
  background: v-bind('tintaBase');
}
.b-ruta-txt {
  display: flex;
  justify-content: space-between;
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
</style>
