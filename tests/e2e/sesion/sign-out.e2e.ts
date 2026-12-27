import { CHECKPOINTS } from '../site-map'
import { e2eEnv, STACK_HINT } from '../support/env'
import { expectArrival } from '../support/flow'
import { t } from '../support/i18n'
import { ensureAccount } from '../support/seed'
import { signIn } from '../support/session'
import { expect, test } from '../support/test'

/**
 * Signing out. Supabase revokes every session of the user when one signs out, so these
 * run on accounts nothing else uses: signing out the shared `cliente` or `equipo`
 * account would log every other test out mid-run.
 */

test.skip(!e2eEnv.hasStack, STACK_HINT)

const CASES = [
  { account: 'salidaCliente', role: 'cliente' },
  { account: 'salidaEquipo', role: 'equipo' },
] as const

for (const { account, role } of CASES) {
  test(`"Cerrar sesión" signs a ${role} out for good`, async ({ page, goto }) => {
    const credentials = await ensureAccount(account)
    await signIn({ page, goto }, credentials, role)

    await page.getByRole('link', { name: t('workspace.shell.closeSession'), exact: true }).click()
    await expectArrival(page, CHECKPOINTS.login.arrival, 'after signing out')

    // The session is gone, not just the screen: the portal asks to sign in again.
    await goto('/portal')
    await expectArrival(page, CHECKPOINTS.login.arrival, '/portal after signing out')
    const cookies = await page.context().cookies()
    expect(
      cookies.filter((cookie) => /auth-token/.test(cookie.name) && cookie.value),
      'no Supabase session cookie is left behind'
    ).toEqual([])
  })
}
