import { test as base, expect, type Page, type Request } from '@playwright/test'

import { e2eEnv } from './env'

export { expect }
export type { Locator, Page } from '@playwright/test'

type GotoOptions = Parameters<Page['goto']>[1]

/** A cross-origin request the suite answered itself instead of letting it out. */
export interface StubbedRequest {
  method: string
  url: string
  resourceType: string
  postData: string | null
}

export interface ExternalLog {
  requests: StubbedRequest[]
  /** The stubbed requests whose URL matches `pattern`. */
  to(pattern: RegExp | string): StubbedRequest[]
}

export interface PageProblems {
  exceptions: string[]
  consoleErrors: string[]
  /**
   * Stop failing the test on uncaught exceptions matching `pattern`. For tests that break
   * something on purpose (the control audit answers every write with a 503).
   */
  tolerate(pattern: RegExp): void
}

interface Fixtures {
  /**
   * `page.goto` that resolves once Nuxt has hydrated. The app server-renders, so the
   * page is visible before its click handlers exist; a click in that gap does nothing
   * and reads as a dead button.
   */
  goto: (url: string, options?: GotoOptions) => Promise<void>
  /** Requests to other origins, all stubbed. Always active, whether or not it is used. */
  external: ExternalLog
  /** Uncaught exceptions fail the test; console errors are attached to the report. */
  pageProblems: PageProblems
}

/** Resolves when Nuxt reports hydration finished (`window.useNuxtApp` exists in every build). */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const w = window as unknown as { useNuxtApp?: () => { isHydrating?: boolean } }
    return w.useNuxtApp?.().isHydrating === false
  })
}

/**
 * The app's public runtime config as the browser has it (`useRuntimeConfig().public`).
 * Lets a test ask what the server under test is configured with, e.g. which webhook the
 * brief posts to, instead of assuming it was started by this suite.
 */
export async function publicConfig(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() => {
    const w = window as unknown as {
      useNuxtApp: () => { $config: { public: Record<string, unknown> } }
    }
    return JSON.parse(JSON.stringify(w.useNuxtApp().$config.public)) as Record<string, unknown>
  })
}

/** Exceptions that browsers raise on healthy pages. */
const BENIGN_EXCEPTIONS = [/ResizeObserver loop/i]

function originOf(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

function stubResponse(request: Request) {
  const origin = request.headers()['origin']
  const cors: Record<string, string> = origin
    ? {
        'access-control-allow-origin': origin,
        'access-control-allow-credentials': 'true',
        'access-control-allow-headers': request.headers()['access-control-request-headers'] || '*',
        'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      }
    : {}
  if (request.method() === 'OPTIONS') return { status: 204, headers: cors }
  switch (request.resourceType()) {
    case 'document':
      return {
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><title>external page (stubbed by e2e)</title>',
      }
    case 'fetch':
    case 'xhr':
      return { status: 200, contentType: 'application/json', headers: cors, body: '{}' }
    default:
      return { status: 204, headers: cors }
  }
}

export const test = base.extend<Fixtures>({
  goto: async ({ page }, use) => {
    await use(async (url, options) => {
      await page.goto(url, options)
      await waitForHydration(page)
    })
  },

  external: [
    async ({ context, baseURL }, use) => {
      // The app posts the Client Brief to a live Make webhook straight from the browser
      // and links out to Google Calendar, WhatsApp and a payment gateway. A test must
      // never reach any of them, so only the app itself and the Supabase test stack are
      // real; everything else gets a canned answer and is recorded for assertions.
      const allowed = new Set(
        [baseURL, e2eEnv.baseURL, e2eEnv.supabaseUrl, ...e2eEnv.allowOrigins]
          .map((u) => (u ? originOf(u) : null))
          .filter((o): o is string => Boolean(o))
      )
      const requests: StubbedRequest[] = []
      await context.route(
        (url) => /^https?:$/.test(url.protocol) && !allowed.has(url.origin),
        async (route) => {
          const request = route.request()
          requests.push({
            method: request.method(),
            url: request.url(),
            resourceType: request.resourceType(),
            postData: request.postData(),
          })
          await route.fulfill(stubResponse(request))
        }
      )
      await use({
        requests,
        to: (pattern) =>
          requests.filter((r) =>
            typeof pattern === 'string' ? r.url.includes(pattern) : pattern.test(r.url)
          ),
      })
    },
    { auto: true },
  ],

  pageProblems: [
    async ({ page }, use, testInfo) => {
      const tolerated = [...BENIGN_EXCEPTIONS]
      const problems: PageProblems = {
        exceptions: [],
        consoleErrors: [],
        tolerate: (pattern) => void tolerated.push(pattern),
      }
      page.on('pageerror', (error) => {
        if (!tolerated.some((re) => re.test(error.message))) {
          problems.exceptions.push(error.message)
        }
      })
      page.on('console', (message) => {
        if (message.type() === 'error') problems.consoleErrors.push(message.text())
      })

      await use(problems)

      if (problems.consoleErrors.length) {
        testInfo.annotations.push({
          type: 'console-errors',
          description: problems.consoleErrors.slice(0, 10).join('\n'),
        })
      }
      expect(problems.exceptions, 'uncaught exceptions on the page').toEqual([])
      if (e2eEnv.strictConsole) {
        expect(problems.consoleErrors, 'console errors on the page').toEqual([])
      }
    },
    { auto: true },
  ],
})
