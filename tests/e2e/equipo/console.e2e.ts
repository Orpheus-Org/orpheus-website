import { DEMO_CLIENTE_ID } from '../../../app/config/demoClient'
import { FEATURES, TEAM_DESK } from '../site-map'
import { settle, watchRequests } from '../support/audit'
import { e2eEnv, STACK_HINT } from '../support/env'
import { E2E_ACCOUNTS, E2E_CLIENTE, E2E_CONTENT } from '../support/fixtures'
import { enterCheckpoint, expectArrival, reach, runSteps } from '../support/flow'
import { t } from '../support/i18n'
import { expect, type Page, test } from '../support/test'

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

// Known gap (docs/specs/app-portal.md, observation 2). The team lands on "Mi espacio" with
// the desk already on screen. The scene is drawn again each time one of its three lists
// arrives, while the click handlers of its objects, and the contents of their windows, are
// set once per mount. So on arrival the objects go dead and the windows keep the figures of
// an empty console, until the section is left and opened again. The shortcuts under the
// scene keep working. The client's desk is not affected: it is mounted after its data.
//
// The object itself is clicked here, not its shortcut. In the two expected failures only
// the last assertion is expected to fail; anything that breaks earlier is a new failure.
test.describe('escritorio: an object drawn in the scene', () => {
  const TEAM_LISTS = ['/api/clientes', '/api/tasks/mine', '/api/activity']
  const laptop = TEAM_DESK.find((d) => d.object === 'laptop')!
  const object = (page: Page) => page.locator(`.obj[data-o="${laptop.object}"]`)
  /** The button inside the laptop's window: on screen only when that window has opened. */
  const action = (page: Page) =>
    page.locator('.desk-pantalla').getByRole('button', { name: laptop.action! })

  test('opens its window while the lists are still loading', async ({ page, goto }) => {
    const requests = watchRequests(page)
    let release = () => {}
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(
      (url) => TEAM_LISTS.includes(url.pathname),
      async (route) => {
        await held
        await route.fallback().catch(() => {})
      }
    )

    await enterCheckpoint({ page, goto }, 'equipo')
    await object(page).click()
    await expect(action(page)).toBeVisible()

    // Let the lists through and wait for them, so the test does not end on aborted requests.
    release()
    await settle(page, requests)
  })

  test('still opens it once the lists are in', async ({ page, goto }) => {
    const requests = watchRequests(page)
    await enterCheckpoint({ page, goto }, 'equipo')
    await settle(page, requests)

    await object(page).click()
    test.fail(true, 'on arrival, the objects of the team desk go dead once its lists load')
    await expect(action(page)).toBeVisible({ timeout: 3000 })
  })

  test('opens it again after the section was left and opened again', async ({ page, goto }) => {
    const requests = watchRequests(page)
    await enterCheckpoint({ page, goto }, 'equipo')
    await settle(page, requests)

    // With the lists in, go to "Clientes y proyectos" and back: the desk is mounted anew.
    const back = feature('equipo.espacio')
    await runSteps(page, back.steps)
    await expectArrival(page, back.arrival, back.id)

    await object(page).click()
    await expect(action(page)).toBeVisible()
  })

  test('shows the loaded figures in its window', async ({ page, goto }) => {
    const requests = watchRequests(page)
    await enterCheckpoint({ page, goto }, 'equipo')
    await settle(page, requests)

    // Through the shortcut, which does open the window on arrival.
    await page.locator(`[data-atajo="${laptop.object}"]`).click()
    await expect(action(page)).toBeVisible()
    test.fail(true, 'on arrival, the desk windows keep the figures of an empty console')
    await expect(page.locator('.desk-pantalla')).not.toContainText(
      t('workspace.admin.deskObjects.laptop.stats', { n: 0 }),
      { timeout: 3000 }
    )
  })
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
