import { defineConfig, devices } from '@playwright/test'

import { AUTH_FILES, E2E_WEBHOOKS, e2eEnv } from './tests/e2e/support/env'

/**
 * Browser tests for the user flows in docs/specs/user-flows.md. How the suite is laid
 * out, how to run it and how to add a flow: tests/e2e/README.md.
 *
 * Projects:
 * - `contract`  no browser, no server: the site map against the pages and nav on disk.
 * - `public`    signed-out visitor: landing, planes, brief, login screens.
 * - `setup`     signs in once per role through the real login form and saves the session.
 * - `cliente`   a client contact's portal, reusing the saved session.
 * - `equipo`    the team console and client preview, reusing the saved session.
 * - `sesion`    flows that end a session (sign-out), on throwaway accounts.
 *
 * One server for the whole run. By default Playwright builds the app and starts the
 * production server; set `E2E_BASE_URL` to test a server that is already up instead.
 */
const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }

/**
 * The portal has no scroll choreography to verify, so its tests skip the desk scene's
 * zoom and typewriter. The public project keeps motion on: where an anchor link lands
 * after the landing's scroll animations is exactly what it checks.
 */
const portal = { ...desktop, reducedMotion: 'reduce' as const }

/** Tests that type a password keep no trace or screenshot, so it is never written to disk. */
const typesPasswords = { trace: 'off' as const, screenshot: 'off' as const }

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './tests/e2e/.results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: process.env.CI
    ? [['github'], ['html', { outputFolder: 'tests/e2e/.report', open: 'never' }]]
    : [['list'], ['html', { outputFolder: 'tests/e2e/.report', open: 'never' }]],

  use: {
    baseURL: e2eEnv.baseURL,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    { name: 'contract', testMatch: /contract\/.*\.e2e\.ts/ },
    { name: 'public', testMatch: /public\/.*\.e2e\.ts/, use: desktop },
    { name: 'setup', testMatch: /auth\/.*\.setup\.ts/, use: { ...portal, ...typesPasswords } },
    {
      name: 'cliente',
      testMatch: /cliente\/.*\.e2e\.ts/,
      dependencies: ['setup'],
      use: { ...portal, storageState: AUTH_FILES.cliente },
    },
    {
      name: 'equipo',
      testMatch: /equipo\/.*\.e2e\.ts/,
      dependencies: ['setup'],
      use: { ...portal, storageState: AUTH_FILES.equipo },
    },
    { name: 'sesion', testMatch: /sesion\/.*\.e2e\.ts/, use: { ...portal, ...typesPasswords } },
  ],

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
})
