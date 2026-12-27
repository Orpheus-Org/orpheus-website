import { CHECKPOINTS, featuresFor } from '../site-map'
import { e2eEnv, STACK_HINT } from '../support/env'
import { E2E_CLIENTE } from '../support/fixtures'
import {
  defineCheckpointTests,
  defineFeatureTests,
  expectArrival,
  relativeUrl,
} from '../support/flow'
import { t } from '../support/i18n'
import { expect, test } from '../support/test'

/**
 * A signed-in client contact: from the home page into the portal, then from the portal
 * to every section, by the sidebar and by the desk.
 */

test.skip(!e2eEnv.hasStack, STACK_HINT)

test.describe('from the home page to the portal', () => {
  defineCheckpointTests(['cliente'])
})

test.describe('from the portal to each section', () => {
  defineFeatureTests(featuresFor('cliente'))
})

test.describe('in the mocks, not built yet', () => {
  defineFeatureTests(featuresFor('cliente', 'planned'))
})

test.describe('addresses', () => {
  // Known gap (docs/specs/app-portal.md, observation 1; confirmed in CI on 27 Dec 2026): the
  // section opens, then the address is rewritten to the default tab, so a reload or a
  // shared link loses it. Expected to fail until the app keeps the address.
  test('a link to a section opens that section and keeps its address', async ({ page, goto }) => {
    await goto('/portal?tab=facturacion')
    await expect(
      page.getByRole('heading', { level: 1, name: t('workspace.client.facturacion.title') })
    ).toBeVisible()
    // Give a late redirect the chance to show itself before the address is judged.
    await page.waitForTimeout(1000)
    test.fail(true, 'the address falls back to ?tab=inicio while the requested section shows')
    expect(relativeUrl(page)).toBe('/portal?tab=facturacion')

    await goto(relativeUrl(page))
    await expect(
      page.getByRole('heading', { level: 1, name: t('workspace.client.facturacion.title') }),
      'the same section after a reload'
    ).toBeVisible()
  })

  test('a section that is not theirs falls back to the start', async ({ page, goto }) => {
    await goto('/portal?tab=invitar')
    await expectArrival(page, CHECKPOINTS.cliente.arrival, 'team-only tab asked by a client')
  })

  test('a client cannot open the team preview of a portal', async ({ page, goto }) => {
    await goto(`/preview/${E2E_CLIENTE.id}`)
    await expectArrival(page, CHECKPOINTS.cliente.arrival, 'preview asked by a client')
    await expect(page.getByText(t('workspace.preview.backLink'))).toHaveCount(0)
  })
})
