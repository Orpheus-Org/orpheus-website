import { escDesk } from '~/composables/useEscritorio'
import { brandConfig } from '~/config/brand'
import type { Script } from '~/config/production'

export interface ShotListLabels {
  suffix: string
  hook: string
  shot: string
  action: string
  voice: string
  closing: string
  notes: string
}

/**
 * A script as a page to print and take to the set: its scenes as a table with
 * a column to tick each shot off (portal mock, "ver lista de tomas"). A whole
 * HTML document; everything a person typed is escaped.
 */
export function shotListHtml(script: Script, empresa: string, labels: ShotListLabels): string {
  const e = escDesk
  const ink = brandConfig.light.base
  const paper = brandConfig.light.neutral
  const meta = [empresa, script.formato, script.canal, script.duracion].filter(Boolean).join(' · ')
  const rows = script.escenas
    .map(
      (scene, i) =>
        `<tr><td>${i + 1}</td><td>${e(scene.toma)}</td><td>${e(scene.accion)}</td><td>${e(scene.voz)}</td><td></td></tr>`
    )
    .join('')
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${e(script.titulo)} · ${e(labels.suffix)}</title>
<style>body{font:15px/1.45 system-ui,sans-serif;margin:32px;color:${ink};background:${paper}}h1{font-size:26px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid ${ink};padding:8px;text-align:left;vertical-align:top}th{background:${ink};color:${paper};font-size:12px;letter-spacing:.1em;text-transform:uppercase}.m{opacity:.65}</style></head>
<body><h1>${e(script.titulo)}</h1><p class="m">${e(meta)}</p><p><b>${e(labels.hook)}:</b> ${e(script.gancho || '—')}</p>
<table><tr><th>#</th><th>${e(labels.shot)}</th><th>${e(labels.action)}</th><th>${e(labels.voice)}</th><th>✓</th></tr>${rows}</table>
<p><b>${e(labels.closing)}:</b> ${e(script.cta || '—')}</p><p><b>${e(labels.notes)}:</b> ${e(script.notas || '—')}</p></body></html>`
}
