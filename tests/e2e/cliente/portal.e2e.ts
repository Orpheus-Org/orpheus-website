import { FEATURES } from '../site-map'
import { e2eEnv, STACK_HINT } from '../support/env'
import { E2E_ACCOUNTS, E2E_CONTENT } from '../support/fixtures'
import { reach } from '../support/flow'
import { t } from '../support/i18n'
import { expect, test } from '../support/test'

/**
 * What a client does inside each section, against the rows of `E2E_CONTENT`. These tests
 * write (a task is marked done, an approval is given), each on a row of its own, so they
 * run one after another and the setup project puts the rows back before the next run.
 */

test.skip(!e2eEnv.hasStack, STACK_HINT)
test.describe.configure({ mode: 'serial' })

const section = (navId: string) => FEATURES.find((f) => f.id === `cliente.${navId}`)!
const { tasks, documents, approvals, invoices } = E2E_CONTENT

test('the sidebar says whose portal this is', async ({ page, goto }) => {
  await reach({ page, goto }, section('tareas'))
  const sidebar = page.locator('aside.riel')
  await expect(sidebar).toContainText(E2E_ACCOUNTS.cliente.email)
  await expect(sidebar).toContainText(t('workspace.shell.clientWorkspace'))
})

test('tareas: an open task of mine can be marked done', async ({ page, goto }) => {
  await reach({ page, goto }, section('tareas'))
  const mine = page.locator('.accion', { hasText: tasks.clientePendiente.title })
  const done = page.locator('.accion', { hasText: tasks.clienteHecha.title })

  await expect(done.getByText(t('workspace.client.tareas.done'), { exact: true })).toBeVisible()
  await expect(done.getByRole('button'), 'a finished task has nothing left to click').toHaveCount(0)

  const saved = page.waitForResponse(
    (r) =>
      r.url().includes(`/api/tasks/${tasks.clientePendiente.id}`) &&
      r.request().method() === 'PATCH'
  )
  await mine
    .getByRole('button', { name: t('workspace.client.tareas.markDone'), exact: true })
    .click()
  expect((await saved).ok(), 'the server accepted the change').toBe(true)
  await expect(mine.getByText(t('workspace.client.tareas.done'), { exact: true })).toBeVisible()
  await expect(mine.getByRole('button')).toHaveCount(0)
})

test('documentos: what was asked for and what was delivered are listed', async ({ page, goto }) => {
  await reach({ page, goto }, section('documentos'))
  await expect(
    page.getByText(
      `${t('workspace.client.documentos.requestedPrefix')} ${documents.solicitado.category}`
    )
  ).toBeVisible()
  await expect(page.getByText(documents.subido.fileName)).toBeVisible()
  await expect(page.locator('input#archivos'), 'the upload control').toBeAttached()
  await expect(page.getByLabel(t('workspace.client.documentos.categoryLabel'))).toBeVisible()
})

test('aprobaciones: a pending approval can be approved', async ({ page, goto }) => {
  await reach({ page, goto }, section('aprobaciones'))
  await expect(
    page.getByRole('heading', { name: approvals.pendiente.title, exact: true })
  ).toBeVisible()
  await expect(page.getByText(approvals.pendiente.detail)).toBeVisible()
  await expect(
    page.getByPlaceholder(t('workspace.client.aprobaciones.changeCommentPlaceholder'))
  ).toBeVisible()

  const approve = page.getByRole('button', {
    name: t('workspace.client.aprobaciones.approve'),
    exact: true,
  })
  const saved = page.waitForResponse(
    (r) =>
      r.url().includes(`/api/approvals/${approvals.pendiente.id}`) &&
      r.request().method() === 'PATCH'
  )
  await approve.click()
  expect((await saved).ok(), 'the server accepted the approval').toBe(true)
  await expect(
    page.getByText(t('workspace.client.aprobaciones.statusApproved'), { exact: true })
  ).toBeVisible()
  await expect(approve).toHaveCount(0)
})

test('brief: progress can be saved', async ({ page, goto }) => {
  await reach({ page, goto }, section('brief'))
  await expect(page.getByText('Estado: pendiente')).toBeVisible()
  const saved = page.waitForResponse(
    (r) => r.url().includes('/api/brief') && r.request().method() === 'PUT'
  )
  await page.getByRole('button', { name: 'Guardar progreso', exact: true }).click()
  expect((await saved).ok(), 'the server accepted the draft').toBe(true)
})

test('facturación: the open invoice is listed', async ({ page, goto }) => {
  await reach({ page, goto }, section('facturacion'))
  await expect(page.getByText(invoices.abierta.folio, { exact: true })).toBeVisible()
  await expect(page.getByText(invoices.abierta.concept).first()).toBeVisible()
})
