import { BRIEF_HORARIOS } from '../../../app/utils/clientBrief'
import { BRIEF_STEPS } from '../site-map'
import { enterCheckpoint, relativeUrl } from '../support/flow'
import { messagesAt, t } from '../support/i18n'
import { expect, type ExternalLog, publicConfig, test } from '../support/test'

/**
 * The Client Brief end to end (flow `brief.wizard` in the site map): intro, six steps,
 * booking a slot, thank-you page. It is the one public flow that carries data across
 * screens and talks to the outside (a Make webhook and Google Calendar), so it is written
 * out by hand. Nothing leaves the machine: `support/test.ts` answers both itself.
 */

const DRAFT_KEY = 'orpheus:brief-draft:v1'

const visitor = {
  nombre: 'Ana Prueba',
  empresa: 'E2E Panadería Aurora',
  correo: 'ana.prueba@example.com',
}

const field = {
  nombre: t('brief.steps.contact.fields.name'),
  empresa: t('brief.steps.contact.fields.company'),
  correo: t('brief.steps.contact.fields.email'),
}

/** The brief events the app posted to its webhook, in order, as form fields. */
function briefEvents(external: ExternalLog, webhook: string): URLSearchParams[] {
  return external.requests
    .filter((r) => r.method === 'POST' && r.url.startsWith(webhook))
    .map((r) => new URLSearchParams(r.postData ?? ''))
}

test('a visitor fills the brief, books a slot and is thanked', async ({ page, goto, external }) => {
  await enterCheckpoint({ page, goto }, 'brief')
  // Empty on a server that has the webhook switched off; then no request may go out at all.
  const webhook = String((await publicConfig(page)).briefWebhookUrl ?? '')
  const next = page.getByRole('button', { name: t('brief.next') })
  const alert = page.getByRole('alert')

  await page.getByRole('button', { name: t('brief.start') }).click()
  await expect.poll(() => relativeUrl(page)).toBe('/brief/contacto')

  await test.step('the first step asks for a name, a company and a way to reach you', async () => {
    await next.click()
    await expect(alert).toHaveText(
      t('brief.requiredError', {
        fields: [field.nombre, field.empresa, t('brief.correoOWhatsapp')].join(', '),
      })
    )
    await page.getByLabel(field.nombre).fill(visitor.nombre)
    await page.getByLabel(field.empresa).fill(visitor.empresa)
    await page.getByLabel(field.correo).fill('ana.prueba@')
    await next.click()
    await expect(alert).toHaveText(t('brief.emailError'))
    await expect.poll(() => relativeUrl(page)).toBe('/brief/contacto')
    await page.getByLabel(field.correo).fill(visitor.correo)
  })

  await test.step('"siguiente" walks the six steps in order', async () => {
    for (const [index, step] of BRIEF_STEPS.entries()) {
      await expect.poll(() => relativeUrl(page)).toBe(`/brief/${step.slug}`)
      await expect(
        page.getByRole('heading', {
          level: 2,
          name: new RegExp(`^0${index + 1}\\s*${step.title}$`),
        })
      ).toBeVisible()
      await expect(page.getByText(`Paso ${index + 1} de ${BRIEF_STEPS.length}`)).toBeVisible()

      if (step.slug === 'necesidades') {
        // Options are toggles: "IA" is also inside "estrategia", hence the exact match.
        const option = messagesAt<string[]>('brief.steps.needs.fields.serviceOptions')[2]!
        const pill = page.getByRole('button', { name: option, exact: true })
        await pill.click()
        await expect(pill).toHaveAttribute('aria-pressed', 'true')
      }
      if (index < BRIEF_STEPS.length - 1) await next.click()
    }
    if (webhook)
      expect(briefEvents(external, webhook), 'nothing is sent before the end').toHaveLength(0)
  })

  await test.step('sending the brief notifies the studio once and opens the agenda', async () => {
    await page.getByRole('button', { name: t('brief.submit') }).click()
    await expect.poll(() => relativeUrl(page)).toBe('/brief/agenda')
    await expect(
      page.getByRole('heading', { level: 2, name: new RegExp(t('brief.schedule.title')) })
    ).toBeVisible()

    if (webhook) {
      await expect
        .poll(() => briefEvents(external, webhook).map((e) => e.get('evento')))
        .toEqual(['brief_enviado'])
      const sent = briefEvents(external, webhook)[0]!
      expect(sent.get('nombre')).toBe(visitor.nombre)
      expect(sent.get('empresa')).toBe(visitor.empresa)
      expect(sent.get('correo')).toBe(visitor.correo)
    }
    // The answers were sent: there is no draft to recover any more.
    expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBeNull()
  })

  await test.step('a slot needs a day and an hour before it can be booked', async () => {
    const book = page.locator('a.b-btn.prim')
    await expect(book).toHaveAttribute('aria-disabled', 'true')
    await expect(book).not.toHaveAttribute('href')

    const day = page
      .getByRole('group', { name: t('brief.schedule.diaLabel'), exact: true })
      .getByRole('button')
      .first()
    await day.click()
    await expect(day).toHaveAttribute('aria-pressed', 'true')
    await page
      .getByRole('group', { name: t('brief.schedule.horaLabel'), exact: true })
      .getByRole('button', { name: BRIEF_HORARIOS[0]!, exact: true })
      .click()
    await expect(book).toHaveAttribute('aria-disabled', 'false')
  })

  await test.step('booking opens Google Calendar, notifies the studio and says thanks', async () => {
    const calendar = page.context().waitForEvent('page')
    await page.getByRole('link', { name: t('brief.schedule.gcalCta') }).click()
    await (await calendar).close()

    await expect.poll(() => relativeUrl(page)).toBe('/brief/gracias')
    await expect(
      page.getByRole('heading', { level: 1, name: /Gracias,\s*Ana/ }),
      'the thank-you page greets the visitor by first name'
    ).toBeVisible()

    const opened = external.to('https://calendar.google.com/calendar/render')
    expect(opened, 'one Google Calendar tab').toHaveLength(1)
    const event = new URL(opened[0]!.url).searchParams
    expect(event.get('action')).toBe('TEMPLATE')
    expect(event.get('text')).toContain(visitor.empresa)
    expect(event.get('dates')).toMatch(/^\d{8}T\d{6}\/\d{8}T\d{6}$/)

    if (webhook) {
      await expect
        .poll(() => briefEvents(external, webhook).map((e) => e.get('evento')))
        .toEqual(['brief_enviado', 'cita_agendada'])
    }
  })

  await test.step('"volver al portafolio" ends on the landing', async () => {
    await page.getByRole('button', { name: t('brief.thanks.closeCta') }).click()
    await expect.poll(() => relativeUrl(page)).toBe('/')
  })
})

