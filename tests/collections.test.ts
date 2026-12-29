import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { and, eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import type { TeamRole } from '../app/config/workspaceNav'
import {
  accessIsOpen,
  addDays,
  collectionStanding,
  daysBetween,
  offboardingReady,
  overdueDays,
} from '../app/utils/collections'
import {
  activityLog,
  changeRequests,
  clientBillingStatus,
  clientPlans,
  invoices,
} from '../server/database/schema'

const TODAY = '2026-12-27'
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000)

describe('collections — rules', () => {
  it('counts days between two days and adds days', () => {
    expect(daysBetween('2026-11-13', TODAY)).toBe(44)
    expect(addDays('2026-12-20', 21)).toBe('2027-01-10')
  })

  it('only an open invoice past its due day is overdue', () => {
    expect(overdueDays({ status: 'open', dueDate: '2026-11-13T12:00:00Z' }, TODAY)).toBe(44)
    expect(overdueDays({ status: 'open', dueDate: `${TODAY}T00:00:00Z` }, TODAY)).toBeNull()
    expect(overdueDays({ status: 'paid', dueDate: '2026-11-13T12:00:00Z' }, TODAY)).toBeNull()
    expect(overdueDays({ status: 'open', dueDate: null }, TODAY)).toBeNull()
  })

  it('walks a client through the steps of the terms', () => {
    const at = (
      overdue: number[],
      firstNoticeAt: string | null = null,
      canceledAt: string | null = null
    ) => collectionStanding({ overdue, firstNoticeAt, canceledAt }, TODAY)
    expect(at([])).toMatchObject({ stage: 'ok', maxDays: 0 })
    expect(at([30, 12])).toMatchObject({ stage: 'vencida', maxDays: 30 })
    expect(at([31])).toMatchObject({ stage: 'aviso1', maxDays: 31 })
    expect(at([50], '2026-12-17T10:00:00Z')).toMatchObject({ stage: 'espera', daysToCancel: 11 })
    expect(at([70], '2026-12-06T10:00:00Z')).toMatchObject({ stage: 'aviso2', daysToCancel: 0 })
    expect(at([70], '2026-12-06T10:00:00Z', '2026-12-27T10:00:00Z').stage).toBe('cancelado')
    // Paid up after a notice: nothing is overdue any more.
    expect(at([], '2026-12-06T10:00:00Z').stage).toBe('ok')
  })

  it('keeps access open for a month after a cancellation, then closes it', () => {
    const status = { canceledAt: '2026-11-01T00:00:00Z', accessUntil: '2026-12-01T00:00:00Z' }
    expect(accessIsOpen(status, new Date('2026-11-30T23:00:00Z'))).toBe(true)
    expect(accessIsOpen(status, new Date('2026-12-01T00:00:01Z'))).toBe(false)
    expect(accessIsOpen(null, new Date())).toBe(true)
    expect(accessIsOpen({ canceledAt: null, accessUntil: null }, new Date())).toBe(true)
  })

  it('needs every item of the closing checklist', () => {
    const all = { resumen: true, estado: true, accesos: true, documentacion: true, otra: true }
    expect(offboardingReady(all)).toBe(true)
    expect(offboardingReady({ ...all, accesos: false })).toBe(false)
    expect(offboardingReady({})).toBe(false)
    expect(offboardingReady(null)).toBe(false)
  })
})

/**
 * Collections and closure through `/api`, with a real session per role. Only
 * Dirección runs them; a client reads only its own standing and requests.
 */
