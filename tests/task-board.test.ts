import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import type { TeamRole } from '../app/config/workspaceNav'
import {
  type BoardTask,
  boardStatus,
  EMPTY_FILTER,
  isOverdue,
  matchesFilter,
} from '../app/utils/taskBoard'
import { approvals, tasks, teamMembers } from '../server/database/schema'

const task = (over: Partial<BoardTask> = {}): BoardTask => ({
  id: randomUUID(),
  clienteId: randomUUID(),
  owner: 'equipo',
  title: 'Editar reels',
  detail: null,
  dueDate: null,
  linea: null,
  assignedTo: null,
  status: 'todo',
  priority: 'medium',
  internalOnly: false,
  ...over,
})

describe('task board — rules', () => {
  const TODAY = '2026-12-27'
  const ctx = { me: 'me', today: TODAY }

  it("shows a client's task as with the client until it is done", () => {
    expect(boardStatus(task({ owner: 'cliente', status: 'todo' }))).toBe('waiting_on_client')
    expect(boardStatus(task({ owner: 'cliente', status: 'in_progress' }))).toBe('waiting_on_client')
    expect(boardStatus(task({ owner: 'cliente', status: 'done' }))).toBe('done')
    expect(boardStatus(task({ status: 'blocked' }))).toBe('blocked')
  })

  it('counts a task late only when it is open and due before today', () => {
    expect(isOverdue(task({ dueDate: '2026-12-26T00:00:00.000Z' }), TODAY)).toBe(true)
    expect(isOverdue(task({ dueDate: '2026-12-27T00:00:00.000Z' }), TODAY)).toBe(false)
    expect(isOverdue(task({ dueDate: '2026-12-01T00:00:00.000Z', status: 'done' }), TODAY)).toBe(
      false
    )
    expect(isOverdue(task(), TODAY)).toBe(false)
  })

  it('filters by who is responsible', () => {
    const mine = task({ assignedTo: 'me' })
    const theirs = task({ assignedTo: 'other' })
    const clients = task({ owner: 'cliente' })
    const keep = (persona: string) =>
      [mine, theirs, clients].filter((x) =>
        matchesFilter(x, 'Café', { ...EMPTY_FILTER, persona }, ctx)
      )
    expect(keep('todos')).toEqual([mine, theirs, clients])
    expect(keep('mias')).toEqual([mine])
    expect(keep('other')).toEqual([theirs])
    expect(keep('cliente')).toEqual([clients])
  })

  it('filters by state, lateness and text (task title or client name)', () => {
    const blocked = task({ status: 'blocked', title: 'Guion de foto' })
    const late = task({ dueDate: '2026-11-01T00:00:00.000Z' })
    const withClient = task({ owner: 'cliente' })
    const all = [blocked, late, withClient]
    const keep = (filter: Partial<typeof EMPTY_FILTER>, empresa = 'Café Norte') =>
      all.filter((x) => matchesFilter(x, empresa, { ...EMPTY_FILTER, ...filter }, ctx))
    expect(keep({ estado: 'blocked' })).toEqual([blocked])
    expect(keep({ estado: 'waiting_on_client' })).toEqual([withClient])
    expect(keep({ atrasadas: true })).toEqual([late])
    expect(keep({ buscar: '  GUION ' })).toEqual([blocked])
    expect(keep({ buscar: 'café' })).toEqual(all)
    expect(keep({ buscar: 'nada' })).toEqual([])
  })
})

/**
 * The board through `/api`, with a real session per role: Dirección, Desarrollo
 * and Producción work it; Ventas and clients cannot open it.
 */
