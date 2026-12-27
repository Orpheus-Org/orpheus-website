import { defineConfig } from '@playwright/test'

import { portal, sharedConfig, typesPasswords } from './tests/e2e/support/config'
import { AUTH_FILES, e2eEnv, STACK_HINT } from './tests/e2e/support/env'

/**
 * The live suite: the flows of docs/specs/user-flows.md that only exist with a session,
 * so they sign in for real and read and write a real database. Not run by CI; run it
 * with `yarn test:e2e:live` (tests/e2e-live/run.sh), which starts a Supabase stack for
 * it. See tests/e2e-live/README.md.
 *
 * Projects:
 * - `acceso`   signed-out visitor at the login form, answered by the real auth server.
 * - `setup`    seeds the accounts, signs in once per role through the login form and
 *              saves the session.
 * - `cliente`  a client contact's portal, reusing the saved session.
 * - `equipo`   the team console and client preview, reusing the saved session.
 * - `sesion`   flows that end a session (sign-out), on throwaway accounts.
 */
if (!e2eEnv.hasStack) throw new Error(`The live e2e suite ${STACK_HINT}.`)

export default defineConfig({
  ...sharedConfig('tests/e2e-live'),

  projects: [
    { name: 'acceso', testMatch: /acceso\/.*\.e2e\.ts/, use: portal },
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
})
