import { BRIEF_STEP_ORDER } from '~/config/briefFields'
import type { BriefStepId } from '~/types/brief'

/**
 * URL mapping for the routed Client Brief flow (`/brief/*`). Each wizard step gets
 * a Spanish slug so the URL reads naturally and is linkable/refreshable; the two
 * tail screens have their own static routes (`/brief/agenda`, `/brief/gracias`).
 */
export const BRIEF_STEP_SLUGS: Record<BriefStepId, string> = {
  contact: 'contacto',
  business: 'negocio',
  situation: 'situacion',
  needs: 'necesidades',
  goals: 'objetivos',
  investment: 'inversion',
}

export const BRIEF_SLUG_TO_STEP: Record<string, BriefStepId> = Object.fromEntries(
  Object.entries(BRIEF_STEP_SLUGS).map(([step, slug]) => [slug, step as BriefStepId])
) as Record<string, BriefStepId>

export const BRIEF_SCHEDULE_SLUG = 'agenda'
export const BRIEF_THANKS_SLUG = 'gracias'

/** `/brief/<slug>` for a given step. */
export function briefStepPath(step: BriefStepId): string {
  return `/brief/${BRIEF_STEP_SLUGS[step]}`
}

/** The step before `step` — the intro (`/brief`) when it's the first step. */
export function briefPrevPath(step: BriefStepId): string {
  const i = BRIEF_STEP_ORDER.indexOf(step)
  return i <= 0 ? '/brief' : briefStepPath(BRIEF_STEP_ORDER[i - 1]!)
}

/** The step after `step` — the scheduling screen when it's the last step. */
export function briefNextPath(step: BriefStepId): string {
  const i = BRIEF_STEP_ORDER.indexOf(step)
  return i === BRIEF_STEP_ORDER.length - 1
    ? `/brief/${BRIEF_SCHEDULE_SLUG}`
    : briefStepPath(BRIEF_STEP_ORDER[i + 1]!)
}