describe('task board — API', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  type Who = TeamRole | 'cliente' | 'otroCliente'
  const cookies = {} as Record<Who, string>
  const ids = {} as Record<Who, string>
  let clienteId: string
  let otherClienteId: string
  const taskIds = {} as Record<'team' | 'internal' | 'client' | 'other', string>

  beforeAll(async () => {
    clienteId = await fx.cliente('Tablero Co')
    otherClienteId = await fx.cliente('Otro Tablero Co')
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const) {
      const user = await fx.user('equipo', null, role)
      ids[role] = user.id
      cookies[role] = await signInCookie(user.email)
      await fx.db
        .insert(teamMembers)
        .values({ id: user.id, corto: `T-${role}`, rol: role, color: '#D8EB47' })
    }
    for (const [who, id] of [
      ['cliente', clienteId],
      ['otroCliente', otherClienteId],
    ] as const) {
      const user = await fx.user('cliente', id)
      ids[who] = user.id
      cookies[who] = await signInCookie(user.email)
    }
    const rows = await fx.db
      .insert(tasks)
      .values([
        { clienteId, owner: 'equipo', title: 'Editar reels', assignedTo: ids.produccion },
        { clienteId, owner: 'equipo', title: 'Margen del proyecto', internalOnly: true },
        { clienteId, owner: 'cliente', title: 'Sube tu logo' },
        { clienteId: otherClienteId, owner: 'cliente', title: 'Tarea de otro cliente' },
      ])
      .returning({ id: tasks.id })
    ;[taskIds.team, taskIds.internal, taskIds.client, taskIds.other] = rows.map((r) => r.id) as [
      string,
      string,
      string,
      string,
    ]
    await fx.db.insert(approvals).values([
      { clienteId, title: 'Paleta de contenido', status: 'changes_requested', comment: 'Más rojo' },
      { clienteId: otherClienteId, title: 'Flujo de leads' },
    ])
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
  const patch = (who: Who, id: string, body: object) =>
    call<BoardTask>(who, `/api/tasks/${id}`, 'PATCH', body)
  const stored = async (id: string) =>
    (await fx.db.select().from(tasks).where(eq(tasks.id, id)))[0]!

  type Board = {
    me: string
    team: { id: string; corto: string }[]
    clientes: { id: string; empresa: string; tasks: BoardTask[] }[]
  }

  describe('GET /api/tasks/all', () => {
    it('gives the board roles every client with all its tasks, internal ones included', async () => {
      for (const role of ['direccion', 'desarrollo', 'produccion'] as const) {
        const board = await call<Board>(role, '/api/tasks/all')
        expect(board.me).toBe(ids[role])
        const mine = board.clientes.find((c) => c.id === clienteId)!
        expect(mine.tasks.map((t) => t.title).sort()).toEqual([
          'Editar reels',
          'Margen del proyecto',
          'Sube tu logo',
        ])
        expect(board.clientes.find((c) => c.id === otherClienteId)!.tasks).toHaveLength(1)
        expect(board.team.map((m) => m.id)).toEqual(
          expect.arrayContaining([ids.direccion, ids.desarrollo, ids.produccion, ids.ventas])
        )
      }
    })

    it('is closed to Ventas, to clients and to visitors', async () => {
      for (const who of ['ventas', 'cliente'] as const)
        await expect(call(who, '/api/tasks/all')).rejects.toMatchObject({ statusCode: 403 })
      await expect($fetch('/api/tasks/all')).rejects.toMatchObject({ statusCode: 401 })
    })
  })

  describe('PATCH /api/tasks/[id]', () => {
    it('lets a board role reassign, date, prioritize and hide a team task', async () => {
      const updated = await patch('produccion', taskIds.team, {
        assignedTo: ids.desarrollo,
        dueDate: '2027-01-20',
        priority: 'high',
        internalOnly: true,
        status: 'in_review',
      })
      expect(updated).toMatchObject({
        assignedTo: ids.desarrollo,
        priority: 'high',
        internalOnly: true,
        status: 'in_review',
      })
      expect(updated.dueDate!.slice(0, 10)).toBe('2027-01-20')

      const cleared = await patch('direccion', taskIds.team, {
        assignedTo: null,
        dueDate: null,
        internalOnly: false,
      })
      expect(cleared).toMatchObject({ assignedTo: null, dueDate: null, internalOnly: false })
    })

    it('only assigns a task to a team member', async () => {
      for (const assignedTo of [ids.cliente, randomUUID()])
        await expect(patch('direccion', taskIds.team, { assignedTo })).rejects.toMatchObject({
          statusCode: 400,
        })
      expect((await stored(taskIds.team)).assignedTo).toBeNull()
    })

    it('lets Ventas change a status but nothing else on the board', async () => {
      expect((await patch('ventas', taskIds.team, { status: 'in_progress' })).status).toBe(
        'in_progress'
      )
      for (const body of [
        { priority: 'low' },
        { assignedTo: ids.ventas },
        { dueDate: '2027-02-02' },
        { internalOnly: true },
      ])
        await expect(patch('ventas', taskIds.team, body)).rejects.toMatchObject({ statusCode: 403 })
      expect(await stored(taskIds.team)).toMatchObject({ priority: 'high', internalOnly: false })
    })

    it("keeps a client's task to done / not done and a due date", async () => {
      const dated = await patch('desarrollo', taskIds.client, { dueDate: '2027-01-05' })
      expect(dated.dueDate!.slice(0, 10)).toBe('2027-01-05')
      for (const body of [
        { status: 'blocked' },
        { priority: 'high' },
        { assignedTo: ids.desarrollo },
        { internalOnly: true },
      ])
        await expect(patch('desarrollo', taskIds.client, body)).rejects.toMatchObject({
          statusCode: 400,
        })
    })

    it('lets a client mark its own task done and reopen it, and nothing more', async () => {
      expect((await patch('cliente', taskIds.client, { status: 'done' })).status).toBe('done')
      expect((await patch('cliente', taskIds.client, { status: 'todo' })).status).toBe('todo')
      for (const body of [
        { status: 'in_progress' },
        { dueDate: '2028-01-01' },
        { status: 'done', dueDate: '2028-01-01' },
        { priority: 'low' },
      ])
        await expect(patch('cliente', taskIds.client, body)).rejects.toMatchObject({
          statusCode: 403,
        })
      expect((await stored(taskIds.client)).dueDate!.toISOString().slice(0, 10)).toBe('2027-01-05')
    })

    it("refuses a client changing the team's tasks or another client's", async () => {
      await expect(patch('cliente', taskIds.team, { status: 'done' })).rejects.toMatchObject({
        statusCode: 403,
      })
      // An internal task must look like it does not exist.
      await expect(patch('cliente', taskIds.internal, { status: 'done' })).rejects.toMatchObject({
        statusCode: 404,
      })
      await expect(patch('cliente', taskIds.other, { status: 'done' })).rejects.toMatchObject({
        statusCode: 403,
      })
      expect((await stored(taskIds.team)).status).toBe('in_progress')
      expect((await stored(taskIds.internal)).status).toBe('todo')
      expect((await stored(taskIds.other)).status).toBe('todo')
    })

    it('rejects an empty change, a bad id and an unknown task', async () => {
      await expect(patch('direccion', taskIds.team, {})).rejects.toMatchObject({ statusCode: 422 })
      await expect(patch('direccion', 'not-a-uuid', { status: 'done' })).rejects.toMatchObject({
        statusCode: 400,
      })
      await expect(patch('direccion', randomUUID(), { status: 'done' })).rejects.toMatchObject({
        statusCode: 404,
      })
    })
  })

  describe('GET /api/approvals/all', () => {
    type Row = { empresa: string; title: string; status: string; comment: string | null }

    it("lists every client's approvals for the board roles", async () => {
      for (const role of ['direccion', 'desarrollo', 'produccion'] as const) {
        const rows = (await call<Row[]>(role, '/api/approvals/all')).filter((r) =>
          ['Tablero Co', 'Otro Tablero Co'].includes(r.empresa)
        )
        expect(rows).toHaveLength(2)
        expect(rows.find((r) => r.empresa === 'Tablero Co')).toMatchObject({
          title: 'Paleta de contenido',
          status: 'changes_requested',
          comment: 'Más rojo',
        })
      }
    })

    it('is closed to Ventas, to clients and to visitors', async () => {
      for (const who of ['ventas', 'cliente'] as const)
        await expect(call(who, '/api/approvals/all')).rejects.toMatchObject({ statusCode: 403 })
      await expect($fetch('/api/approvals/all')).rejects.toMatchObject({ statusCode: 401 })
    })
  })
})
