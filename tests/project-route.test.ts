import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import type { TeamRole } from '../app/config/workspaceNav'
import { levelFor } from '../app/utils/clientLevel'
import {
  currentPhase,
  nextMilestone,
  routeDate,
  type RoutePhase,
  routeIsFinished,
  routeProgress,
  statesFor,
  SUGGESTED_ROUTE,
} from '../app/utils/projectRoute'
import { documents } from '../server/database/schema'

const phase = (
  estado: RoutePhase['estado'],
  milestones: [done: boolean, fecha?: string][]
): RoutePhase => ({
  id: randomUUID(),
  nombre: `Fase ${estado}`,
  estado,
  milestones: milestones.map(([done, fecha], i) => ({
    id: randomUUID(),
    nombre: `Hito ${i}`,
    done,
    fecha: fecha ?? null,
  })),
})

describe('project route — shared functions', () => {
  it('counts every milestone of a finished phase, ticked or not', () => {
    const route = [phase('hecha', [[false], [false]]), phase('actual', [[true], [false]])]
    expect(routeProgress(route)).toBe(75)
  })

  it('has no percentage until the route has milestones', () => {
    expect(routeProgress([])).toBeNull()
    expect(routeProgress([phase('actual', [])])).toBeNull()
  })

  it('rounds to a whole percentage', () => {
    expect(routeProgress([phase('actual', [[true], [false], [false]])])).toBe(33)
  })

  it('finds the current phase and the next open milestone', () => {
    const route = [
      phase('hecha', [[false]]),
      phase('actual', [[true], [false, '2026-11-21']]),
      phase('prox', [[false]]),
    ]
    expect(currentPhase(route)).toBe(route[1])
    expect(nextMilestone(route)).toBe(route[1]!.milestones[1])
  })

  it('looks ahead when the current phase has nothing open', () => {
    const route = [phase('actual', [[true]]), phase('prox', [[false]])]
    expect(nextMilestone(route)).toBe(route[1]!.milestones[0])
  })

  it('knows a finished route', () => {
    const route = [phase('hecha', [[true]]), phase('hecha', [[false]])]
    expect(routeIsFinished(route)).toBe(true)
    expect(currentPhase(route)).toBeNull()
    expect(nextMilestone(route)).toBeNull()
    expect(routeProgress(route)).toBe(100)
    expect(routeIsFinished([])).toBe(false)
  })

  it('lays out phase states around the current one', () => {
    expect(statesFor(4, 1)).toEqual(['hecha', 'actual', 'prox', 'prox'])
    expect(statesFor(2, 2)).toEqual(['hecha', 'hecha'])
    expect(statesFor(0, 0)).toEqual([])
  })

  it('shows a milestone date as the calendar day it names', () => {
    expect(routeDate('2026-11-21')).toBe('21 nov')
    expect(routeDate('2027-01-01')).toBe('1 ene')
  })
})

describe('client levels', () => {
  it('gives the highest level the points reach', () => {
    expect([0, 99, 100, 249, 250, 450, 699, 700, 5000].map(levelFor)).toEqual([
      'anden',
      'anden',
      'primeraEstacion',
      'primeraEstacion',
      'enRuta',
      'expres',
      'expres',
      'lineaCompleta',
      'lineaCompleta',
    ])
  })
})

/**
 * The route through `/api`, with a real session per role: the client reads its
 * own route and changes nothing; only the team roles that manage projects edit.
 */
