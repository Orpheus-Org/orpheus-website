import type { BriefCita, BriefEvento, BriefState, BriefStepId } from '~/types/brief'
import { createEmptyBriefState } from '~/types/brief'
import {
  linkCalendario,
  submitBrief,
  toSubmissionPayload,
  validarContacto,
} from '~/utils/clientBrief'

const DRAFT_KEY = 'orpheus:brief-draft:v1'

/** Empty when every answer is blank — nothing worth persisting or offering to discard. */
function briefStateIsEmpty(state: BriefState): boolean {
  return Object.values(state).every((v) => (Array.isArray(v) ? v.length === 0 : !String(v).trim()))
}

/**
 * Client Brief wizard state — one store (not local component state) because the
 * data outlives any single `/brief/*` page: the header CTA and ContactoCta both
 * link into the flow, every step reads/writes the same answers, and the draft is
 * persisted to the browser so a crash or restart mid-form doesn't lose it.
 *
 * Navigation itself lives in the routes now (one URL per step) — this store owns
 * the answers, validation and submission, not which screen is showing.
 */
export const useBriefStore = defineStore('brief', () => {
  const config = useRuntimeConfig()
  const { t } = useLocale()

  const respuestas = ref<BriefState>(createEmptyBriefState())
  const cita = ref<BriefCita>({ dia: null, hora: null })
  const error = ref<string | null>(null)

  // Draft persistence: keep what the user typed across reloads/restarts (see
  // useDraftPersistence). Only `respuestas` is persisted — the scheduling day/time
  // (`cita`) is picked in the final seconds before submitting and its valid days
  // roll over daily, so there's nothing useful to restore there.
  const draft = useDraftPersistence<BriefState>({
    key: DRAFT_KEY,
    get: () => respuestas.value,
    set: (value) => {
      respuestas.value = { ...createEmptyBriefState(), ...value }
    },
    isEmpty: briefStateIsEmpty,
  })

  const hydrated = ref(false)
  /**
   * Load any saved draft — once per page load, from the brief shell's `onMounted`.
   * Guarded so navigating between steps (each a fresh shell mount) never re-reads
   * stale storage over newer in-memory edits; a real reload re-inits the store and
   * lets it run again.
   */
  function restoreDraft() {
    if (hydrated.value) return
    hydrated.value = true
    draft.restore()
  }

  const calendarLink = computed(() =>
    linkCalendario(respuestas.value, cita.value, {
      correoOrpheus: config.public.briefCorreoOrpheus,
    })
  )

  /**
   * Validate a step before advancing. Only the contact step has required fields
   * (matching the mock); every other step is free-form and always passes. Sets
   * `error` and returns false when invalid.
   */
  function validateStep(step: BriefStepId): boolean {
    if (step !== 'contact') {
      error.value = null
      return true
    }
    const result = validarContacto(respuestas.value, {
      nombre: t('brief.steps.contact.fields.name') as string,
      empresa: t('brief.steps.contact.fields.company') as string,
      correoOWhatsapp: t('brief.correoOWhatsapp') as string,
    })
    if (result?.kind === 'missing') {
      error.value = t('brief.requiredError', { fields: result.fieldLabels.join(', ') }) as string
      return false
    }
    if (result?.kind === 'email') {
      error.value = t('brief.emailError') as string
      return false
    }
    error.value = null
    return true
  }

  /** Send one event (`brief_enviado` / `cita_agendada`) to the configured Make webhook. */
  function avisar(evento: BriefEvento) {
    const payload = toSubmissionPayload(
      respuestas.value,
      cita.value,
      evento,
      config.public.briefCorreoOrpheus
    )
    void submitBrief(payload, config.public.briefWebhookUrl)
    void registrar(evento)
  }

  /**
   * Put the brief on the sales board as a prospect (and, once a slot is picked,
   * book the diagnosis). Best-effort like the webhook: the visitor's flow never
   * waits on it or fails because of it.
   */
  async function registrar(evento: BriefEvento) {
    const dia = cita.value.dia
    const conCita = evento === 'cita_agendada' && dia && cita.value.hora
    try {
      await $fetch('/api/brief/lead', {
        method: 'POST',
        body: {
          answers: respuestas.value,
          ...(conCita && {
            cita: {
              fecha: `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`,
              hora: cita.value.hora,
            },
          }),
        },
      })
    } catch {
      /* the team still gets the webhook; nothing to tell the visitor */
    }
  }

  /**
   * Fire the brief off to the configured webhook and clear the saved draft — the
   * form has been "sent", so there's no longer a draft to recover. In-memory
   * answers stay put so the scheduling/review screens that follow can still read
   * them (and a user who goes back to review can still edit).
   */
  function submit() {
    avisar('brief_enviado')
    draft.clear()
  }

  function pickDia(dia: Date) {
    cita.value.dia = dia
  }

  function pickHora(hora: string) {
    cita.value.hora = hora
  }

  /** The client opened the Google Calendar event: tell Make the chosen slot so
   * the scenario can put it on Orpheus's calendar. */
  function confirmarCita() {
    avisar('cita_agendada')
  }

  /** Throw away the saved draft and wipe the form — the "Discard draft" control. */
  function discardDraft() {
    draft.clear()
    respuestas.value = createEmptyBriefState()
    cita.value = { dia: null, hora: null }
    error.value = null
  }

  /**
   * Reset in-memory state once the flow is finished (the thanks screen's close), so
   * reopening the brief in the same session starts clean. The persisted draft is
   * already gone — it was cleared on submit.
   */
  function finish() {
    respuestas.value = createEmptyBriefState()
    cita.value = { dia: null, hora: null }
    error.value = null
  }

  return {
    respuestas,
    cita,
    error,
    hasDraft: draft.hasDraft,
    calendarLink,
    agendaUrl: computed(() => config.public.briefAgendaUrl),
    restoreDraft,
    validateStep,
    submit,
    pickDia,
    pickHora,
    confirmarCita,
    discardDraft,
    finish,
  }
})
