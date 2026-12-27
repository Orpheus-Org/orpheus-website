import { mkdirSync } from 'node:fs'
import path from 'node:path'

import { AUTH_FILES, e2eEnv, STACK_HINT } from '../support/env'
import { type Credentials, ensureAccount, seedWorkspace } from '../support/seed'
import { signIn } from '../support/session'
import { test as setup } from '../support/test'

/**
 * Runs before the `cliente` and `equipo` projects (flow `acceso.entrar` in the site map):
 * puts the test stack in a known state, then signs in once per role through the real
 * login form and saves that browser session for every test of the project to reuse.
 *
 * The passwords are generated here, used a few lines below and gone when this worker
 * exits. The saved sessions land in tests/e2e/.auth/, which git ignores.
 */

setup.describe.configure({ mode: 'serial' })
setup.skip(!e2eEnv.hasStack, STACK_HINT)

const accounts: Partial<Record<'cliente' | 'equipo', Credentials>> = {}

setup('seed accounts and the e2e client portal', async () => {
  accounts.equipo = await ensureAccount('equipo')
  accounts.cliente = await ensureAccount('cliente')
  await seedWorkspace(accounts.equipo.userId)
  mkdirSync(path.dirname(AUTH_FILES.cliente), { recursive: true })
})

for (const role of ['cliente', 'equipo'] as const) {
  setup(`"entrar" signs a ${role} in and lands on their portal`, async ({ page, goto }) => {
    const credentials = accounts[role]
    if (!credentials) throw new Error('the seed step did not run, so there is nobody to sign in')
    await signIn({ page, goto }, credentials, role)
    await page.context().storageState({ path: AUTH_FILES[role] })
  })
}