describe('project route — API', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  type Who = TeamRole | 'cliente' | 'otroCliente'
  const cookies = {} as Record<Who, string>
  let clienteId: string
  let otherClienteId: string

  beforeAll(async () => {
    clienteId = await fx.cliente('Ruta Co')
    otherClienteId = await fx.cliente('Otra Ruta Co')
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const)
      cookies[role] = await signInCookie((await fx.user('equipo', null, role)).email)
    cookies.cliente = await signInCookie((await fx.user('cliente', clienteId)).email)
    cookies.otroCliente = await signInCookie((await fx.user('cliente', otherClienteId)).email)
  })

  afterAll(() => fx.cleanup())

  const call = <T = RoutePhase[]>(who: Who, url: string, method = 'GET', body?: object) =>
    $fetch<{ data: T }>(url, {
      method: method as 'GET',
      headers: { Cookie: cookies[who] },
      body,
    }).then((res) => res.data)
  const route = (who: Who = 'direccion', id = clienteId) => call(who, `/api/phases?clienteId=${id}`)
  const states = (phases: RoutePhase[]) => phases.map((p) => p.estado)

  it('starts empty', async () => {
    expect(await route()).toEqual([])
  })

  it('adopts the suggested route in one request; the first phase is current', async () => {
    const created = await call('direccion', '/api/phases', 'POST', {
      clienteId,
      phases: SUGGESTED_ROUTE,
    })
    expect(created.map((p) => p.nombre)).toEqual(SUGGESTED_ROUTE.map((p) => p.nombre))
    expect(created.map((p) => p.milestones.map((m) => m.nombre))).toEqual(
      SUGGESTED_ROUTE.map((p) => p.hitos)
    )
    expect(states(created)).toEqual(['actual', 'prox', 'prox', 'prox'])
    expect(created.flatMap((p) => p.milestones).every((m) => !m.done && m.fecha === null)).toBe(
      true
    )
  })

  it('lets the client read its own route, and only its own', async () => {
    expect(await route('cliente')).toHaveLength(4)
    expect(await call('cliente', '/api/phases')).toHaveLength(4)
    await expect(route('otroCliente')).rejects.toMatchObject({ statusCode: 403 })
    expect(await route('otroCliente', otherClienteId)).toEqual([])
  })

  it('lets every team role read a route', async () => {
    for (const role of ['desarrollo', 'produccion', 'ventas'] as const)
      expect(await route(role)).toHaveLength(4)
  })

  it('refuses anyone without a session', async () => {
    await expect($fetch(`/api/phases?clienteId=${clienteId}`)).rejects.toMatchObject({
      statusCode: 401,
    })
  })

  it('refuses every change from a client, Producción and Ventas', async () => {
    const [first] = await route()
    const milestone = first!.milestones[0]!
    for (const who of ['cliente', 'otroCliente', 'produccion', 'ventas'] as const) {
      const attempts: [url: string, method: string, body?: object][] = [
        ['/api/phases', 'POST', { clienteId, phases: [{ nombre: 'Intrusa' }] }],
        [`/api/phases/${first!.id}`, 'PATCH', { estado: 'hecha' }],
        [`/api/phases/${first!.id}`, 'DELETE'],
        [`/api/phases/${first!.id}/milestones`, 'POST', { nombre: 'Intruso' }],
        [`/api/milestones/${milestone.id}`, 'PATCH', { done: true }],
        [`/api/milestones/${milestone.id}`, 'DELETE'],
      ]
      for (const [url, method, body] of attempts)
        await expect(call(who, url, method, body), `${who} ${method} ${url}`).rejects.toMatchObject(
          { statusCode: 403 }
        )
    }
    const after = await route()
    expect(after).toHaveLength(4)
    expect(states(after)).toEqual(['actual', 'prox', 'prox', 'prox'])
    expect(after[0]!.milestones).toHaveLength(3)
    expect(after[0]!.milestones[0]!.done).toBe(false)
  })

  it('ticks and dates a milestone (Desarrollo), and the client sees the progress', async () => {
    const [first] = await route()
    const [m0, m1] = first!.milestones
    await call('desarrollo', `/api/milestones/${m0!.id}`, 'PATCH', { done: true })
    const after = await call('desarrollo', `/api/milestones/${m1!.id}`, 'PATCH', {
      fecha: '2027-01-15',
    })
    expect(after[0]!.milestones.map((m) => [m.done, m.fecha])).toEqual([
      [true, null],
      [false, '2027-01-15'],
      [false, null],
    ])
    // 1 of 7 milestones.
    expect(routeProgress(await route('cliente'))).toBe(14)
    expect(nextMilestone(await route('cliente'))).toMatchObject({
      nombre: 'Sesión de diagnóstico',
      fecha: '2027-01-15',
    })
  })

  it('clears a date with null and rejects one that is not a date', async () => {
    const [first] = await route()
    const m1 = first!.milestones[1]!
    await expect(
      call('direccion', `/api/milestones/${m1.id}`, 'PATCH', { fecha: '15/01/2027' })
    ).rejects.toMatchObject({ statusCode: 422 })
    const cleared = await call('direccion', `/api/milestones/${m1.id}`, 'PATCH', { fecha: null })
    expect(cleared[0]!.milestones[1]!.fecha).toBeNull()
  })

  it('moves the project: earlier phases finished, later ones ahead', async () => {
    const before = await route()
    const moved = await call('direccion', `/api/phases/${before[2]!.id}`, 'PATCH', {
      estado: 'actual',
    })
    expect(states(moved)).toEqual(['hecha', 'hecha', 'actual', 'prox'])
    // Phases 1 and 2 finished: their 3 + 2 milestones count, of 7.
    expect(routeProgress(moved)).toBe(71)

    const back = await call('direccion', `/api/phases/${before[1]!.id}`, 'PATCH', {
      estado: 'actual',
    })
    expect(states(back)).toEqual(['hecha', 'actual', 'prox', 'prox'])
  })

  it('completing a phase makes the next one current; the last one finishes the route', async () => {
    const before = await route()
    const next = await call('direccion', `/api/phases/${before[1]!.id}`, 'PATCH', {
      estado: 'hecha',
    })
    expect(states(next)).toEqual(['hecha', 'hecha', 'actual', 'prox'])
    const done = await call('direccion', `/api/phases/${before[3]!.id}`, 'PATCH', {
      estado: 'hecha',
    })
    expect(states(done)).toEqual(['hecha', 'hecha', 'hecha', 'hecha'])
    expect(routeProgress(done)).toBe(100)
  })

  it('a phase added to a finished route becomes the current one', async () => {
    const added = await call('direccion', '/api/phases', 'POST', {
      clienteId,
      phases: [{ nombre: 'Seguimiento', hitos: ['Revisión trimestral'] }],
    })
    expect(states(added)).toEqual(['hecha', 'hecha', 'hecha', 'hecha', 'actual'])
    expect(added[4]!.milestones.map((m) => m.nombre)).toEqual(['Revisión trimestral'])
  })

  it('renames a phase; adds, renames and removes a milestone', async () => {
    const before = await route()
    const last = before[4]!
    const renamed = await call('desarrollo', `/api/phases/${last.id}`, 'PATCH', {
      nombre: '  Acompañamiento ',
    })
    expect(renamed[4]!.nombre).toBe('Acompañamiento')
    expect(states(renamed)).toEqual(states(before))

    const withNew = await call('desarrollo', `/api/phases/${last.id}/milestones`, 'POST', {
      nombre: 'Cierre anual',
      fecha: '2027-12-01',
    })
    expect(withNew[4]!.milestones.map((m) => [m.nombre, m.fecha])).toEqual([
      ['Revisión trimestral', null],
      ['Cierre anual', '2027-12-01'],
    ])
    const created = withNew[4]!.milestones[1]!
    const edited = await call('desarrollo', `/api/milestones/${created.id}`, 'PATCH', {
      nombre: 'Cierre del año',
    })
    expect(edited[4]!.milestones[1]!.nombre).toBe('Cierre del año')
    const removed = await call('desarrollo', `/api/milestones/${created.id}`, 'DELETE')
    expect(removed[4]!.milestones.map((m) => m.nombre)).toEqual(['Revisión trimestral'])
  })

  it('removing the current phase leaves a consistent route', async () => {
    const before = await route()
    const after = await call('direccion', `/api/phases/${before[4]!.id}`, 'DELETE')
    expect(states(after)).toEqual(['hecha', 'hecha', 'hecha', 'hecha'])

    const reopened = await call('direccion', `/api/phases/${after[0]!.id}`, 'PATCH', {
      estado: 'actual',
    })
    const withoutFirst = await call('direccion', `/api/phases/${reopened[0]!.id}`, 'DELETE')
    expect(states(withoutFirst)).toEqual(['actual', 'prox', 'prox'])
    expect(withoutFirst.map((p) => p.nombre)).toEqual(['Estrategia', 'Ejecución', 'Resultados'])
  })

  it('rejects bad input and unknown ids', async () => {
    const [first] = await route()
    const bad: [string, string, object | undefined, number][] = [
      ['/api/phases', 'POST', { clienteId, phases: [] }, 422],
      ['/api/phases', 'POST', { clienteId, phases: [{ nombre: '   ' }] }, 422],
      ['/api/phases', 'POST', { clienteId: randomUUID(), phases: [{ nombre: 'X' }] }, 404],
      [`/api/phases/${first!.id}`, 'PATCH', {}, 422],
      [`/api/phases/${first!.id}`, 'PATCH', { estado: 'prox' }, 422],
      [`/api/phases/${randomUUID()}`, 'PATCH', { nombre: 'X' }, 404],
      ['/api/phases/not-a-uuid', 'PATCH', { nombre: 'X' }, 400],
      [`/api/phases/${randomUUID()}`, 'DELETE', undefined, 404],
      [`/api/phases/${randomUUID()}/milestones`, 'POST', { nombre: 'X' }, 404],
      [`/api/phases/${first!.id}/milestones`, 'POST', { nombre: '' }, 422],
      [`/api/milestones/${randomUUID()}`, 'PATCH', { done: true }, 404],
      [`/api/milestones/${first!.milestones[0]!.id}`, 'PATCH', {}, 422],
      [`/api/milestones/${randomUUID()}`, 'DELETE', undefined, 404],
    ]
    for (const [url, method, body, status] of bad)
      await expect(call('direccion', url, method, body), `${method} ${url}`).rejects.toMatchObject({
        statusCode: status,
      })
  })

  it('tells the client when its project reaches a station or completes a milestone', async () => {
    type Row = { eventType: string; payload: { nombre?: string } }
    const feed = await call<Row[]>('cliente', '/api/activity/cliente')
    const reached = feed.filter((r) => r.eventType === 'phase.reached').map((r) => r.payload.nombre)
    // Newest first: the reopened first phase, then the moves made above.
    expect(reached).toContain('Ejecución')
    expect(reached).toContain('Diagnóstico')
    expect(
      feed.filter((r) => r.eventType === 'milestone.completed').map((r) => r.payload.nombre)
    ).toEqual(['Brief del negocio'])
    // The other client's feed has none of it.
    const other = await call<Row[]>('otroCliente', '/api/activity/cliente')
    expect(other.filter((r) => r.eventType.startsWith('phase.'))).toEqual([])
  })

  it("the team's client list reports progress by milestones, by tasks without a route", async () => {
    type Row = { id: string; progreso: number; puntos: number; nivel: string }
    const list = await call<Row[]>('direccion', '/api/clientes')
    const mine = await route()
    expect(list.find((c) => c.id === clienteId)!.progreso).toBe(routeProgress(mine))
    expect(list.find((c) => c.id === otherClienteId)).toMatchObject({
      progreso: 0,
      puntos: 0,
      nivel: 'anden',
    })

    await call('direccion', '/api/tasks', 'POST', {
      clienteId: otherClienteId,
      owner: 'cliente',
      title: 'Sube tu logo',
      reason: 'Para preparar las piezas con tu marca.',
      points: 120,
    })
    const tasks = await call<{ id: string; reason: string | null }[]>('otroCliente', '/api/tasks')
    expect(tasks.map((t) => t.reason)).toEqual(['Para preparar las piezas con tu marca.'])
    await call('direccion', `/api/tasks/${tasks[0]!.id}`, 'PATCH', { status: 'done' })
    const again = await call<Row[]>('direccion', '/api/clientes')
    // Completing its own task earns the client that task's points, and the level they reach.
    expect(again.find((c) => c.id === otherClienteId)).toMatchObject({
      progreso: 100,
      puntos: 120,
      nivel: 'primeraEstacion',
    })
  })

  describe('approvals tied to a deliverable', () => {
    const file = (values: Partial<typeof documents.$inferInsert> & { clienteId: string }) =>
      fx.db
        .insert(documents)
        .values({
          direction: 'team_upload',
          category: 'entregables',
          fileName: 'propuesta.pdf',
          bucketPath: `${values.clienteId}/team_upload/entregables/${randomUUID()}-propuesta.pdf`,
          status: 'uploaded',
          visibleToClient: true,
          ...values,
        })
        .returning()
        .then(([row]) => row!)

    it('links an approval to a file shared with that client', async () => {
      const doc = await file({ clienteId })
      const created = await call<{ id: string; documentId: string | null }>(
        'direccion',
        '/api/approvals',
        'POST',
        { clienteId, title: 'Propuesta', documentId: doc.id }
      )
      expect(created.documentId).toBe(doc.id)
      const seen = await call<{ id: string; documentId: string | null }[]>(
        'cliente',
        '/api/approvals'
      )
      expect(seen.find((a) => a.id === created.id)!.documentId).toBe(doc.id)
    })

    it("refuses another client's file, a team-only file and an unknown file", async () => {
      const foreign = await file({ clienteId: otherClienteId })
      const hidden = await file({ clienteId, visibleToClient: false })
      for (const documentId of [foreign.id, hidden.id, randomUUID()])
        await expect(
          call('direccion', '/api/approvals', 'POST', { clienteId, title: 'X', documentId })
        ).rejects.toMatchObject({ statusCode: 400 })
    })
  })
})
