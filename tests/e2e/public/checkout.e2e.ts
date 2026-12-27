import { PLANS } from '../site-map'
import { enterCheckpoint, relativeUrl } from '../support/flow'
import { t } from '../support/i18n'
import { expect, publicConfig, test } from '../support/test'

/**
 * Contracting a plan (flow `planes.checkout` in the site map): the three steps of the
 * checkout dialog on /planes, paid by bank transfer. The "ya transferí" notice goes to a
 * Make webhook, which the suite answers itself.
 */

const buyer = {
  empresa: 'E2E Panadería Aurora',
  contacto: 'Ana Prueba',
  correo: 'Ana.Prueba@Example.com',
}

const plan = PLANS[0]!
const acceptTerms = new RegExp(t('planes.checkout.aceptoTyc').split(' (')[0]!)

test('a visitor contracts a membership and pays by transfer', async ({ page, goto, external }) => {
  await enterCheckpoint({ page, goto }, 'planes')
  const webhook = String((await publicConfig(page)).planesWebhookUrl ?? '')

  await page
    .getByRole('button', { name: `${t('planes.contratar')} ${plan.cod}`, exact: true })
    .click()
  const dialog = page.getByRole('dialog')
  const alert = dialog.getByRole('alert')
  const heading = (name: string) => dialog.getByRole('heading', { name, exact: true })

  await test.step('step 1 checks the data before moving on', async () => {
    const forward = dialog.getByRole('button', { name: t('planes.checkout.continuar') })
    await expect(heading(t('planes.checkout.paso1'))).toBeVisible()
    await expect(dialog.getByText(plan.nombre, { exact: true })).toBeVisible()

    await forward.click()
    await expect(alert).toHaveText(t('planes.checkout.errFaltan'))

    await dialog.getByLabel(t('planes.checkout.empresa')).fill(buyer.empresa)
    await dialog.getByLabel(t('planes.checkout.contacto')).fill(buyer.contacto)
    await dialog.getByLabel(t('planes.checkout.correo'), { exact: true }).fill('ana.prueba@')
    await forward.click()
    await expect(alert).toHaveText(t('planes.checkout.errCorreo'))

    await dialog.getByLabel(t('planes.checkout.correo'), { exact: true }).fill(buyer.correo)
    await forward.click()
    await expect(alert).toHaveText(t('planes.checkout.errAcepto'))

    await dialog.getByRole('checkbox', { name: t('planes.checkout.leiAlcance') }).check()
    await forward.click()
    await expect(heading(t('planes.checkout.paso2'))).toBeVisible()
  })

  await test.step('step 2 shows the amount and needs the terms accepted', async () => {
    await expect(dialog.getByText(t('planes.checkout.totalHoy'))).toBeVisible()
    await dialog.getByRole('radio', { name: new RegExp(t('planes.checkout.spei')) }).check()
    await expect(
      dialog.getByText(new RegExp(`${t('planes.checkout.referencia')}:\\s*OS-`))
    ).toBeVisible()

    const paid = dialog.getByRole('button', { name: t('planes.checkout.yaTransferi'), exact: true })
    await paid.click()
    await expect(alert).toHaveText(t('planes.checkout.errTyc'))
    await expect(heading(t('planes.checkout.paso2'))).toBeVisible()

    await dialog.getByRole('checkbox', { name: acceptTerms }).check()
    await paid.click()
    await expect(heading(t('planes.checkout.recibimos'))).toBeVisible()
  })

  await test.step('the studio is told once, with the plan and the buyer', async () => {
    const posted = external.requests.filter(
      (r) => r.method === 'POST' && webhook !== '' && r.url.startsWith(webhook)
    )
    if (!webhook) {
      test.info().annotations.push({
        type: 'note',
        description: 'planesWebhookUrl is empty on this server: the notice is not sent at all',
      })
      return
    }
    expect(posted, 'one notice to the webhook').toHaveLength(1)
    const notice = JSON.parse(posted[0]!.postData ?? '{}') as {
      evento: string
      plan: { cod: string }
      cliente: { empresa: string; correo: string }
      pago: { metodo: string; referencia: string; estado: string }
    }
    expect(notice.evento).toBe('plan.contratado')
    expect(notice.plan.cod).toBe(plan.cod)
    expect(notice.cliente.empresa).toBe(buyer.empresa)
    expect(notice.cliente.correo, 'the e-mail is stored in lower case').toBe(
      buyer.correo.toLowerCase()
    )
    expect(notice.pago).toMatchObject({ metodo: 'spei', estado: 'en revisión' })
    expect(notice.pago.referencia).toMatch(/^OS-/)
  })

  await test.step('"volver al sitio" ends on the landing', async () => {
    await dialog.getByRole('link', { name: t('planes.checkout.volver') }).click()
    await expect.poll(() => relativeUrl(page)).toBe('/')
  })
})

test('the checkout can be closed and reopened on another plan', async ({ page, goto }) => {
  const other = PLANS.find((p) => p.tipo === 'servicio')!
  await enterCheckpoint({ page, goto }, 'planes')

  await page
    .getByRole('button', { name: `${t('planes.contratar')} ${plan.cod}`, exact: true })
    .click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(plan.nombre, { exact: true })).toBeVisible()

  await dialog.getByRole('button', { name: t('planes.checkout.cerrar'), exact: true }).click()
  await expect(dialog).toBeHidden()

  await page
    .locator(`tr#${other.cod}`)
    .getByRole('button', { name: t('planes.contratar'), exact: true })
    .click()
  await expect(dialog.getByText(other.nombre, { exact: true })).toBeVisible()
  await expect(dialog.getByRole('heading', { name: t('planes.checkout.paso1') })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('online payment is offered only when a payment gateway is configured', async ({
  page,
  goto,
}) => {
  await enterCheckpoint({ page, goto }, 'planes')
  const gateway = String((await publicConfig(page)).planesPagoUrl ?? '')

  await page
    .getByRole('button', { name: `${t('planes.contratar')} ${plan.cod}`, exact: true })
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(t('planes.checkout.empresa')).fill(buyer.empresa)
  await dialog.getByLabel(t('planes.checkout.contacto')).fill(buyer.contacto)
  await dialog.getByLabel(t('planes.checkout.correo'), { exact: true }).fill(buyer.correo)
  await dialog.getByRole('checkbox', { name: t('planes.checkout.leiAlcance') }).check()
  await dialog.getByRole('button', { name: t('planes.checkout.continuar') }).click()

  const online = dialog.getByRole('radio', { name: new RegExp(t('planes.checkout.enLinea')) })
  if (gateway) await expect(online).toBeEnabled()
  else await expect(online).toBeDisabled()
})
