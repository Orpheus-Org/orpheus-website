import { CHECKPOINTS, featuresFor } from '../site-map'
import type { Rule } from '../support/audit'
import { type AuditedScreen, defineAuditTests, openDeskWindow } from '../support/audit-suite'
import { e2eEnv, STACK_HINT } from '../support/env'
import { enterCheckpoint, type FlowContext, reach } from '../support/flow'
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

/** The team desk with the laptop's window open. */
const deskWindow = async (ctx: FlowContext) => {
  await enterCheckpoint(ctx, 'equipo')
  await openDeskWindow(ctx, 'laptop')
}

/**
 * The objects drawn in the team's desk scene (laptop, corkboard, shelf...). Once the lists
 * have loaded they no longer open their windows: docs/specs/app-portal.md, observation 2,
 * and the pair of tests in equipo/console.e2e.ts. The audit clicks them on the loaded
 * screen, so it must find them dead.
 */
const DESK_OBJECTS_DEAD: Rule[] = [
  {
    name: new RegExp(
      `${t('workspace.desk.approach', { nombre: '' })
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`
    ),
    role: 'button',
    reason: 'the objects of the team desk stop opening their windows once its lists load',
  },
]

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
  // The resting desk shows neither of these two: they exist once a window is open.
  { id: 'equipo.espacio (desk window)', enter: deskWindow, root: '.desk-pantalla' },
  {
    id: 'equipo.espacio (desk dock)',
    enter: deskWindow,
    root: '.dk-dock',
    skip: [
      {
        name: t('workspace.admin.deskObjects.laptop.nombre'),
        role: 'button',
        reason:
          'the window that is already open: nothing to do. The dock marks it with a class ' +
          'only; with aria-current the audit would see it is the selected one by itself',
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
        knownDead: feature.id === 'equipo.espacio' ? DESK_OBJECTS_DEAD : [],
      })
    ),
]

defineAuditTests(SCREENS)
