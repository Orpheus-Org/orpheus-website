<script setup lang="ts">
import { brandConfig } from '~/config/brand'
import { fmtLargo } from '~/utils/clientBrief'

const { t } = useLocale()
const store = useBriefStore()

const tintaBg = brandConfig.dark.background
const tintaBase = brandConfig.dark.base

const firstName = computed(() => {
  const nombre = store.respuestas.nombre.trim().split(' ')[0]
  return nombre || (t('brief.thanks.defaultName') as string)
})

const dateClause = computed(() => {
  if (!store.cita.dia || !store.cita.hora) return ''
  return t('brief.thanks.dateClause', {
    date: fmtLargo(store.cita.dia),
    time: store.cita.hora,
  }) as string
})

function onClose() {
  store.close()
}
</script>

<template>
  <div>
    <p class="label b-suave">{{ t('brief.thanks.eyebrow') }}</p>
    <h1 class="b-h1 b-h1-sm">
      Gracias,<span class="l2">{{ firstName }}</span>
    </h1>
    <p class="b-intro">{{ t('brief.thanks.body', { dateClause }) }}</p>
    <div class="b-acciones">
      <a
        class="b-btn"
        :href="store.calendarLink || undefined"
        target="_blank"
        rel="noopener"
      >
        {{ t('brief.schedule.gcalCtaAgain') }}
      </a>
      <button
        type="button"
        class="b-btn prim"
        @click="onClose"
      >
        {{ t('brief.thanks.closeCta') }} <span class="b-flecha">→</span>
      </button>
    </div>
    <!-- Fixed brand art direction (manual: always English, verbatim) — brandConfig.tagline[1]. -->
    <p class="b-statement">Build today, to inspire tomorrow.</p>
  </div>
</template>

<style scoped>
.b-suave {
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  margin-top: 36px;
}
.b-h1 {
  font-family: var(--font-logo);
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: -0.01em;
  margin: 0;
}
.b-h1-sm {
  font-size: clamp(64px, 16vw, 112px);
  line-height: 0.9;
}
.b-h1 .l2 {
  display: block;
  padding-left: 0.95em;
}
.b-intro {
  font-size: 18px;
  max-width: 30em;
  margin: 28px 0 0;
}
.b-acciones {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 12px;
  margin-top: 28px;
  flex-wrap: wrap;
}
.b-btn {
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 16px;
  line-height: 1;
  border-radius: 999px;
  height: 48px;
  padding: 0 24px;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  border: 1.5px solid v-bind('tintaBase');
  background: transparent;
  color: v-bind('tintaBase');
  text-decoration: none;
}
.b-btn.prim {
  background: v-bind('tintaBase');
  color: v-bind('tintaBg');
}
.b-flecha {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  font-size: 15px;
  margin-right: -14px;
}
.b-btn.prim .b-flecha {
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
.b-statement {
  font-family: var(--font-primary);
  font-weight: 600;
  font-size: clamp(28px, 6vw, 44px);
  line-height: 1.05;
  letter-spacing: -0.02em;
  margin: 40px 0 0;
}
</style>
