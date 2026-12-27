import { auditControls, auditLinks, describeControl, type Rule } from './audit'
import type { FlowContext } from './flow'
import { expect, test } from './test'

/**
 * Opens a window of the desk scene, for auditing what is only on screen while one is open:
 * the window's own buttons and the dock. `object` is the id of a desk object.
 */
export const openDeskWindow = async ({ page }: FlowContext, object: string): Promise<void> => {
  await page.locator(`[data-atajo="${object}"]`).click()
  await expect(page.locator('.desk-pantalla'), 'the desk window').toBeVisible()
  await expect(page.locator('.dk-dock .dk-app').first(), 'the dock').toBeInViewport()
}

/** A screen to audit: how to get onto it, and what is known about it. */
export interface AuditedScreen {
  id: string
  /** Puts the page on the screen. Runs again after every click that changed something. */
  enter: (ctx: FlowContext) => Promise<void>
  /** CSS selector the audit is limited to. Defaults to the whole page. */
  root?: string
  /** Regions that move on their own even with reduced motion. */
  mask?: string[]
  /** Controls not clicked, each with the reason (usually: needs input first, tested elsewhere). */
  skip?: Rule[]
  /** Controls known to do nothing yet. The test fails when one starts working: remove it then. */
  knownDead?: Rule[]
  /** Links known to lead nowhere, matched against `link "name" → href: problem`. Same rule. */
  knownBroken?: { match: RegExp; reason: string }[]
}

/**
 * Two tests per screen, tagged `@audit`:
 * - every button, tab and pseudo-link is clicked and must visibly do something;
 * - every real link must point at a page, a file or an anchor that exists.
 *
 * Run only these with `yarn test:e2e --grep @audit`, or leave them out of a quick pass
 * with `--grep-invert @audit`.
 */
export function defineAuditTests(screens: AuditedScreen[]): void {
  for (const screen of screens) {
    test(
      `${screen.id}: every control does something`,
      { tag: '@audit' },
      async ({ page, goto, pageProblems }) => {
        // One page load per control that works; a busy screen takes a few minutes.
        test.setTimeout(300_000)
        // The audit answers every write with a 503 and judges exceptions itself (`threw`).
        pageProblems.tolerate(/./)

        const report = await auditControls(page, {
          enter: () => screen.enter({ page, goto }),
          root: screen.root,
          mask: screen.mask,
          skip: screen.skip,
          knownDead: screen.knownDead,
        })

        test.info().annotations.push({
          type: 'audit',
          description:
            `${report.controls.length} controls, ${report.probed.length} clicked, ` +
            `${report.skipped.length} skipped, ${report.blocked.length} writes held back`,
        })
        if (report.unnamed.length) {
          test.info().annotations.push({
            type: 'controls without an accessible name',
            description: report.unnamed.map((c) => c.path).join('\n'),
          })
        }

        expect
          .soft(
            report.dead.map((r) => describeControl(r.control)),
            'controls that do nothing when clicked'
          )
          .toEqual([])
        expect
          .soft(
            report.threw.map((r) => `${describeControl(r.control)}: ${r.exceptions[0]}`),
            'controls whose click raises an uncaught exception'
          )
          .toEqual([])
        expect
          .soft(
            report.unclickable.map((r) => `${describeControl(r.control)}: ${r.error}`),
            'controls a user cannot click (covered, off-screen or gone)'
          )
          .toEqual([])
        expect
          .soft(
            report.revived.map((r) => `${describeControl(r.control)}: ${r.evidence.join(', ')}`),
            'listed in knownDead but they work now: remove the entry'
          )
          .toEqual([])
      }
    )

    test(`${screen.id}: every link leads somewhere`, { tag: '@audit' }, async ({ page, goto }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await screen.enter({ page, goto })

      const found = (await auditLinks(page, screen.root)).map(
        (p) => `${describeControl(p.control)}: ${p.problem}`
      )
      const known = screen.knownBroken ?? []
      expect
        .soft(
          found.filter((problem) => !known.some((k) => k.match.test(problem))),
          'links that lead nowhere'
        )
        .toEqual([])
      expect
        .soft(
          known.filter((k) => !found.some((problem) => k.match.test(problem))).map((k) => k.reason),
          'listed in knownBroken but fixed now: remove the entry'
        )
        .toEqual([])
    })
  }
}
