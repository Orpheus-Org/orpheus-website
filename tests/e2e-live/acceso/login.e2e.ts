import { randomBytes } from 'node:crypto'

import { CHECKPOINTS } from '../../e2e/site-map'
import { enterCheckpoint, expectArrival } from '../../e2e/support/flow'
import { t } from '../../e2e/support/i18n'
import { expect, test } from '../../e2e/support/test'

/**
 * The login form when the auth server is the one answering. What the form checks by
 * itself, and the guard on the portal, need no backend and are in
 * tests/e2e/public/acceso.e2e.ts.
 */

/** A value for a password field that is not anybody's password. */
const throwaway = (length: number) => randomBytes(length).toString('hex').slice(0, length)

test('wrong credentials get one message, whoever the account is', async ({ page, goto }) => {
  await enterCheckpoint({ page, goto }, 'login')
  await page
    .getByLabel(t('acceso.login.correoLabel'), { exact: true })
    .fill(`nadie-${throwaway(8)}@example.com`)
  await page.getByLabel(t('acceso.login.passwordLabel'), { exact: true }).fill(throwaway(16))
  await page.getByRole('button', { name: t('acceso.login.submit'), exact: true }).click()

  await expect(page.getByRole('alert')).toHaveText(t('acceso.login.invalidCredentials'))
  await expectArrival(page, CHECKPOINTS.login.arrival, 'still on the login')
})
