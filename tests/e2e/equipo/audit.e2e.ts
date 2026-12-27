import { CHECKPOINTS, featuresFor } from '../site-map'
import type { Rule } from '../support/audit'
import { type AuditedScreen, defineAuditTests } from '../support/audit-suite'
import { e2eEnv, STACK_HINT } from '../support/env'
import { enterCheckpoint, reach } from '../support/flow'
import { t } from '../support/i18n'
import { test } from '../support/test'

/**
 * No dead buttons in the team console or in a client's preview. As in the client audit,
 * no write reaches the server: "invitar cliente" is clicked, nobody is invited.
 */

test.skip(!e2eEnv.hasStack, STACK_HINT)

/**
 * The one-line forms inside a preview ignore a click while their text box is empty. They
 * are exercised with text in equipo/console.e2e.ts and cliente/portal.e2e.ts.
 */
const NEEDS_TEXT: Rule[] = [
  t('workspace.client.tareas.addTask'),
  t('workspace.client.documentos.requestButton'),
  t('workspace.client.aprobaciones.addButton'),
  t('workspace.client.aprobaciones.requestChanges'),
].map((name) => ({ name, role: 'button', reason: 'does nothing until its text box is filled' }))

const SCREENS: AuditedScreen[] = [
  {
    id: `${CHECKPOINTS.equipo.spec} (sidebar)`,
    enter: (ctx) => enterCheckpoint(ctx, 'equipo'),
    root: 'aside.riel',
    skip: [
      {
        name: t('workspace.shell.closeSession'),
        reason: 'ends the session every test of this project shares; see sesion/sign-out.e2e.ts',
      },
    ],
  },
  ...featuresFor('equipo')
    .filter((feature) => feature.navId || feature.from === 'preview')
    .filter((feature) => feature.id !== 'preview.volver')
    .map(
      (feature): AuditedScreen => ({
        id: feature.spec,
        enter: (ctx) => reach(ctx, feature),
        root: 'main.main',
        skip: feature.from === 'preview' ? NEEDS_TEXT : [],
      })
    ),
]

defineAuditTests(SCREENS)
