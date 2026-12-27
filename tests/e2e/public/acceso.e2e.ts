import { randomBytes } from 'node:crypto'

import { CHECKPOINTS } from '../site-map'
import { E2E_CLIENTE } from '../support/fixtures'
import { enterCheckpoint, expectArrival } from '../support/flow'
import { t } from '../support/i18n'
import { expect, test } from '../support/test'

/**
 * The door of the portal, seen by someone without a session: the guard, the login form's
 * own checks and the "create your password" screen of an invitation. What the auth
 * server answers to wrong credentials is in tests/e2e-live/acceso/login.e2e.ts.
 */

/** A value for a password field that is not anybody's password. */
const throwaway = (length: number) => randomBytes(length).toString('hex').slice(0, length)

test.describe('the portal needs a session', () => {
  for (const path of ['/portal', '/portal?tab=facturacion', `/preview/${E2E_CLIENTE.id}`]) {
    test(`${path} sends a visitor to the login`, async ({ page, goto }) => {
      await goto(path)
      await expectArrival(page, CHECKPOINTS.login.arrival, `guard on ${path}`)
    })
  }
})

test.describe('login form', () => {
  test('rejects something that is not an e-mail before asking the server', async ({
    page,
    goto,
    external,
  }) => {
    await enterCheckpoint({ page, goto }, 'login')
    await page.getByLabel(t('acceso.login.correoLabel'), { exact: true }).fill('ana.prueba')
    await page.getByLabel(t('acceso.login.passwordLabel'), { exact: true }).fill(throwaway(12))
    await page.getByRole('button', { name: t('acceso.login.submit'), exact: true }).click()

    await expect(page.getByRole('alert')).toHaveText(t('acceso.errors.emailInvalid'))
    expect(external.requests.filter((r) => r.method === 'POST')).toEqual([])
  })
})

test.describe('invitation: create your password', () => {
  const open = async (ctx: Parameters<typeof enterCheckpoint>[0]) => {
    await ctx.goto('/portal/activar')
    await expect(
      ctx.page.getByRole('heading', { name: t('acceso.activar.title'), exact: true })
    ).toBeVisible()
  }
  const first = t('acceso.activar.password1Label')
  const second = t('acceso.activar.password2Label')
  const submit = t('acceso.activar.submit')

  test('asks for at least eight characters', async ({ page, goto }) => {
    await open({ page, goto })
    const short = throwaway(5)
    await page.getByLabel(first, { exact: true }).fill(short)
    await page.getByLabel(second, { exact: true }).fill(short)
    await page.getByRole('button', { name: submit, exact: true }).click()
    await expect(page.getByRole('alert')).toHaveText(t('acceso.errors.passwordTooShort'))
  })

  test('asks for the same password twice', async ({ page, goto }) => {
    await open({ page, goto })
    await page.getByLabel(first, { exact: true }).fill(throwaway(14))
    await page.getByLabel(second, { exact: true }).fill(throwaway(14))
    await page.getByRole('button', { name: submit, exact: true }).click()
    await expect(page.getByRole('alert')).toHaveText(t('acceso.errors.passwordMismatch'))
  })
})
