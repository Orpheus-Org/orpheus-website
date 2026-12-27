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
 * The objects drawn in the team's desk scene (laptop, corkboard, shelf...). On arrival they
 * no longer open their windows once the lists have loaded: docs/specs/app-portal.md,
 * observation 2, and the tests in equipo/console.e2e.ts. They work again after the section
 * is left and opened again, which is why "Mi espacio" is audited as it is on arrival and
 * not through its flow (that one goes to another section and back).
 */
const DESK_OBJECTS_DEAD: Rule[] = [
  {
    name: new RegExp(
      `${t('workspace.desk.approach', { nombre: '' })
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`
    ),
    role: 'button',
    reason: 'on arrival, the objects of the team desk go dead once its lists load',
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
      (feature): AuditedScreen =>
        feature.id === 'equipo.espacio'
          ? {
              id: feature.spec,
              enter: (ctx) => enterCheckpoint(ctx, 'equipo'),
              root: 'main.main',
              knownDead: DESK_OBJECTS_DEAD,
            }
          : {
              id: feature.spec,
              enter: (ctx) => reach(ctx, feature),
              root: 'main.main',
              skip: feature.from === 'preview' ? NEEDS_TEXT : [],
            }
    ),
]

defineAuditTests(SCREENS)
