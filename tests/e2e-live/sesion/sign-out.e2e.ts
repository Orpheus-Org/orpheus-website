import { CHECKPOINTS } from '../../e2e/site-map'
import { expectArrival } from '../../e2e/support/flow'
import { t } from '../../e2e/support/i18n'
import { expect, test } from '../../e2e/support/test'
import { ensureAccount } from '../support/seed'
import { signIn } from '../support/session'

/**
 * Signing out. Supabase revokes every session of the user when one signs out, so these
 * run on accounts nothing else uses: signing out the shared `cliente` or `equipo`
 * account would log every other test out mid-run.
 */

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
