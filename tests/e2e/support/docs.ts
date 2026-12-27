import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { CHECKPOINTS, FEATURES, ROUTES } from '../site-map'

/**
 * docs/specs/user-flows.md carries an index of every checkpoint, flow and route between
 * two markers. It is generated from the site map, and a contract test fails when the two
 * differ, so the document people read cannot drift from what the suite checks.
 *
 * Regenerate with `E2E_UPDATE_DOCS=1 yarn test:e2e:contract`.
 */
export const FLOWS_DOC = 'docs/specs/user-flows.md'
const START = '<!-- e2e:index:start (generated from tests/e2e/site-map.ts; do not edit by hand) -->'
const END = '<!-- e2e:index:end -->'

export function flowIndex(): string {
  const lines: string[] = ['**Checkpoints**', '']
  for (const c of Object.values(CHECKPOINTS)) {
    const origin = c.from ? `from \`${c.from.checkpoint}\`` : 'entry point'
    lines.push(`- \`${c.id}\` · ${c.role} · \`${c.url}\` · ${origin} · ${c.title} (\`${c.spec}\`)`)
  }
  lines.push('', '**Flows**', '')
  for (const f of FEATURES) {
    const status =
      f.status === 'planned' ? `planned, ${f.plan}` : f.knownGap ? 'live, known gap' : 'live'
    lines.push(`- \`${f.id}\` · ${f.role} · from \`${f.from}\` · ${status} · ${f.title}`)
  }
  lines.push('', '**Routes**', '')
  for (const r of ROUTES) {
    const via = r.via ? ` · via \`${r.via}\`` : ''
    const note = r.note ? ` · ${r.note}` : ''
    lines.push(`- \`${r.route}\` · ${r.reach}${via}${note}`)
  }
  return lines.join('\n')
}

const file = () => path.resolve(process.cwd(), FLOWS_DOC)

/** The generated block as it stands in the document, or `null` when the markers are missing. */
export function readFlowIndex(): string | null {
  const text = readFileSync(file(), 'utf8')
  const start = text.indexOf(START)
  const end = text.indexOf(END)
  if (start === -1 || end === -1 || end < start) return null
  return text.slice(start + START.length, end).trim()
}

export function writeFlowIndex(): void {
  const text = readFileSync(file(), 'utf8')
  const start = text.indexOf(START)
  const end = text.indexOf(END)
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`${FLOWS_DOC} has no "${START}" … "${END}" block to write into`)
  }
  writeFileSync(
    file(),
    `${text.slice(0, start + START.length)}\n\n${flowIndex()}\n\n${text.slice(end)}`
  )
}

/** Formatters re-wrap and re-space Markdown; only the words have to match. */
export const squash = (markdown: string) =>
  markdown
    .replace(/\\([_*#<>[\]])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
