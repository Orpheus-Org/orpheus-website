import { CHECKPOINTS } from '../site-map'
import { enterCheckpoint, expectArrival, type FlowContext } from './flow'
import { t } from './i18n'
import type { Credentials } from './seed'

/**
 * Signs in through the real login form, the way a user does, and waits for the portal of
 * that role. The password only ever exists in the memory of the worker that generated it.
 */
export async function signIn(
  ctx: FlowContext,
  credentials: Credentials,
  role: 'cliente' | 'equipo'
): Promise<void> {
  const { page } = ctx
  await enterCheckpoint(ctx, 'login')
  await page.getByLabel(t('acceso.login.correoLabel'), { exact: true }).fill(credentials.email)
  await page.getByLabel(t('acceso.login.passwordLabel'), { exact: true }).fill(credentials.password)
  await page.getByRole('button', { name: t('acceso.login.submit'), exact: true }).click()
  await expectArrival(page, CHECKPOINTS[role].arrival, `signed in as ${role}`)
}
