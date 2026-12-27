import { DEMO_CLIENTE_ID } from '../../../app/config/demoClient'
import { FEATURES, TEAM_DESK } from '../site-map'
import { e2eEnv, STACK_HINT } from '../support/env'
import { E2E_ACCOUNTS, E2E_CLIENTE, E2E_CONTENT } from '../support/fixtures'
import { enterCheckpoint, reach } from '../support/flow'
import { t } from '../support/i18n'
import { expect, test } from '../support/test'

/**
 * What the team does in its console and inside a client's preview, against the rows of
 * `support/fixtures.ts`.
 */

test.skip(!e2eEnv.hasStack, STACK_HINT)

const feature = (id: string) => FEATURES.find((f) => f.id === id)!

test('the sidebar says this is the team console and who is in it', async ({ page, goto }) => {
  await enterCheckpoint({ page, goto }, 'equipo')
  const sidebar = page.locator('aside.riel')
  await expect(sidebar).toContainText(t('workspace.shell.agencyAdmin'))
  await expect(sidebar).toContainText(E2E_ACCOUNTS.equipo.team!.rol)
  await expect(sidebar).toContainText(E2E_ACCOUNTS.equipo.email)
})

// Known gap (docs/specs/app-portal.md, observation 2; confirmed in CI on 27 Dec 2026): once
// the lists arrive and the team's scene is drawn again, its objects no longer answer a
// click. The shortcuts under the scene keep working. The object itself is clicked here, not
// its shortcut, and only after the data is in. Expected to fail until the app is fixed.
test('escritorio: an object of the scene still opens its window once the data is in', async ({
  page,
  goto,
}) => {
  test.fail(true, 'the objects of the team desk stop answering clicks after the data loads')
  await enterCheckpoint({ page, goto }, 'equipo')
  await page.waitForLoadState('networkidle')

  const laptop = TEAM_DESK.find((d) => d.object === 'laptop')!
  await page.locator('.obj[data-o="laptop"]').click()
  const deskWindow = page.locator('.desk-pantalla')
  await expect(deskWindow).toBeVisible()
  await expect(deskWindow.locator('[data-desk-ir]')).toContainText(laptop.action!)
})

test('clientes: every client has a row with a way into its portal', async ({ page, goto }) => {
  await reach({ page, goto }, feature('equipo.clientes'))
  const row = page.getByRole('row', { name: new RegExp(E2E_CLIENTE.empresa) })
  await expect(row).toContainText(E2E_CLIENTE.contacto)
  await expect(
    row.getByRole('link', { name: t('workspace.admin.clientes.viewPortal') })
  ).toHaveAttribute('href', `/preview/${E2E_CLIENTE.id}`)

  const demo = page.getByRole('row', { name: new RegExp(t('workspace.admin.clientes.demoBadge')) })
  await expect(
    demo.getByRole('link', { name: t('workspace.admin.clientes.viewPortal') }),
    'the permanent demo client is listed too'
  ).toHaveAttribute('href', `/preview/${DEMO_CLIENTE_ID}`)

  await expect(
    page.getByText(E2E_CONTENT.tasks.clienteHecha.title).first(),
    'the activity feed shows what clients did'
  ).toBeVisible()
})

test('invitar: the form sends the new client to the server and reports back', async ({
  page,
  goto,
}) => {
  // The request is answered here: a real one creates a client and sends an invitation
  // e-mail. What the server does with it is covered by tests/clientes.test.ts.
  let sent: Record<string, unknown> | undefined
  await page.route('**/api/clientes', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    sent = route.request().postDataJSON() as Record<string, unknown>
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        timestamp: new Date().toISOString(),
        data: {
          cliente: {
            id: 'e2e00000-0000-4000-8000-00000000cafe',
            ...sent,
            progreso: 0,
            pendientes: 0,
          },
          inviteSent: true,
          inviteError: null,
        },
      }),
    })
  })

  await reach({ page, goto }, feature('equipo.invitar'))
  const form = page.locator('.campos-cliente')
  const invited = {
    empresa: 'E2E Florería Lila',
    contacto: 'Lía Prueba',
    correo: 'e2e-invitada@example.com',
    iniciales: 'EL',
    tipo: 'e2e',
  }
  await form.getByLabel(t('workspace.admin.invitar.empresaPlaceholder')).fill(invited.empresa)
  await form.getByLabel(t('workspace.admin.invitar.contactoPlaceholder')).fill(invited.contacto)
  await form.getByLabel(t('workspace.admin.invitar.correoPlaceholder')).fill(invited.correo)
  await form.getByLabel(t('workspace.admin.invitar.inicialesPlaceholder')).fill(invited.iniciales)
  await form.getByLabel(t('workspace.admin.invitar.tipoPlaceholder')).fill(invited.tipo)
  await form.getByLabel(t('workspace.admin.invitar.lineaPlaceholder')).fill('3')
  await page
    .getByRole('button', { name: t('workspace.admin.invitar.submitButton'), exact: true })
    .click()

  await expect(
    page.getByText(t('workspace.admin.invitar.createdWithInvite', { correo: invited.correo }))
  ).toBeVisible()
  expect(sent).toMatchObject({ ...invited, linea: 3 })
  await expect(
    form.getByLabel(t('workspace.admin.invitar.empresaPlaceholder')),
    'the form is emptied for the next client'
  ).toHaveValue('')
})

test('preview: the team sees the client portal and can add a task to it', async ({
  page,
  goto,
}) => {
  await reach({ page, goto }, feature('preview.tareas'))
  await expect(
    page.locator('.accion', { hasText: E2E_CONTENT.tasks.equipo.title }),
    'the team sees its own tasks by name'
  ).toBeVisible()

  const title = `E2E · tarea creada ${Date.now()}`
  await page.getByPlaceholder(t('workspace.client.tareas.newTaskPlaceholder')).fill(title)
  const saved = page.waitForResponse(
    (r) => r.url().includes('/api/tasks') && r.request().method() === 'POST'
  )
  await page
    .getByRole('button', { name: t('workspace.client.tareas.addTask'), exact: true })
    .click()
  expect((await saved).ok(), 'the server accepted the new task').toBe(true)

  const created = page.locator('.accion', { hasText: title })
  await expect(created).toBeVisible()
  await expect(
    created.getByRole('button', { name: t('workspace.client.tareas.markDone'), exact: true }),
    'a task for the client can be marked done'
  ).toBeVisible()
})

test('preview: the team gets the forms a client does not', async ({ page, goto }) => {
  await reach({ page, goto }, feature('preview.documentos'))
  await expect(
    page.getByRole('button', { name: t('workspace.client.documentos.requestButton'), exact: true })
  ).toBeVisible()

  await reach({ page, goto }, feature('preview.aprobaciones'))
  await expect(
    page.getByRole('button', { name: t('workspace.client.aprobaciones.addButton'), exact: true })
  ).toBeVisible()
})
