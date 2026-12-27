import { KNOWN_ORPHANS, PUBLIC_LINKED, ROUTES } from '../site-map'
import { internalPaths } from '../support/audit'
import { pageRoutes } from '../support/pages'
import { expect, test } from '../support/test'

/**
 * No orphaned pages: starting at the home page and following only real links, the way a
 * visitor (or a search engine) does, every page that is meant to be linked must turn up.
 * A page that never turns up is an orphan; the ones we know about are listed in the site
 * map, so a new one fails here and a fixed one has to be taken off the list.
 */

/** Links to files (images, videos, PDFs) are checked by the link audit, not crawled. */
const isFile = (path: string) => /\.[a-z0-9]{2,5}$/i.test(path)

test('every linked page can be reached by clicking from the home page', async ({ page, goto }) => {
  test.setTimeout(120_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })

  const reached = new Set<string>(['/'])
  const queue = ['/']
  while (queue.length) {
    expect(reached.size, 'the crawl found far more pages than the site has').toBeLessThan(60)
    const path = queue.shift()!
    await goto(path)
    // A link may redirect (/portal → /portal/login without a session): both count as reached.
    reached.add(new URL(page.url()).pathname)
    for (const next of await internalPaths(page)) {
      if (reached.has(next) || isFile(next)) continue
      reached.add(next)
      queue.push(next)
    }
  }

  test.info().annotations.push({ type: 'reached', description: [...reached].sort().join('  ') })

  expect(
    PUBLIC_LINKED.filter((path) => !reached.has(path)),
    'pages the site map says are linked, but no chain of links from / leads to them'
  ).toEqual([])

  // Pages with a fixed URL that are neither linked nor the inside of a flow.
  const behindAFlow = new Set(ROUTES.filter((r) => r.reach === 'flow').map((r) => r.route))
  const orphans = pageRoutes().filter(
    (route) => !route.includes(':') && !reached.has(route) && !behindAFlow.has(route)
  )
  expect(
    orphans,
    'Orphaned pages. A new one needs a link (or a place in a flow); one that is gone from ' +
      'this list was fixed and must be removed from ROUTES in tests/e2e/site-map.ts.'
  ).toEqual(KNOWN_ORPHANS)
})
