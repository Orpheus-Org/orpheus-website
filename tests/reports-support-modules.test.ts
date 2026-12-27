import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import type { ClientReport, SupportMessage } from '../app/config/clientModules'
import type { TeamRole } from '../app/config/workspaceNav'
import { clientNav, navIds } from '../app/config/workspaceNav'
import { activityLog, clientes, supportMessages } from '../server/database/schema'

describe('client sidebar — results and modules', () => {
  it('always has Reportes and Soporte under "Resultados y cuenta"', () => {
    expect(navIds(clientNav())).toEqual([
      'inicio',
      'progreso',
      'entregables',
      'solicitudes',
      'reportes',
      'soporte',
      'brief',
      'facturacion',
    ])
  })

  it('shows an automation module only when it is turned on for the client', () => {
    expect(clientNav(['flujos', 'documentacion']).groups[0]).toEqual({
      id: 'detalle',
      items: [
        { id: 'flujos', linea: 4 },
        { id: 'documentacion', linea: 5 },
      ],
    })
    // Every optional module has its view now: turned on, it shows, in the
    // catalog's order whatever order the client's list has.
    expect(clientNav(['pruebas', 'campanas']).groups[0]!.items).toEqual([
      { id: 'campanas', linea: 2 },
      { id: 'pruebas', linea: 3 },
    ])
  })
})

/**
 * Reportes, Soporte and the automation modules through `/api`, with a real
 * session per role: a client reads only its own, the team writes.
 */
