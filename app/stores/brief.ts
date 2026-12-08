import type { BriefCita, BriefEvento, BriefScreen, BriefState, BriefStepId } from '~/types/brief'
import { createEmptyBriefState } from '~/types/brief'
import {
  linkCalendario,
  submitBrief,
  toSubmissionPayload,
  validarContacto,
} from '~/utils/clientBrief'

const STEPS: BriefStepId[] = ['contact', 'business', 'situation', 'needs', 'goals', 'investment']

/**
 * Client Brief wizard state — one store (not local component state) because two
 * unrelated components (AppHeader's CTA, ContactoCta) both need to call `open()`.
 * Mirrors the mock's single IIFE-scoped `respuestas`/`paso`/`cita` state, replacing
 * its render-the-whole-modal-from-a-string approach with ordinary reactivity.
 */
export const useBriefStore = defineStore('brief', () => {
  const config = useRuntimeConfig()
  const { t } = useLocale()

  const isOpen = ref(false)
  const screen = ref<BriefScreen>('intro')
  const respuestas = ref<BriefState>(createEmptyBriefState())
  const cita = ref<BriefCita>({ dia: null, hora: null })
  const error = ref<string | null>(null)

  const stepIndex = computed(() => STEPS.indexOf(screen.value as BriefStepId))
  const isFormStep = computed(() => stepIndex.value !== -1)
  const isLastStep = computed(() => stepIndex.value === STEPS.length - 1)

  const calendarLink = computed(() =>
    linkCalendario(respuestas.value, cita.value, {
      correoOrpheus: config.public.briefCorreoOrpheus,
    })
  )

  function open() {
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  function start() {
    error.value = null
    screen.value = STEPS[0]!
  }

  function back() {
    if (screen.value === 'schedule') {
      // "← revisar brief" jumps straight to the last form step, no re-validation —
      // matches the mock exactly.
      screen.value = STEPS[STEPS.length - 1]!
      return
    }
    if (!isFormStep.value) return
    error.value = null
    screen.value = stepIndex.value === 0 ? 'intro' : STEPS[stepIndex.value - 1]!
  }

  function avisar(evento: BriefEvento) {
    const payload = toSubmissionPayload(
      respuestas.value,
      cita.value,
      evento,
      config.public.briefCorreoOrpheus
    )
    void submitBrief(payload, config.public.briefWebhookUrl)
  }

  function submit() {
    avisar('brief_enviado')
    screen.value = 'schedule'
  }

  function next() {
    if (!isFormStep.value) return
    if (screen.value === 'contact') {
      const result = validarContacto(respuestas.value, {
        nombre: t('brief.steps.contact.fields.name') as string,
        empresa: t('brief.steps.contact.fields.company') as string,
        correoOWhatsapp: t('brief.correoOWhatsapp') as string,
      })
      if (result?.kind === 'missing') {
        error.value = t('brief.requiredError', { fields: result.fieldLabels.join(', ') }) as string
        return
      }
      if (result?.kind === 'email') {
        error.value = t('brief.emailError') as string
        return
      }
    }
    error.value = null
    if (isLastStep.value) {
      submit()
    } else {
      screen.value = STEPS[stepIndex.value + 1]!
    }
  }

  function pickDia(dia: Date) {
    cita.value.dia = dia
  }

  function pickHora(hora: string) {
    cita.value.hora = hora
  }

  /** The client opened the Google Calendar event: tell Make the chosen slot so
   * the scenario can put it on Orpheus's calendar, then show the thanks screen. */
  function confirmarCita() {
    avisar('cita_agendada')
    screen.value = 'thanks'
  }

  /** Full reset — called when the modal closes, so reopening starts clean,
   * matching the mock's lack of any reload-surviving persistence. */
  function resetAll() {
    screen.value = 'intro'
    respuestas.value = createEmptyBriefState()
    cita.value = { dia: null, hora: null }
    error.value = null
  }

  return {
    isOpen,
    screen,
    respuestas,
    cita,
    error,
    stepIndex,
    isFormStep,
    isLastStep,
    calendarLink,
    agendaUrl: computed(() => config.public.briefAgendaUrl),
    open,
    close,
    start,
    back,
    next,
    pickDia,
    pickHora,
    confirmarCita,
    resetAll,
  }
})

export { STEPS as BRIEF_STEPS }
