import { defineConfig } from '@playwright/test'

import { desktop, sharedConfig } from './tests/e2e/support/config'

/**
 * Browser tests for the user flows in docs/specs/user-flows.md that need no backend:
 * the suite CI runs on every pull request. How it is laid out, how to run it and how to
 * add a flow: tests/e2e/README.md.
 *
 * Projects:
 * - `contract`  no browser, no server: the site map against the pages and nav on disk.
 * - `public`    signed-out visitor: landing, planes, brief, login screens.
 *
 * The signed-in half (client portal, team console) talks to a real Supabase stack and
 * lives next door, in tests/e2e-live with its own playwright.live.config.ts.
 */
export default defineConfig({
  ...sharedConfig('tests/e2e'),

  projects: [
    { name: 'contract', testMatch: /contract\/.*\.e2e\.ts/ },
    { name: 'public', testMatch: /public\/.*\.e2e\.ts/, use: desktop },
  ],
})
