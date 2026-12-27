import type { Locator, Page } from '@playwright/test'

import {
  type Arrival,
  type CheckpointId,
  CHECKPOINTS,
  type Feature,
  type Step,
  type Where,
} from '../site-map'
import { expect, test, waitForHydration } from './test'

/** Turns the site map's description of a control into a Playwright locator. */
export function locate(scope: Page | Locator, where: Where): Locator {
  const root = where.within ? locate(scope, where.within) : scope
  let found: Locator
  if ('role' in where) {
    found = root.getByRole(where.role, {
      name: where.name,
      exact: where.exact,
      level: where.level,
    })
  } else if ('label' in where) {
    found = root.getByLabel(where.label, { exact: where.exact })
  } else if ('text' in where) {
    found = root.getByText(where.text, { exact: where.exact })
  } else {
    found = root.locator(where.css, where.hasText ? { hasText: where.hasText } : undefined)
  }
  return where.nth === undefined ? found : found.nth(where.nth)
}

/** A short, readable form of `where` for failure messages. */
export function describeWhere(where: Where): string {
  let own: string
  if ('role' in where) own = where.name === undefined ? where.role : `${where.role} "${where.name}"`
  else if ('label' in where) own = `field "${where.label}"`
  else if ('text' in where) own = `text "${where.text}"`
  else own = where.hasText ? `${where.css} with text ${where.hasText}` : where.css
  return where.within ? `${own} in ${describeWhere(where.within)}` : own
}

/** Path + query + hash of the page, the form the site map writes URLs in. */
export function relativeUrl(page: Page): string {
  const url = new URL(page.url())
  return `${url.pathname}${url.search}${url.hash}`
}

export async function runSteps(page: Page, steps: Step[]): Promise<void> {
  for (const step of steps) {
    if ('click' in step) await locate(page, step.click).click()
    else if ('fill' in step) await locate(page, step.fill).fill(step.value)
    else await locate(page, step.check).check()
    // A click on a plain link is a full page load: the next step must not land in the
    // gap between the server-rendered page appearing and its handlers existing.
    await waitForHydration(page)
  }
}

/**
 * Passes once the element `selector` has been scrolled to: its top edge sits in the
 * upper part of the window, or the page cannot scroll any further and it is on screen.
 * "Somewhere in the viewport" is not enough: a link that lands one section short still
 * shows the first pixels of the right one.
 */
export async function expectAnchored(page: Page, selector: string, what = selector): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate((sel) => {
          const el = document.querySelector(sel)
          if (!el) return 'not in the page'
          const rect = el.getBoundingClientRect()
          const height = window.innerHeight
          const atBottom = window.scrollY + height >= document.documentElement.scrollHeight - 4
          const nearTop = rect.top >= -height * 0.15 && rect.top <= height * 0.6
          const onScreen = rect.top < height && rect.bottom > 0
          if (nearTop || (atBottom && onScreen)) return 'scrolled to'
          return (
            `top edge at ${Math.round(rect.top)}px in a ${height}px window ` +
            `(page scrolled ${Math.round(window.scrollY)}px of ` +
            `${document.documentElement.scrollHeight}px)`
          )
        }, selector),
      { message: `${what} should be scrolled to`, timeout: 10_000 }
    )
    .toBe('scrolled to')
}

export async function expectArrival(page: Page, arrival: Arrival, what: string): Promise<void> {
  if (arrival.url) {
    await expect.poll(() => relativeUrl(page), { message: `${what}: URL` }).toMatch(arrival.url)
  }
  await waitForHydration(page)
  for (const where of arrival.see) {
    await expect(locate(page, where), `${what}: ${describeWhere(where)}`).toBeVisible()
  }
  if (arrival.anchored) await expectAnchored(page, arrival.anchored, `${what}: ${arrival.anchored}`)
}

export interface FlowContext {
  page: Page
  goto: (url: string) => Promise<void>
}

/** Opens a checkpoint the direct way and checks it is the screen it claims to be. */
export async function enterCheckpoint(
  { page, goto }: FlowContext,
  id: CheckpointId
): Promise<void> {
  const checkpoint = CHECKPOINTS[id]
  await goto(checkpoint.url)
  await expectArrival(page, checkpoint.arrival, `checkpoint "${id}"`)
}

/** Walks the edge that leads to a checkpoint: enter its parent, click through, arrive. */
export async function walkToCheckpoint(ctx: FlowContext, id: CheckpointId): Promise<void> {
  const checkpoint = CHECKPOINTS[id]
  if (!checkpoint.from) throw new Error(`checkpoint "${id}" has no edge: it is an entry point`)
  await enterCheckpoint(ctx, checkpoint.from.checkpoint)
  await runSteps(ctx.page, checkpoint.from.steps)
  await expectArrival(ctx.page, checkpoint.arrival, `checkpoint "${id}"`)
}

/** Starts at the feature's checkpoint, performs its steps and checks the arrival. */
export async function reach(ctx: FlowContext, feature: Feature): Promise<void> {
  await enterCheckpoint(ctx, feature.from)
  await runSteps(ctx.page, feature.steps)
  await expectArrival(ctx.page, feature.arrival, feature.id)
}

/** One test per feature. Planned features show up as skipped, naming what brings them. */
export function defineFeatureTests(features: Feature[]): void {
  for (const feature of features) {
    const title = `${feature.id} · ${feature.title}`
    if (feature.status === 'planned') {
      test.fixme(
        title,
        { annotation: { type: 'planned', description: feature.plan ?? 'not scheduled' } },
        async ({ page, goto }) => {
          await reach({ page, goto }, feature)
        }
      )
      continue
    }
    test(
      title,
      { annotation: { type: 'spec', description: feature.spec } },
      async ({ page, goto }) => {
        await enterCheckpoint({ page, goto }, feature.from)
        await runSteps(page, feature.steps)
        // A known gap is expected to fail, so that fixing the app shows up as a failure
        // that asks for the marker to be removed from the site map. Only the arrival is
        // covered: a step that cannot be taken (the link is gone) is a new failure.
        test.fail(Boolean(feature.knownGap), feature.knownGap)
        await expectArrival(page, feature.arrival, feature.id)
      }
    )
  }
}

/** One test per checkpoint edge of `ids`: the "from the home page" half of every flow. */
export function defineCheckpointTests(ids: CheckpointId[]): void {
  for (const id of ids) {
    const checkpoint = CHECKPOINTS[id]
    if (!checkpoint.from) continue
    test(`${checkpoint.from.checkpoint} → ${id} · ${checkpoint.title}`, async ({ page, goto }) => {
      await walkToCheckpoint({ page, goto }, id)
    })
  }
}
