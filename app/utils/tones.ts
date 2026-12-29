import type { Tone } from '~/config/production'

/** A tone as the workspace shell's colors (`--ws-*`, set from the brand config). */
export const TONE_STYLE: Record<Tone, { background: string; color: string }> = {
  gris: { background: 'var(--ws-sheet-2)', color: 'var(--ws-ink)' },
  rosa: { background: 'var(--ws-rosa)', color: 'var(--ws-ink)' },
  aqua: { background: 'var(--ws-aqua)', color: 'var(--ws-ink)' },
  naranja: { background: 'var(--ws-naranja)', color: 'var(--ws-ink)' },
  lima: { background: 'var(--ws-lima)', color: 'var(--ws-ink)' },
  esmeralda: { background: 'var(--ws-esmeralda)', color: 'var(--ws-paper)' },
}
