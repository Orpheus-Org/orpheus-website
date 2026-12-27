import { existsSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import {
  BRIEF_STEPS,
  type CheckpointId,
  CHECKPOINTS,
  CLIENT_NAV,
  FEATURES,
  FLOW_TESTS,
  ROUTES,
  TEAM_NAV,
} from '../site-map'
import { flowIndex, FLOWS_DOC, readFlowIndex, squash, writeFlowIndex } from '../support/docs'
import { idsOfArray, matchesRoute, pageRoutes, readSource } from '../support/pages'

/**
 * The site map against what is on disk. No browser and no server: these run in a second
 * and are the first thing to fail when someone adds a page or a sidebar item without
 * saying how a user gets to it.
 */

const SITE_MAP = 'tests/e2e/site-map.ts'

test.describe('pages', () => {
  const onDisk = pageRoutes()
  const mapped = ROUTES.map((r) => r.route)

  test('every page in app/pages is in the site map', () => {
    expect(
      onDisk.filter((route) => !mapped.includes(route)),
      `These pages exist but ${SITE_MAP} does not say how a user reaches them. Add each to ` +
        'ROUTES with the checkpoint, feature or flow test that arrives there. If nothing ' +
        'links to it yet, that is an orphan: say so with reach "orphan" and a note.'
    ).toEqual([])
  })

  test('the site map lists no page that is gone', () => {
    expect(
      mapped.filter((route) => !onDisk.includes(route)),
      `ROUTES in ${SITE_MAP} names pages that are no longer in app/pages. Remove them.`
    ).toEqual([])
  })

  test('no page is listed twice', () => {
    expect(mapped.filter((route, index) => mapped.indexOf(route) !== index)).toEqual([])
  })

  for (const claim of ROUTES) {
    if (claim.reach === 'orphan') {
      test(`${claim.route} is a known orphan with a reason`, () => {
        expect(claim.note, 'an orphan needs a note saying why it is tolerated').toBeTruthy()
        expect(claim.via, 'an orphan cannot name a flow: nothing reaches it').toBeUndefined()
      })
      continue
    }

    test(`${claim.route} is reached by a flow that exists`, () => {
      const sample = claim.sample ?? claim.route
      expect(
        matchesRoute(claim.route, sample),
        `sample "${sample}" is not an instance of ${claim.route}`
      ).toBe(true)
      expect(claim.via, `${claim.route} must name what reaches it in "via"`).toBeTruthy()
      const via = claim.via!

      if (via in FLOW_TESTS) {
        const file = path.join('tests/e2e', FLOW_TESTS[via as keyof typeof FLOW_TESTS])
        expect(existsSync(path.resolve(process.cwd(), file)), `${file} is missing`).toBe(true)
        return
      }

      const arrival =
        via in CHECKPOINTS
          ? CHECKPOINTS[via as CheckpointId].arrival
          : FEATURES.find((f) => f.id === via && f.status === 'live')?.arrival
      expect(arrival, `"${via}" is not a checkpoint, a live feature or a flow test`).toBeDefined()
      expect(
        arrival!.url?.test(sample),
        `"${via}" does not arrive at ${sample}: its arrival URL is ${arrival!.url}`
      ).toBe(true)
    })
  }
})

test.describe('checkpoints and features', () => {
  test('feature ids are unique', () => {
    const ids = FEATURES.map((f) => f.id)
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([])
  })

  test('every checkpoint leads back to the home page', () => {
    for (const checkpoint of Object.values(CHECKPOINTS)) {
      const seen = new Set<string>()
      let current = checkpoint
      while (current.from) {
        expect(seen.has(current.id), `"${checkpoint.id}" is in a loop of edges`).toBe(false)
        seen.add(current.id)
        current = CHECKPOINTS[current.from.checkpoint]
      }
      expect(current.id, `"${checkpoint.id}" must chain back to "home"`).toBe('home')
    }
  })

  test('every feature starts at a checkpoint its user can be on', () => {
    for (const feature of FEATURES) {
      const start = CHECKPOINTS[feature.from]
      expect(start, `${feature.id}: unknown checkpoint "${feature.from}"`).toBeDefined()
      expect(start.role, `${feature.id} is for "${feature.role}" but starts at "${start.id}"`).toBe(
        feature.role
      )
    }
  })

  test('planned features say which block of the master plan brings them', () => {
    const unscheduled = FEATURES.filter((f) => f.status === 'planned' && !f.plan)
    expect(unscheduled.map((f) => f.id)).toEqual([])
  })
})

test.describe('portal sidebar', () => {
  const NAV_FILE = 'app/config/workspaceNav.ts'
  const source = readSource(NAV_FILE)
  const lists = [
    { name: 'CLIENT_TABS', role: 'cliente', order: CLIENT_NAV },
    { name: 'ADMIN_SECTIONS', role: 'equipo', order: TEAM_NAV },
  ] as const

  for (const list of lists) {
    const inApp = idsOfArray(source, list.name)
    const reread =
      `${NAV_FILE} no longer declares ${list.name} as an array of { id }. The sidebar moved: ` +
      'teach idsOfArray() in tests/e2e/support/pages.ts where it lives now.'

    test(`${list.name}: every item has a live feature, in the same order`, () => {
      expect(inApp, reread).not.toBeNull()
      const live = FEATURES.filter(
        (f) => f.role === list.role && f.status === 'live' && f.navId
      ).map((f) => f.navId)
      expect(
        live,
        `The ${list.role} sidebar and ${SITE_MAP} disagree. A new item needs a feature with its ` +
          'navId (how to click it and what proves you arrived); a removed item needs its ' +
          'feature removed.'
      ).toEqual(inApp)
      expect([...list.order]).toEqual(inApp)
    })

    test(`${list.name}: nothing marked planned has shipped`, () => {
      expect(inApp, reread).not.toBeNull()
      const shipped = FEATURES.filter(
        (f) => f.role === list.role && f.status === 'planned' && f.navId && inApp!.includes(f.navId)
      )
      expect(
        shipped.map((f) => f.id),
        `These are in the ${list.role} sidebar now. Move them from the planned list in ` +
          `${SITE_MAP} to the live tables, with the landmarks of the real screen.`
      ).toEqual([])
    })
  }
})

test.describe('client brief', () => {
  test('the wizard steps match app/utils/briefRoute.ts', () => {
    const source = readSource('app/utils/briefRoute.ts')
    const table = source.match(/BRIEF_STEP_SLUGS[^=]*=\s*\{([\s\S]*?)\n\}/)?.[1]
    expect(table, 'BRIEF_STEP_SLUGS is no longer an object literal in briefRoute.ts').toBeDefined()
    const slugs = [...table!.matchAll(/:\s*['"]([\w-]+)['"]/g)].map((match) => match[1])
    expect(BRIEF_STEPS.map((step) => step.slug)).toEqual(slugs)
  })
})

test.describe('documentation', () => {
  test(`${FLOWS_DOC} lists the same checkpoints, flows and routes as the site map`, () => {
    if (process.env.E2E_UPDATE_DOCS === '1') writeFlowIndex()
    const inDoc = readFlowIndex()
    expect(inDoc, `${FLOWS_DOC} lost its generated index block`).not.toBeNull()
    expect(
      squash(inDoc!),
      `${FLOWS_DOC} is out of date. Run: E2E_UPDATE_DOCS=1 yarn test:e2e:contract`
    ).toBe(squash(flowIndex()))
  })
})
