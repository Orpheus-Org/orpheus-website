import { FEATURES, PLANS } from '../site-map'
import { type AuditedScreen, defineAuditTests } from '../support/audit-suite'
import { enterCheckpoint, type FlowContext, reach } from '../support/flow'
import { t } from '../support/i18n'
import { expect } from '../support/test'

/**
 * No dead buttons and no links to nowhere on the public site. Each screen below is put
 * on screen, then every control on it is clicked (see support/audit.ts for what counts
 * as "did something").
 *
 * When a control fails here, the options are, in order of preference: fix the control;
 * if it legitimately needs input first, add it to `skip` and cover it in a flow test;
 * if it is a known defect that will not be fixed now, add it to `knownDead` with the
 * reason, so it is on record and the test goes red again the day it starts working.
 */

const feature = (id: string) => {
  const found = FEATURES.find((f) => f.id === id)
  if (!found) throw new Error(`no feature "${id}" in the site map`)
  return found
}

const firstPlan = PLANS[0]!

/** Fills step 1 of the checkout so the dialog shows step 2, the payment window. */
async function openPaymentStep(ctx: FlowContext): Promise<void> {
  await reach(ctx, feature(`planes.contratar.${firstPlan.cod}`))
  const dialog = ctx.page.getByRole('dialog')
  await dialog.getByLabel(t('planes.checkout.empresa')).fill('E2E Panadería Aurora')
  await dialog.getByLabel(t('planes.checkout.contacto')).fill('Ana Prueba')
  await dialog.getByLabel(t('planes.checkout.correo'), { exact: true }).fill('ana@example.com')
  await dialog.getByRole('checkbox', { name: t('planes.checkout.leiAlcance') }).check()
  await dialog.getByRole('button', { name: t('planes.checkout.continuar') }).click()
  await expect(
    dialog.getByRole('heading', { name: t('planes.checkout.paso2'), exact: true })
  ).toBeVisible()
}

const SCREENS: AuditedScreen[] = [
  { id: 'public.home', enter: (ctx) => enterCheckpoint(ctx, 'home') },
  { id: 'planes.catalogo', enter: (ctx) => enterCheckpoint(ctx, 'planes') },
  {
    id: 'planes.checkout.datos',
    enter: (ctx) => reach(ctx, feature(`planes.contratar.${firstPlan.cod}`)),
    root: 'dialog.pl-dlg',
  },
  { id: 'planes.checkout.cobro', enter: openPaymentStep, root: 'dialog.pl-dlg' },
  { id: 'brief.intro', enter: (ctx) => enterCheckpoint(ctx, 'brief') },
  { id: 'brief.step.contacto', enter: (ctx) => reach(ctx, feature('brief.empezar')) },
  // The tail of the wizard has no guard, so it can be opened cold. That is how a visitor
  // who reloads the page sees it, and how these two screens are audited.
  { id: 'brief.agenda', enter: (ctx) => ctx.goto('/brief/agenda') },
  {
    id: 'brief.gracias',
    enter: (ctx) => ctx.goto('/brief/gracias'),
    knownDead: [
      {
        name: t('brief.schedule.gcalCtaAgain'),
        reason:
          'After a reload there is no slot in memory, so this link has no href and does ' +
          'nothing (docs/specs/app-public-site.md, observation 7).',
      },
    ],
  },
  { id: 'acceso.login', enter: (ctx) => enterCheckpoint(ctx, 'login') },
  { id: 'acceso.activar', enter: (ctx) => reach(ctx, feature('acceso.activar')) },
  {
    id: 'public.about',
    enter: (ctx) => ctx.goto('/about'),
    knownBroken: [
      {
        match: new RegExp(`${t('footer.volverArriba')}.*#portada`),
        reason:
          'The footer\'s "volver arriba" points at #portada, which /about does not have ' +
          '(docs/specs/app-public-site.md, observation 1). The page itself is an orphan.',
      },
    ],
  },
]

defineAuditTests(SCREENS)
