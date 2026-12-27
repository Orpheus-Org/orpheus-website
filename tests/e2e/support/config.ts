import { devices, type PlaywrightTestConfig } from '@playwright/test'

import { E2E_WEBHOOKS, e2eEnv } from './env'

/**
 * What `playwright.config.ts` (the suite CI runs) and `playwright.live.config.ts` (the
 * suite that needs a real backend) have in common.
 */

export const desktop = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1440, height: 900 },
  channel: e2eEnv.channel,
}

/**
 * The portal has no scroll choreography to verify, so its tests skip the desk scene's
 * zoom and typewriter. The public project keeps motion on: where an anchor link lands
 * after the landing's scroll animations is exactly what it checks.
 */
export const portal = { ...desktop, reducedMotion: 'reduce' as const }

/** Tests that type a password keep no trace or screenshot, so it is never written to disk. */
export const typesPasswords = { trace: 'off' as const, screenshot: 'off' as const }

/**
 * One server for the whole run. By default Playwright builds the app and starts the
 * production server; set `E2E_BASE_URL` to test a server that is already up instead.
 */
export function sharedConfig(dir: 'tests/e2e' | 'tests/e2e-live'): PlaywrightTestConfig {
  return {
    testDir: `./${dir}`,
    outputDir: `./${dir}/.results`,
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    timeout: 45_000,
    expect: { timeout: 8_000 },
    reporter: [
      [process.env.CI ? 'github' : 'list'],
      ['html', { outputFolder: `${dir}/.report`, open: 'never' }],
    ],

    use: {
      baseURL: e2eEnv.baseURL,
      locale: 'es-MX',
      timezoneId: 'America/Mexico_City',
      trace: 'retain-on-failure',
      screenshot: 'only-on-failure',
    },

    webServer: e2eEnv.externalServer
      ? undefined
      : {
          command: e2eEnv.skipBuild
            ? 'node .output/server/index.mjs'
            : 'yarn build && node .output/server/index.mjs',
          url: e2eEnv.baseURL,
          timeout: 300_000,
          reuseExistingServer: !process.env.CI,
          stdout: 'ignore',
          stderr: 'pipe',
          env: {
            PORT: String(e2eEnv.port),
            NITRO_PORT: String(e2eEnv.port),
            APP_ENV: process.env.APP_ENV || 'development',
            // The brief and the checkout post to Make from the browser. Point both at a
            // host that cannot resolve, so a request that slipped past the browser-side
            // stub in support/test.ts still reaches nobody.
            NUXT_PUBLIC_BRIEF_WEBHOOK_URL: E2E_WEBHOOKS.brief,
            NUXT_PUBLIC_PLANES_WEBHOOK_URL: E2E_WEBHOOKS.planes,
          },
        },
  }
}