test('a half-written brief survives a reload and can be discarded', async ({ page, goto }) => {
  await goto('/brief/contacto')
  await page.getByLabel(field.nombre).fill(visitor.nombre)
  // The draft is saved a moment after the last keystroke.
  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
    .toContain(visitor.nombre)

  await goto('/brief/contacto')
  await expect(page.getByLabel(field.nombre)).toHaveValue(visitor.nombre)

  page.once('dialog', (dialog) => {
    expect(dialog.message()).toBe(t('brief.discardConfirm'))
    void dialog.accept()
  })
  await page.getByRole('button', { name: t('brief.discard'), exact: true }).click()
  await expect.poll(() => relativeUrl(page)).toBe('/brief')
  expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBeNull()

  await goto('/brief/contacto')
  await expect(page.getByLabel(field.nombre)).toHaveValue('')
})

test('"← anterior" goes back one step without losing what was typed', async ({ page, goto }) => {
  await goto('/brief/contacto')
  await page.getByLabel(field.nombre).fill(visitor.nombre)
  await page.getByLabel(field.empresa).fill(visitor.empresa)
  await page.getByLabel(field.correo).fill(visitor.correo)
  await page.getByRole('button', { name: t('brief.next') }).click()
  await expect.poll(() => relativeUrl(page)).toBe('/brief/negocio')

  await page.getByRole('button', { name: t('brief.previous') }).click()
  await expect.poll(() => relativeUrl(page)).toBe('/brief/contacto')
  await expect(page.getByLabel(field.empresa)).toHaveValue(visitor.empresa)

  await page.getByRole('button', { name: t('brief.back') }).click()
  await expect.poll(() => relativeUrl(page)).toBe('/brief')
})

test('an unknown step is a 404, not a blank form', async ({ page }) => {
  const response = await page.goto('/brief/no-existe')
  expect(response?.status()).toBe(404)
})

// Known gap (docs/specs/app-public-site.md, observation 5): the steps have no order guard,
// so the last one can be opened cold and "sent" with no name, company or contact. Marked
// as an expected failure; when a guard ships this turns red and the marker comes off.
test('the last step cannot be sent by someone who skipped the contact step', async ({
  page,
  goto,
}) => {
  await goto('/brief/inversion')
  await page.getByRole('button', { name: t('brief.submit') }).click()
  await page.waitForTimeout(1500)
  test.fail(true, 'no guard yet: /brief/inversion submits an empty brief and moves on')
  expect(relativeUrl(page), 'an empty brief must not reach the agenda').not.toBe('/brief/agenda')
})
