<script setup lang="ts">
import { BRIEF_STEP_ORDER } from '~/config/briefFields'
import { briefStepPath } from '~/utils/briefRoute'
import { BRIEF_HORARIOS, diasHabiles, fmtCorto, fmtLargo } from '~/utils/clientBrief'
import { BRIEF_DURACION_MIN } from '~/utils/clientBrief'

const { t } = useLocale()
const store = useBriefStore()

/** "← revisar brief" jumps back to the last form step, no re-validation. */
function revisar() {
  navigateTo(briefStepPath(BRIEF_STEP_ORDER[BRIEF_STEP_ORDER.length - 1]!))
}

const dias = diasHabiles()
const diaLabels = dias.map((d) => fmtCorto(d))

const selectedDiaLabel = computed({
  get: () => (store.cita.dia ? fmtCorto(store.cita.dia) : ''),
  set: (label: string) => {
    const idx = diaLabels.indexOf(label)
    if (idx !== -1) store.pickDia(dias[idx]!)
  },
})

const selectedHora = computed({
  get: () => store.cita.hora ?? '',
  set: (hora: string) => store.pickHora(hora),
})

const citaResumen = computed(() => {
  if (!store.cita.dia || !store.cita.hora) return ''
  return `${fmtLargo(store.cita.dia)} · ${store.cita.hora}`
})

function onGcalClick(e: MouseEvent) {
  if (!store.cita.dia || !store.cita.hora) {
    e.preventDefault()
    return
  }
  // Tell Make the chosen slot so it lands on Orpheus's calendar too.
  store.confirmarCita()
  // Let the external tab open, then advance — matches the mock's 300ms delay.
  setTimeout(() => navigateTo('/brief/gracias'), 300)
}
</script>

<template>
  <div>
    <div class="b-sec-head">
      <h2>
        <span class="b-num">07</span>
        {{ t('brief.schedule.title') }}
      </h2>
    </div>
    <p class="b-ayuda">{{ t('brief.schedule.help', { duration: BRIEF_DURACION_MIN }) }}</p>

    <PillGroup
      :model-value="selectedDiaLabel"
      :legend="t('brief.schedule.diaLabel') as string"
      :options="diaLabels"
      @update:model-value="(v) => (selectedDiaLabel = v as string)"
    />
    <PillGroup
      :model-value="selectedHora"
      :legend="t('brief.schedule.horaLabel') as string"
      :options="BRIEF_HORARIOS"
      @update:model-value="(v) => (selectedHora = v as string)"
    />

    <div
      v-if="citaResumen"
      class="b-cita"
      aria-live="polite"
    >
      <p>{{ citaResumen }}</p>
    </div>

    <div class="b-acciones">
      <button
        type="button"
        class="b-btn link"
        @click="revisar"
      >
        {{ t('brief.schedule.backToReview') }}
      </button>
      <a
        class="b-btn prim"
        :href="store.calendarLink || undefined"
        target="_blank"
        rel="noopener"
        :aria-disabled="!store.cita.dia || !store.cita.hora"
        @click="onGcalClick"
      >
        {{ t('brief.schedule.gcalCta') }} <span class="b-flecha">→</span>
      </a>
    </div>
    <p
      v-if="store.agendaUrl"
      class="b-ayuda b-agenda-link"
    >
      {{ t('brief.schedule.agendaPrompt') }}
      <a
        class="b-link"
        :href="store.agendaUrl"
        target="_blank"
        rel="noopener"
        >{{ t('brief.schedule.agendaLinkText') }}</a
      >
    </p>
  </div>
</template>

<style scoped>
.b-sec-head {
  padding-bottom: 12px;
  border-bottom: 1px solid var(--brief-fg);
  margin-top: 36px;
}
.b-sec-head h2 {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 22px;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  display: flex;
  gap: 14px;
  align-items: baseline;
}
.b-num {
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 13px;
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font-variant-numeric: tabular-nums;
}
.b-ayuda {
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font-size: 14px;
  margin: 10px 0 0;
}
.b-cita {
  margin-top: 28px;
  padding: 18px 20px;
  border: 1px solid color-mix(in srgb, var(--brief-fg) 24%, transparent);
  border-top: 10px solid var(--brief-bg);
  border-radius: 10px;
  display: grid;
  gap: 6px;
}
.b-cita p {
  font-family: var(--font-primary);
  font-weight: 600;
  font-size: clamp(20px, 3vw, 28px);
  line-height: 1.15;
  letter-spacing: -0.02em;
  margin: 0;
  text-transform: capitalize;
}
.b-acciones {
  display: flex;
  justify-content: space-between;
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
  border: 1.5px solid var(--brief-fg);
  background: transparent;
  color: var(--brief-fg);
  text-decoration: none;
}
.b-btn.prim {
  background: var(--brief-fg);
  color: var(--brief-bg);
}
.b-btn.link {
  border-color: transparent;
  padding: 0 4px;
}
.b-btn[aria-disabled='true'] {
  opacity: 0.45;
  cursor: not-allowed;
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
  background: var(--brief-bg);
  color: var(--brief-fg);
}
.b-link {
  color: var(--brief-ia);
}
.b-agenda-link {
  margin-top: 16px;
}
</style>