describe('collections — API', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  type Who = TeamRole | 'cliente' | 'otroCliente'
  const cookies = {} as Record<Who, string>
  let clienteId: string
  let otherClienteId: string
  let invoiceId: string

  const invoice = (cliente: string, dueDaysAgo: number, concept: string) =>
    fx.db
      .insert(invoices)
      .values({
        clienteId: cliente,
        stripeInvoiceId: `in_test_${randomUUID()}`,
        folio: `OS-${Math.floor(Math.random() * 9000 + 1000)}`,
        concept,
        subtotal: 1_250_000,
        status: 'open',
        dueDate: daysAgo(dueDaysAgo),
      })
      .returning()
      .then(([row]) => row!)

  beforeAll(async () => {
    clienteId = await fx.cliente('Cobranza Co')
    otherClienteId = await fx.cliente('Otra Cobranza Co')
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const)
      cookies[role] = await signInCookie((await fx.user('equipo', null, role)).email)
    cookies.cliente = await signInCookie((await fx.user('cliente', clienteId)).email)
    cookies.otroCliente = await signInCookie((await fx.user('cliente', otherClienteId)).email)
    invoiceId = (await invoice(clienteId, 44, 'Membresía mensual · noviembre')).id
  })

  afterAll(() => fx.cleanup())

  const call = <T = Record<string, unknown>>(
    who: Who,
    url: string,
    method = 'GET',
    body?: object
  ) =>
    $fetch<{ data: T }>(url, {
      method: method as 'GET',
      headers: { Cookie: cookies[who] },
      body,
    }).then((res) => res.data)

  type Panel = {
    vencidos: { clienteId: string; stage: string; maxDays: number; invoices: { id: string }[] }[]
    cambios: { id: string; clienteId: string; type: string }[]
    cierres: {
      clienteId: string
      accessOpen: boolean
      checklist: Record<string, boolean>
      offboardedAt: string | null
      cancelReason: string
    }[]
    comunicaciones: { empresa: string; tipo: string; para: string; entregado: boolean }[]
  }
  const panel = () => call<Panel>('direccion', '/api/billing/status')
  const mine = async () => (await panel()).vencidos.find((row) => row.clienteId === clienteId)
  const status = async (id = clienteId) =>
    (await fx.db.select().from(clientBillingStatus).where(eq(clientBillingStatus.clienteId, id)))[0]
  const events = async (id = clienteId) =>
    (await fx.db.select().from(activityLog).where(eq(activityLog.clienteId, id))).map(
      (row) => row.eventType
    )
  type Standing = {
    stage: string
    overdue: { concept: string } | null
    suspendedSince: string | null
    cancelOn: string | null
    canceled: { reason: string; accessUntil: string; offboarded: boolean } | null
  }
  const standing = (who: Who = 'cliente', id?: string) =>
    call<Standing>(who, `/api/billing/standing${id ? `?clienteId=${id}` : ''}`)

  it('is Dirección only: every other role and every client is refused', async () => {
    for (const who of ['desarrollo', 'produccion', 'ventas', 'cliente'] as const) {
      const attempts: [string, string, object?][] = [
        ['/api/billing/status', 'GET'],
        [`/api/billing/status/${clienteId}/notice`, 'POST', { kind: 'first' }],
        [`/api/billing/status/${clienteId}`, 'PATCH', { reactivate: true }],
        [`/api/billing/invoices/${invoiceId}/paid`, 'POST'],
        [`/api/change-requests/${randomUUID()}`, 'PATCH', { decision: 'approve' }],
      ]
      for (const [url, method, body] of attempts)
        await expect(call(who, url, method, body), `${who} ${method} ${url}`).rejects.toMatchObject(
          { statusCode: 403 }
        )
    }
    await expect($fetch('/api/billing/status')).rejects.toMatchObject({ statusCode: 401 })
    expect(await status()).toBeUndefined()
    expect((await fx.db.select().from(invoices).where(eq(invoices.id, invoiceId)))[0]!.status).toBe(
      'open'
    )
  })

  it('shows an invoice a month overdue as due its first notice', async () => {
    expect(await mine()).toMatchObject({ stage: 'aviso1', maxDays: 44 })
    expect((await mine())!.invoices.map((i) => i.id)).toEqual([invoiceId])
    expect(await standing()).toMatchObject({
      stage: 'aviso1',
      overdue: { concept: 'Membresía mensual · noviembre' },
      suspendedSince: null,
      canceled: null,
    })
  })

  it('lets a client read its own standing and not another one', async () => {
    await expect(standing('cliente', otherClienteId)).rejects.toMatchObject({ statusCode: 403 })
    expect(await standing('otroCliente')).toMatchObject({ stage: 'ok', overdue: null })
    expect((await standing('desarrollo', clienteId)).stage).toBe('aviso1')
  })

  it('refuses a notice that is not due', async () => {
    await expect(
      call('direccion', `/api/billing/status/${clienteId}/notice`, 'POST', { kind: 'second' })
    ).rejects.toMatchObject({ statusCode: 409 })
    await expect(
      call('direccion', `/api/billing/status/${otherClienteId}/notice`, 'POST', { kind: 'first' })
    ).rejects.toMatchObject({ statusCode: 409 })
    expect(await status()).toBeUndefined()
  })

  it('first notice: suspends the client, records the notice, tells the client', async () => {
    const sent = await call('direccion', `/api/billing/status/${clienteId}/notice`, 'POST', {
      kind: 'first',
    })
    // No Make webhook in tests: recorded, not delivered.
    expect(sent).toMatchObject({ kind: 'first', entregado: false })
    expect(await status()).toMatchObject({ canceledAt: null })
    expect((await status())!.suspendedAt).toBeInstanceOf(Date)
    expect(await mine()).toMatchObject({ stage: 'espera' })
    expect(await events()).toEqual(expect.arrayContaining(['billing.suspended', 'notice.sent']))
    const list = await call<{ id: string; cuenta: string }[]>('direccion', '/api/clientes')
    expect(list.find((c) => c.id === clienteId)!.cuenta).toBe('suspendido')
    expect(list.find((c) => c.id === otherClienteId)!.cuenta).toBe('activa')

    const mineStanding = await standing()
    expect(mineStanding.stage).toBe('espera')
    expect(mineStanding.suspendedSince).toBe(new Date().toISOString().slice(0, 10))
    expect(mineStanding.cancelOn).toBe(addDays(mineStanding.suspendedSince!, 21))

    const notice = (await panel()).comunicaciones.find((n) => n.empresa === 'Cobranza Co')
    expect(notice).toMatchObject({ tipo: 'cobranza.aviso1', entregado: false })
    expect(notice!.para).toMatch(/^fixture-.*@example\.com$/)

    // The client sees the suspension in its feed, never the team's record of the notice.
    const feed = await call<{ eventType: string }[]>('cliente', '/api/activity/cliente')
    expect(feed.map((row) => row.eventType)).toContain('billing.suspended')
    expect(feed.map((row) => row.eventType)).not.toContain('notice.sent')

    // Sending it again is refused: the client is no longer at that step.
    await expect(
      call('direccion', `/api/billing/status/${clienteId}/notice`, 'POST', { kind: 'first' })
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('registering the payment resumes a suspended client', async () => {
    const second = await invoice(clienteId, 35, 'Sesión extra')
    expect(
      await call('direccion', `/api/billing/invoices/${invoiceId}/paid`, 'POST')
    ).toMatchObject({ resumed: false })
    // One overdue invoice left: still suspended.
    expect((await status())!.suspendedAt).toBeInstanceOf(Date)
    expect(
      await call('direccion', `/api/billing/invoices/${second.id}/paid`, 'POST')
    ).toMatchObject({ resumed: true })
    expect(await status()).toMatchObject({ suspendedAt: null, firstNoticeAt: null })
    expect(await mine()).toBeUndefined()
    expect((await standing()).stage).toBe('ok')
    expect(await events()).toEqual(
      expect.arrayContaining(['payment.registered', 'billing.resumed'])
    )
    // Paying twice is refused.
    await expect(
      call('direccion', `/api/billing/invoices/${invoiceId}/paid`, 'POST')
    ).rejects.toMatchObject({ statusCode: 409 })
    await expect(
      call('direccion', `/api/billing/invoices/${randomUUID()}/paid`, 'POST')
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('second notice, three weeks after the first: cancels the service', async () => {
    await invoice(clienteId, 60, 'Membresía mensual · octubre')
    await fx.db
      .insert(clientBillingStatus)
      .values({ clienteId, firstNoticeAt: daysAgo(22), suspendedAt: daysAgo(22) })
      .onConflictDoUpdate({
        target: clientBillingStatus.clienteId,
        set: { firstNoticeAt: daysAgo(22), suspendedAt: daysAgo(22) },
      })
    expect(await mine()).toMatchObject({ stage: 'aviso2' })

    await call('direccion', `/api/billing/status/${clienteId}/notice`, 'POST', { kind: 'second' })
    const row = (await status())!
    expect(row).toMatchObject({
      cancelReason: 'falta de pago',
      suspendedAt: null,
      offboardedAt: null,
    })
    // Access stays open one month.
    expect(
      daysBetween(
        row.canceledAt!.toISOString().slice(0, 10),
        row.accessUntil!.toISOString().slice(0, 10)
      )
    ).toBeGreaterThanOrEqual(28)
    expect(await mine()).toBeUndefined()
    const closure = (await panel()).cierres.find((c) => c.clienteId === clienteId)!
    expect(closure).toMatchObject({
      accessOpen: true,
      cancelReason: 'falta de pago',
      checklist: {},
    })
    expect(await standing()).toMatchObject({
      stage: 'cancelado',
      canceled: { reason: 'falta de pago', offboarded: false },
    })
  })

  it('closing hand-over: checklist first, then delivery, once', async () => {
    const patch = (body: object) =>
      call<{ offboardingChecklist: Record<string, boolean>; offboardedAt: string | null }>(
        'direccion',
        `/api/billing/status/${clienteId}`,
        'PATCH',
        body
      )
    await expect(patch({ delivered: true })).rejects.toMatchObject({ statusCode: 409 })
    await expect(patch({ checklist: { inventado: true } })).rejects.toMatchObject({
      statusCode: 422,
    })
    await expect(patch({ checklist: { resumen: true }, delivered: true })).rejects.toMatchObject({
      statusCode: 422,
    })
    expect(
      (await patch({ checklist: { resumen: true, estado: true } })).offboardingChecklist
    ).toEqual({ resumen: true, estado: true })
    await patch({ checklist: { accesos: true, documentacion: true, otra: true, estado: false } })
    await expect(patch({ delivered: true })).rejects.toMatchObject({ statusCode: 409 })
    await patch({ checklist: { estado: true } })
    expect((await patch({ delivered: true })).offboardedAt).toBeTruthy()
    await expect(patch({ delivered: true })).rejects.toMatchObject({ statusCode: 409 })
    await expect(patch({ checklist: { resumen: false } })).rejects.toMatchObject({
      statusCode: 409,
    })
    expect((await standing()).canceled).toMatchObject({ offboarded: true })
    expect(await events()).toContain('offboarding.delivered')
    // A client that was never canceled has no closure to work on.
    await expect(
      call('direccion', `/api/billing/status/${otherClienteId}`, 'PATCH', { delivered: true })
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('closes the account a month after the cancellation, until Dirección reactivates it', async () => {
    // Still inside the month: the client gets in, and reactivating is refused.
    expect((await call<{ role: string }>('cliente', '/api/me')).role).toBe('cliente')
    await expect(
      call('direccion', `/api/billing/status/${clienteId}`, 'PATCH', { reactivate: true })
    ).rejects.toMatchObject({ statusCode: 409 })

    await fx.db
      .update(clientBillingStatus)
      .set({ canceledAt: daysAgo(40), accessUntil: daysAgo(9) })
      .where(eq(clientBillingStatus.clienteId, clienteId))
    for (const url of ['/api/me', '/api/tasks', '/api/billing/invoices', '/api/billing/standing'])
      await expect(call('cliente', url), url).rejects.toMatchObject({
        statusCode: 403,
        data: { error: { code: 'ACCESS_EXPIRED' } },
      })
    // The team still reaches the client, and other clients are untouched.
    expect((await standing('direccion', clienteId)).stage).toBe('cancelado')
    expect((await call<{ role: string }>('otroCliente', '/api/me')).role).toBe('cliente')
    expect((await panel()).cierres.find((c) => c.clienteId === clienteId)!.accessOpen).toBe(false)

    await call('direccion', `/api/billing/status/${clienteId}`, 'PATCH', { reactivate: true })
    expect(await status()).toMatchObject({
      canceledAt: null,
      accessUntil: null,
      offboardedAt: null,
    })
    expect((await call<{ role: string }>('cliente', '/api/me')).role).toBe('cliente')
    expect(await events()).toContain('service.reactivated')
  })

  describe('change requests', () => {
    type Request = { id: string; type: string; status: string; response: string | null }
    type Requests = { requests: Request[]; membership: boolean; ended: boolean }
    const send = (who: Who, body: object) =>
      call<Request>(who, '/api/change-requests', 'POST', body)

    it('a client sends a change of scope and reads its own requests', async () => {
      const created = await send('otroCliente', {
        type: 'change',
        title: 'Sumar 2 piezas este mes',
      })
      expect(created).toMatchObject({ type: 'change', status: 'submitted', response: null })
      const mine = await call<Requests>('otroCliente', '/api/change-requests')
      expect(mine).toMatchObject({ membership: false, ended: false })
      expect(mine.requests).toHaveLength(1)
      expect((await call<Requests>('cliente', '/api/change-requests')).requests).toEqual([])
      // The team reads a client's requests too (the client preview).
      expect(
        (await call<Requests>('ventas', `/api/change-requests?clienteId=${otherClienteId}`))
          .requests
      ).toHaveLength(1)
      await expect(
        call('cliente', `/api/change-requests?clienteId=${otherClienteId}`)
      ).rejects.toMatchObject({ statusCode: 403 })
      expect((await panel()).cambios.map((c) => c.id)).toContain(created.id)
    })

    it('only a client can send one, and it needs a title', async () => {
      await expect(send('direccion', { type: 'change', title: 'X' })).rejects.toMatchObject({
        statusCode: 403,
      })
      await expect(send('otroCliente', { type: 'change', title: '  ' })).rejects.toMatchObject({
        statusCode: 422,
      })
    })

    it('a cancellation needs a reason and an active membership', async () => {
      const body = { type: 'cancellation', title: 'Terminar la membresía' }
      await expect(send('otroCliente', { ...body, detail: 'corto' })).rejects.toMatchObject({
        statusCode: 422,
      })
      const detail = 'Vamos a pausar el proyecto este trimestre.'
      await expect(send('otroCliente', { ...body, detail })).rejects.toMatchObject({
        statusCode: 409,
      })
      await fx.db.insert(clientPlans).values({
        clienteId: otherClienteId,
        type: 'membership',
        name: 'Membresía',
        startedAt: daysAgo(90),
      })
      expect((await call<Requests>('otroCliente', '/api/change-requests')).membership).toBe(true)
      expect((await send('otroCliente', { ...body, detail })).type).toBe('cancellation')
    })

    it('Dirección answers each request once; rejecting changes nothing else', async () => {
      const [change] = await fx.db
        .select()
        .from(changeRequests)
        .where(and(eq(changeRequests.clienteId, otherClienteId), eq(changeRequests.type, 'change')))
      const answered = await call<Request>(
        'direccion',
        `/api/change-requests/${change!.id}`,
        'PATCH',
        { decision: 'reject' }
      )
      expect(answered).toMatchObject({
        status: 'rejected',
        response: 'fuera de alcance, te enviamos cotización',
      })
      await expect(
        call('direccion', `/api/change-requests/${change!.id}`, 'PATCH', { decision: 'approve' })
      ).rejects.toMatchObject({ statusCode: 409 })
      await expect(
        call('direccion', `/api/change-requests/${randomUUID()}`, 'PATCH', { decision: 'approve' })
      ).rejects.toMatchObject({ statusCode: 404 })
      expect(await status(otherClienteId)).toBeUndefined()
    })

    it('approving a cancellation ends the service with a month of access', async () => {
      const [cancellation] = await fx.db
        .select()
        .from(changeRequests)
        .where(
          and(eq(changeRequests.clienteId, otherClienteId), eq(changeRequests.type, 'cancellation'))
        )
      const answered = await call<Request>(
        'direccion',
        `/api/change-requests/${cancellation!.id}`,
        'PATCH',
        { decision: 'approve' }
      )
      expect(answered).toMatchObject({ status: 'approved', response: 'cancelación confirmada' })
      expect(await status(otherClienteId)).toMatchObject({
        cancelReason: 'solicitud del cliente',
        cancelDetail: 'Vamos a pausar el proyecto este trimestre.',
      })
      expect(await standing('otroCliente')).toMatchObject({
        stage: 'cancelado',
        canceled: { reason: 'solicitud del cliente' },
      })
      // The service has ended: no further requests.
      await expect(
        send('otroCliente', { type: 'change', title: 'Otra cosa' })
      ).rejects.toMatchObject({ statusCode: 409 })
      expect((await panel()).cambios.filter((c) => c.clienteId === otherClienteId)).toEqual([])
      expect((await call<Requests>('otroCliente', '/api/change-requests')).ended).toBe(true)
      // The team's lists show the account as canceled.
      const list = await call<{ id: string; cuenta: string }[]>('direccion', '/api/clientes')
      expect(list.find((c) => c.id === otherClienteId)!.cuenta).toBe('cancelado')
      const board = await call<{ clientes: { id: string; cuenta: string }[] }>(
        'direccion',
        '/api/tasks/all'
      )
      expect(board.clientes.find((c) => c.id === otherClienteId)!.cuenta).toBe('cancelado')
    })
  })
})
