import { CHECKPOINTS, featuresFor } from '../site-map'
import { type AuditedScreen, defineAuditTests, openDeskWindow } from '../support/audit-suite'
import { e2eEnv, STACK_HINT } from '../support/env'
import { enterCheckpoint, type FlowContext, reach } from '../support/flow'
import { t } from '../support/i18n'
import { test } from '../support/test'

/**
 * No dead buttons in the client portal: the sidebar once, then the body of every section
 * the sidebar leads to. Nothing is written while auditing (support/audit.ts answers every
 * non-GET request itself), so "aprobar" and "marcar hecho" are clicked without effect on
 * the data the other tests read.
 */

test.skip(!e2eEnv.hasStack, STACK_HINT)

/** The client desk with the laptop's window open. */
const deskWindow = async (ctx: FlowContext) => {
  await enterCheckpoint(ctx, 'cliente')
  await openDeskWindow(ctx, 'laptop')
}

const SCREENS: AuditedScreen[] = [
  {
    id: `${CHECKPOINTS.cliente.spec} (sidebar)`,
    enter: (ctx) => enterCheckpoint(ctx, 'cliente'),
    root: 'aside.riel',
    skip: [
      {
        name: t('workspace.shell.closeSession'),
        reason: 'ends the session every test of this project shares; see sesion/sign-out.e2e.ts',
      },
    ],
  },
  // The resting desk shows neither of these two: they exist once a window is open.
  { id: 'cliente.inicio (desk window)', enter: deskWindow, root: '.desk-pantalla' },
  {
    id: 'cliente.inicio (desk dock)',
    enter: deskWindow,
    root: '.dk-dock',
    skip: [
      {
        name: t('workspace.client.deskObjects.laptop.nombre'),
        role: 'button',
        reason:
          'the window that is already open: nothing to do. The dock marks it with a class ' +
          'only; with aria-current the audit would see it is the selected one by itself',
      },
    ],
  },
  ...featuresFor('cliente')
    .filter((feature) => feature.navId)
    .map(
      (feature): AuditedScreen => ({
        id: feature.spec,
        enter: (ctx) => reach(ctx, feature),
        root: 'main.main',
        skip: [
          {
            name: t('workspace.client.aprobaciones.requestChanges'),
            role: 'button',
            reason: 'does nothing until a comment is typed; see cliente/portal.e2e.ts',
          },
        ],
      })
    ),
]

defineAuditTests(SCREENS)
