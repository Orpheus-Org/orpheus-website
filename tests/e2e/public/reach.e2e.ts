import { featuresFor, HEADER_SECTIONS, LANDING_SECTIONS } from '../site-map'
import { defineCheckpointTests, defineFeatureTests, enterCheckpoint } from '../support/flow'
import { exact } from '../support/i18n'
import { expect, test } from '../support/test'

/**
 * "Starting at the home page, can a visitor get to X?" in two halves: the home page to
 * each checkpoint (once), then each checkpoint to everything that hangs from it.
 */

test.describe('from the home page to each checkpoint', () => {
  defineCheckpointTests(['planes', 'brief', 'login'])
})

test.describe('from a checkpoint to each feature', () => {
  defineFeatureTests(featuresFor('publico'))
})

test.describe('landing', () => {
  test('every section the header links to is a named region', async ({ page, goto }) => {
    await enterCheckpoint({ page, goto }, 'home')
    for (const section of LANDING_SECTIONS) {
      await expect(
        page.locator(`#${section.anchor}`).getByRole('heading', { name: exact(section.heading) }),
        `#${section.anchor} should be titled "${section.heading}"`
      ).toBeAttached()
    }
    for (const link of HEADER_SECTIONS) {
      await expect(page.locator(`#${link.anchor}`), `target of "${link.label}"`).toHaveCount(1)
    }
  })

  // Known gap (docs/specs/app-public-site.md, observation 11): under 860px the header's
  // section links are hidden and nothing replaces them; the mock has a menu overlay.
  // Marked as an expected failure so the day a menu ships this turns red and the marker goes.
  test('at phone width the header still offers a way to the sections', async ({ page, goto }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await goto('/')
    await expect(page.getByRole('banner')).toBeVisible()
    const sectionLink = page
      .getByRole('banner')
      .getByRole('link', { name: HEADER_SECTIONS[0].label, exact: true })
    const menuButton = page.getByRole('banner').getByRole('button', { name: /men[uú]/i })
    test.fail(true, 'no mobile menu yet: the section links disappear under 860px')
    await expect(sectionLink.or(menuButton).first()).toBeVisible({ timeout: 3000 })
  })
})