describe('reports, support, modules — API', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  type Who = TeamRole | 'cliente' | 'otroCliente'
  const cookies = {} as Record<Who, string>
  let clienteId: string
  let otherClienteId: string

  beforeAll(async () => {
    clienteId = await fx.cliente('Reportes Co')
    otherClienteId = await fx.cliente('Otra Reportes Co')
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const)
      cookies[role] = await signInCookie((await fx.user('equipo', null, role)).email)
    cookies.cliente = await signInCookie((await fx.user('cliente', clienteId)).email)
    cookies.otroCliente = await signInCookie((await fx.user('cliente', otherClienteId)).email)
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
  const refused = (promise: Promise<unknown>, statusCode: number, label?: string) =>
    expect(promise, label).rejects.toMatchObject({ statusCode })

  describe('reportes', () => {
    const kpi = {
      nombre: 'Alcance mensual',
      valor: '18.4k',
      delta: '+22%',
      serie: [9, 10, 12, 18.4],
    }
    const report = (who: Who, id?: string) =>
      call<ClientReport>(who, `/api/reports${id ? `?clienteId=${id}` : ''}`)

    it('starts empty', async () => {
      expect(await report('cliente')).toEqual({ kpis: [], weekly: null, recommendations: [] })
    })

    it('only the team roles that keep results write them', async () => {
      const writes: [string, string, object?][] = [
        ['/api/reports/kpis', 'POST', { clienteId, ...kpi }],
        [`/api/reports/kpis/${randomUUID()}`, 'PATCH', { valor: '1' }],
        [`/api/reports/kpis/${randomUUID()}`, 'DELETE'],
        ['/api/reports/weekly', 'PUT', { clienteId, titulo: 'X', datos: [] }],
        ['/api/reports/recommendations', 'POST', { clienteId, body: 'X' }],
        [`/api/reports/recommendations/${randomUUID()}`, 'DELETE'],
      ]
      for (const who of ['cliente', 'ventas'] as const)
        for (const [url, method, body] of writes)
          await refused(call(who, url, method, body), 403, `${who} ${method} ${url}`)
      expect(await report('cliente')).toEqual({ kpis: [], weekly: null, recommendations: [] })
    })

    it('adds, updates and removes indicators, in the order they were added', async () => {
      let r = await call<ClientReport>('produccion', '/api/reports/kpis', 'POST', {
        clienteId,
        ...kpi,
      })
      expect(r.kpis).toHaveLength(1)
      r = await call<ClientReport>('desarrollo', '/api/reports/kpis', 'POST', {
        clienteId,
        nombre: 'Tasa de respuesta',
        valor: '94%',
        serie: [78, 94],
      })
      expect(r.kpis.map((k) => [k.nombre, k.delta])).toEqual([
        ['Alcance mensual', '+22%'],
        ['Tasa de respuesta', null],
      ])

      r = await call<ClientReport>('direccion', `/api/reports/kpis/${r.kpis[0]!.id}`, 'PATCH', {
        valor: '19.1k',
        serie: [9, 10, 12, 18.4, 19.1],
      })
      expect(r.kpis[0]).toMatchObject({ nombre: 'Alcance mensual', valor: '19.1k', delta: '+22%' })
      expect(r.kpis[0]!.serie).toHaveLength(5)

      r = await call<ClientReport>('direccion', `/api/reports/kpis/${r.kpis[1]!.id}`, 'DELETE')
      expect(r.kpis.map((k) => k.nombre)).toEqual(['Alcance mensual'])
    })

    it('refuses an indicator that cannot be drawn', async () => {
      const post = (body: object) =>
        call('direccion', '/api/reports/kpis', 'POST', { clienteId, ...kpi, ...body })
      await refused(post({ serie: [5] }), 422)
      await refused(post({ serie: [1, 'dos'] }), 422)
      await refused(post({ nombre: '  ' }), 422)
      await refused(post({ clienteId: randomUUID() }), 404)
      await refused(
        call('direccion', `/api/reports/kpis/${randomUUID()}`, 'PATCH', { valor: '1' }),
        404
      )
      await refused(call('direccion', '/api/reports/kpis/nope', 'PATCH', { valor: '1' }), 400)
      await refused(call('direccion', `/api/reports/kpis/${randomUUID()}`, 'PATCH', {}), 422)
    })

    it('sets, replaces and removes the weekly chart', async () => {
      const put = (body: object) =>
        call<ClientReport>('produccion', '/api/reports/weekly', 'PUT', { clienteId, ...body })
      const datos = [
        { etiqueta: 'S1', valor: 22 },
        { etiqueta: 'S2', valor: 28 },
      ]
      expect(
        (await put({ titulo: 'Mensajes por semana', unidad: 'mensajes', datos })).weekly
      ).toEqual({ titulo: 'Mensajes por semana', unidad: 'mensajes', datos })
      const longer = [...datos, { etiqueta: 'S3', valor: 31 }]
      expect((await put({ titulo: 'Mensajes recibidos', datos: longer })).weekly).toEqual({
        titulo: 'Mensajes recibidos',
        unidad: '',
        datos: longer,
      })
      await refused(put({ titulo: 'X', datos: [{ etiqueta: 'S1', valor: -1 }] }), 422)
      expect((await put({ titulo: 'X', datos: [] })).weekly).toBeNull()
      await put({ titulo: 'Mensajes por semana', unidad: 'mensajes', datos })
    })

    it('adds and removes recommendations', async () => {
      let r = await call<ClientReport>('direccion', '/api/reports/recommendations', 'POST', {
        clienteId,
        body: 'Publicar reels de proceso los martes.',
      })
      r = await call<ClientReport>('direccion', '/api/reports/recommendations', 'POST', {
        clienteId,
        body: 'Activar respuesta automática fuera de horario.',
      })
      expect(r.recommendations.map((x) => x.body)).toEqual([
        'Publicar reels de proceso los martes.',
        'Activar respuesta automática fuera de horario.',
      ])
      r = await call<ClientReport>(
        'direccion',
        `/api/reports/recommendations/${r.recommendations[0]!.id}`,
        'DELETE'
      )
      expect(r.recommendations).toHaveLength(1)
    })

    it('a client reads its own report and never another one', async () => {
      const mine = await report('cliente')
      expect(mine.kpis).toHaveLength(1)
      expect(mine.weekly?.titulo).toBe('Mensajes por semana')
      expect(mine.recommendations).toHaveLength(1)
      expect(await report('otroCliente')).toEqual({ kpis: [], weekly: null, recommendations: [] })
      await refused(report('otroCliente', clienteId), 403)
      // Every team role reads it (sales sees a client's results, read-only).
      expect((await report('ventas', clienteId)).kpis).toHaveLength(1)
      await refused($fetch(`/api/reports?clienteId=${clienteId}`), 401)
    })
  })

  describe('soporte', () => {
    const thread = (who: Who, id?: string) =>
      call<SupportMessage[]>(who, `/api/support${id ? `?clienteId=${id}` : ''}`)
    const send = (who: Who, body: object) => call(who, '/api/support', 'POST', body)

    it('a client writes to its own thread, saying what the message is', async () => {
      expect(await thread('cliente')).toEqual([])
      await send('cliente', { body: '  ¿Cuándo sale la campaña?  ' })
      // A client cannot write into another client's thread: the id is ignored.
      await send('cliente', {
        body: 'Quiero cambiar el logo',
        kind: 'cambio',
        clienteId: otherClienteId,
      })
      const messages = await thread('cliente')
      expect(messages.map((m) => [m.author, m.kind, m.body])).toEqual([
        ['cliente', 'duda', '¿Cuándo sale la campaña?'],
        ['cliente', 'cambio', 'Quiero cambiar el logo'],
      ])
      expect(messages[0]!.authorName).toMatch(/^Contacto /)
      expect(await thread('otroCliente')).toEqual([])
    })

    it('the team answers, signed with its short name', async () => {
      await send('produccion', { clienteId, body: 'Sale el lunes.', kind: 'acuerdo' })
      const messages = await thread('cliente')
      const reply = messages.at(-1)!
      // A team reply has no kind, whatever was sent.
      expect(reply).toMatchObject({ author: 'equipo', kind: null, body: 'Sale el lunes.' })
      // Signed "<short name> · Orpheus"; a member with no short name yet, "Orpheus".
      expect(reply.authorName).toMatch(/Orpheus$/)
      expect(await thread('direccion', clienteId)).toHaveLength(3)
    })

    it('refuses empty messages, unknown kinds, and writers without the role', async () => {
      await refused(send('cliente', { body: '   ' }), 422)
      await refused(send('cliente', { body: 'x', kind: 'queja' }), 422)
      await refused(send('direccion', { body: 'sin cliente' }), 400)
      await refused(send('direccion', { clienteId: randomUUID(), body: 'x' }), 404)
      await refused(send('ventas', { clienteId, body: 'x' }), 403)
      await refused(thread('otroCliente', clienteId), 403)
      // Sales can read a client's thread, not write in it.
      expect(await thread('ventas', clienteId)).toHaveLength(3)
      const stored = await fx.db
        .select()
        .from(supportMessages)
        .where(eq(supportMessages.clienteId, clienteId))
      expect(stored).toHaveLength(3)
    })

    it('tells the client about the answer in its feed, not about its own messages', async () => {
      const feed = await call<{ eventType: string }[]>('cliente', '/api/activity/cliente')
      expect(feed.filter((row) => row.eventType === 'support.message')).toHaveLength(1)
      const all = await fx.db.select().from(activityLog).where(eq(activityLog.clienteId, clienteId))
      expect(all.filter((row) => row.eventType === 'support.message')).toHaveLength(3)
      // The reply is recorded as a notice to the client (not emailed: no Make in tests).
      expect(
        all.filter((row) => row.eventType === 'notice.sent').map((row) => row.payload)
      ).toEqual([expect.objectContaining({ tipo: 'soporte.respuesta', entregado: false })])
    })
  })

  describe('módulos', () => {
    type Item = {
      id: string
      title: string
      estado: string | null
      payload: Record<string, unknown>
    }
    const list = (who: Who, modulo: string, id?: string) =>
      call<Item[]>(who, `/api/modules/${modulo}${id ? `?clienteId=${id}` : ''}`)
    const add = (who: Who, modulo: string, body: object) =>
      call<Item>(who, `/api/modules/${modulo}`, 'POST', { clienteId, ...body })
    const flow = {
      title: 'Clientes frecuentes',
      estado: 'activo',
      payload: {
        ejec: '318 esta semana',
        pasos: ['Mensaje entrante', 'Busca cliente', 'Pasa a ventas'],
      },
    }

    it('a module that is not turned on does not exist for the client', async () => {
      for (const modulo of ['flujos', 'pruebas', 'documentacion'])
        await refused(list('cliente', modulo), 404, modulo)
      // The team can prepare it before turning it on.
      expect(await list('desarrollo', 'flujos', clienteId)).toEqual([])
      await refused(list('desarrollo', 'campanas', clienteId), 404)
      await refused(list('desarrollo', 'inventado', clienteId), 404)
    })

    it('project managers write module rows; everyone else is refused', async () => {
      for (const who of ['cliente', 'produccion', 'ventas'] as const) {
        await refused(add(who, 'flujos', flow), 403, who)
        await refused(call(who, `/api/module-items/${randomUUID()}`, 'PATCH', { title: 'x' }), 403)
        await refused(call(who, `/api/module-items/${randomUUID()}`, 'DELETE'), 403)
      }
      const created = await add('desarrollo', 'flujos', flow)
      expect(created).toMatchObject(flow)
      // Defaults: a new automation is a draft, a new test is pending.
      expect(
        (await add('direccion', 'flujos', { title: 'Leads nuevos', payload: { pasos: ['Entra'] } }))
          .estado
      ).toBe('borrador')
      expect(await add('direccion', 'pruebas', { title: 'Pide reorden' })).toMatchObject({
        estado: 'pendiente',
        payload: { flujo: '' },
      })
      expect(
        await add('direccion', 'documentacion', {
          title: 'Credenciales y accesos',
          payload: { desc: 'Se entregan por un canal seguro.' },
        })
      ).toMatchObject({ estado: null, payload: { desc: 'Se entregan por un canal seguro.' } })
    })

    it('refuses rows that are not valid for their module', async () => {
      await refused(add('direccion', 'flujos', { ...flow, estado: 'pasa' }), 422)
      await refused(add('direccion', 'flujos', { ...flow, payload: { pasos: [] } }), 422)
      await refused(add('direccion', 'flujos', { title: 'Sin pasos' }), 422)
      await refused(add('direccion', 'pruebas', { title: 'X', estado: 'activo' }), 422)
      await refused(add('direccion', 'pruebas', { title: '' }), 422)
      await refused(
        call('direccion', '/api/modules/flujos', 'POST', { ...flow, clienteId: randomUUID() }),
        404
      )
      await refused(call('direccion', '/api/modules/flujos', 'POST', flow), 422)
    })

    it('changes a row without leaving it half-formed', async () => {
      const [first] = await list('direccion', 'flujos', clienteId)
      const patch = (id: string, body: object) =>
        call<Item>('desarrollo', `/api/module-items/${id}`, 'PATCH', body)
      // A partial payload keeps the rest of it.
      expect(await patch(first!.id, { payload: { ejec: '402 esta semana' } })).toMatchObject({
        estado: 'activo',
        payload: { ejec: '402 esta semana', pasos: flow.payload.pasos },
      })
      expect((await patch(first!.id, { estado: 'prueba' })).estado).toBe('prueba')
      await refused(patch(first!.id, { estado: 'pasa' }), 422)
      await refused(patch(first!.id, { payload: { pasos: [] } }), 422)
      await refused(patch(first!.id, { modulo: 'pruebas' }), 422)
      await refused(patch(randomUUID(), { title: 'x' }), 404)

      const [test] = await list('direccion', 'pruebas', clienteId)
      expect(
        await patch(test!.id, { estado: 'falla', payload: { flujo: 'Clientes frecuentes' } })
      ).toMatchObject({ estado: 'falla', payload: { flujo: 'Clientes frecuentes' } })
    })

    it('once turned on, the client reads its module and only that one', async () => {
      await fx.db
        .update(clientes)
        .set({ modulos: ['flujos'] })
        .where(eq(clientes.id, clienteId))
      const flows = await list('cliente', 'flujos')
      expect(flows.map((f) => f.title)).toEqual(['Clientes frecuentes', 'Leads nuevos'])
      await refused(list('cliente', 'pruebas'), 404)
      await refused(list('otroCliente', 'flujos'), 404)
      await refused(list('otroCliente', 'flujos', clienteId), 403)
      expect(await list('ventas', 'pruebas', clienteId)).toHaveLength(1)
    })

    it('removes a row', async () => {
      const flows = await list('direccion', 'flujos', clienteId)
      await call('direccion', `/api/module-items/${flows[1]!.id}`, 'DELETE')
      expect((await list('cliente', 'flujos')).map((f) => f.title)).toEqual(['Clientes frecuentes'])
      await refused(call('direccion', `/api/module-items/${flows[1]!.id}`, 'DELETE'), 404)
    })
  })
})
