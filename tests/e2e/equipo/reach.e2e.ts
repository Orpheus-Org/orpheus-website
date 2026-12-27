import { CHECKPOINTS, featuresFor } from '../site-map'
import { e2eEnv, STACK_HINT } from '../support/env'
import {
  defineCheckpointTests,
  defineFeatureTests,
  expectArrival,
  relativeUrl,
} from '../support/flow'
import { t } from '../support/i18n'
import { expect, test } from '../support/test'

/**
 * A signed-in team member: from the home page into the console, from the console to each
 * section and into a client's portal preview, and around inside the preview.
 */

test.skip(!e2eEnv.hasStack, STACK_HINT)

test.describe('from the home page to the console, and on to a client preview', () => {
  defineCheckpointTests(['equipo', 'preview'])
})

test.describe('from a checkpoint to each section', () => {
  defineFeatureTests(featuresFor('equipo'))
})

test.describe('in the mocks, not built yet', () => {
  defineFeatureTests(featuresFor('equipo', 'planned'))
})

test.describe('addresses', () => {
  // Known gap, the same one as in cliente/reach.e2e.ts: the section opens, then the address
  // is rewritten to the default tab. Expected to fail until the app keeps the address.
  test('a link to a section opens that section and keeps its address', async ({ page, goto }) => {
    test.fail(true, 'the address falls back to ?tab=espacio while the requested section shows')
    await goto('/portal?tab=invitar')
    await expect(
      page.getByRole('heading', { level: 1, name: t('workspace.admin.invitar.title') })
    ).toBeVisible()
    // Give a late redirect the chance to show itself before the address is judged.
    await page.waitForTimeout(1000)
    expect(relativeUrl(page)).toBe('/portal?tab=invitar')
  })

  test('a client-only section falls back to the start', async ({ page, goto }) => {
    await goto('/portal?tab=facturacion')
    await expectArrival(page, CHECKPOINTS.equipo.arrival, 'client-only tab asked by the team')
  })

  test('the preview of a client that does not exist says so and offers the way back', async ({
    page,
    goto,
  }) => {
    await goto('/preview/e2e00000-0000-4000-8000-00000000dead')
    await expect(page.getByText(t('workspace.preview.notFound'))).toBeVisible()
    await page.getByRole('link', { name: t('workspace.preview.backLink') }).click()
    await expectArrival(page, CHECKPOINTS.equipo.arrival, 'back from a missing client')
  })
})
