import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import type { TeamRole } from '../app/config/workspaceNav'
import { clientes, profiles, teamMembers } from '../server/database/schema'

/**
 * Team roles and per-client modules: who may choose a client's modules, create
 * clients, and invite or re-role team members. Every case goes through `/api`
 * with a real session for that role.
 */
describe('team roles and client modules', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  const cookies = {} as Record<TeamRole | 'cliente', string>
  const ids = {} as Record<TeamRole | 'cliente', string>
  let clienteId: string

  beforeAll(async () => {
    clienteId = await fx.cliente('Módulos Co')
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const) {
      const user = await fx.user('equipo', null, role)
      ids[role] = user.id
      cookies[role] = await signInCookie(user.email)
    }
    const client = await fx.user('cliente', clienteId)
    ids.cliente = client.id
    cookies.cliente = await signInCookie(client.email)
  })

  afterAll(() => fx.cleanup())

  const call = (who: TeamRole | 'cliente', url: string, method = 'GET', body?: object) =>
    $fetch<{ data: Record<string, unknown> }>(url, {
      method: method as 'GET',
      headers: { Cookie: cookies[who] },
      body,
    })

  describe('GET /api/me', () => {
    it('tells a team member their team role', async () => {
      expect((await call('produccion', '/api/me')).data).toMatchObject({
        role: 'equipo',
        teamRole: 'produccion',
      })
    })

    it('gives a client no team role', async () => {
      expect((await call('cliente', '/api/me')).data).toMatchObject({
        role: 'cliente',
        teamRole: null,
      })
    })
  })

  describe('PATCH /api/clientes/[id] (modules)', () => {
    const url = () => `/api/clientes/${clienteId}`

    it('lets dirección and desarrollo choose a client’s modules', async () => {
      const res = await call('direccion', url(), 'PATCH', { modulos: ['pruebas', 'campanas'] })
      // Stored in catalog order, whatever order was sent.
      expect(res.data.modulos).toEqual(['campanas', 'pruebas'])

      const res2 = await call('desarrollo', url(), 'PATCH', { modulos: ['flujos', 'flujos'] })
      expect(res2.data.modulos).toEqual(['flujos'])
    })

    it('shows the client its own modules', async () => {
      await call('direccion', url(), 'PATCH', { modulos: ['documentacion'] })
      expect((await call('cliente', url())).data.modulos).toEqual(['documentacion'])
    })

    it('refuses producción, ventas and the client itself', async () => {
      for (const who of ['produccion', 'ventas', 'cliente'] as const)
        await expect(call(who, url(), 'PATCH', { modulos: [] })).rejects.toMatchObject({
          statusCode: 403,
        })
      const [row] = await fx.db.select().from(clientes).where(eq(clientes.id, clienteId))
      expect(row!.modulos).toEqual(['documentacion'])
    })

    it('rejects a module that does not exist', async () => {
      await expect(
        call('direccion', url(), 'PATCH', { modulos: ['cobranza'] })
      ).rejects.toMatchObject({ statusCode: 422 })
    })

    it('answers 404 for a client that does not exist', async () => {
      await expect(
        call('direccion', `/api/clientes/${randomUUID()}`, 'PATCH', { modulos: [] })
      ).rejects.toMatchObject({ statusCode: 404 })
    })
  })

  describe('POST /api/clientes', () => {
    const body = () => ({
      empresa: 'Cliente Con Módulos',
      contacto: 'Contacto Nuevo',
      correo: `new-client-${randomUUID()}@example.com`,
      iniciales: 'CM',
      tipo: 'automatizacion',
      linea: 4,
      modulos: ['flujos', 'pruebas'],
    })

    it('refuses producción and ventas', async () => {
      for (const who of ['produccion', 'ventas'] as const)
        await expect(call(who, '/api/clientes', 'POST', body())).rejects.toMatchObject({
          statusCode: 403,
        })
    })

    it('creates the client with the modules chosen', async () => {
      const res = await call('desarrollo', '/api/clientes', 'POST', body())
      const cliente = res.data.cliente as { id: string; modulos: string[] }
      const [invited] = await fx.db
        .select()
        .from(profiles)
        .where(eq(profiles.clienteId, cliente.id))
      fx.track({ clienteId: cliente.id, userId: invited?.id })
      expect(cliente.modulos).toEqual(['flujos', 'pruebas'])
    })
  })

  describe('team members', () => {
    const invite = (correo: string, teamRole: TeamRole = 'produccion') => ({
      correo,
      corto: 'Persona Nueva',
      rol: 'Edición y contenido',
      teamRole,
    })

    it('lets only dirección invite a team member', async () => {
      for (const who of ['desarrollo', 'produccion', 'ventas', 'cliente'] as const)
        await expect(
          call(who, '/api/team', 'POST', invite(`blocked-${randomUUID()}@example.com`))
        ).rejects.toMatchObject({ statusCode: 403 })
    })

    it('creates the account with its role and display card', async () => {
      const correo = `new-team-${randomUUID()}@example.com`
      const res = await call('direccion', '/api/team', 'POST', invite(correo, 'ventas'))
      const id = res.data.id as string
      fx.track({ userId: id })

      const [profile] = await fx.db.select().from(profiles).where(eq(profiles.id, id))
      expect(profile).toMatchObject({ role: 'equipo', teamRole: 'ventas', clienteId: null })
      const [card] = await fx.db.select().from(teamMembers).where(eq(teamMembers.id, id))
      expect(card).toMatchObject({ corto: 'Persona Nueva', rol: 'Edición y contenido' })

      // The same address cannot be invited twice, and trying leaves the first invite intact.
      await expect(call('direccion', '/api/team', 'POST', invite(correo))).rejects.toMatchObject({
        statusCode: 409,
      })
      const [still] = await fx.db.select().from(profiles).where(eq(profiles.id, id))
      expect(still).toMatchObject({ teamRole: 'ventas' })
    })

    it('rejects a role that does not exist', async () => {
      await expect(
        call('direccion', '/api/team', 'POST', {
          ...invite(`x-${randomUUID()}@example.com`),
          teamRole: 'admin',
        })
      ).rejects.toMatchObject({ statusCode: 422 })
    })

    it('lists the team for dirección only', async () => {
      const res = await $fetch<{
        data: { id: string; teamRole: string; correo: string; isSelf: boolean }[]
      }>('/api/team', { headers: { Cookie: cookies.direccion } })
      const me = res.data.find((m) => m.id === ids.direccion)
      expect(me).toMatchObject({ teamRole: 'direccion', isSelf: true })
      expect(res.data.filter((m) => m.isSelf)).toHaveLength(1)
      expect(me!.correo).toContain('@example.com')
      expect(res.data.some((m) => m.id === ids.cliente)).toBe(false)

      for (const who of ['desarrollo', 'cliente'] as const)
        await expect(call(who, '/api/team')).rejects.toMatchObject({ statusCode: 403 })
    })

    it('lets dirección change someone else’s role, and it takes effect', async () => {
      await call('direccion', `/api/team/${ids.ventas}`, 'PATCH', { teamRole: 'desarrollo' })
      // Formerly ventas: can now choose modules.
      const res = await call('ventas', `/api/clientes/${clienteId}`, 'PATCH', { modulos: [] })
      expect(res.data.modulos).toEqual([])
      await call('direccion', `/api/team/${ids.ventas}`, 'PATCH', { teamRole: 'ventas' })
      await expect(
        call('ventas', `/api/clientes/${clienteId}`, 'PATCH', { modulos: [] })
      ).rejects.toMatchObject({ statusCode: 403 })
    })

    it('does not let anyone change their own role or a non-director change any', async () => {
      await expect(
        call('direccion', `/api/team/${ids.direccion}`, 'PATCH', { teamRole: 'ventas' })
      ).rejects.toMatchObject({ statusCode: 403 })
      await expect(
        call('desarrollo', `/api/team/${ids.produccion}`, 'PATCH', { teamRole: 'direccion' })
      ).rejects.toMatchObject({ statusCode: 403 })
      await expect(
        call('produccion', `/api/team/${ids.produccion}`, 'PATCH', { teamRole: 'direccion' })
      ).rejects.toMatchObject({ statusCode: 403 })
    })

    it('does not turn a client into a team member', async () => {
      await expect(
        call('direccion', `/api/team/${ids.cliente}`, 'PATCH', { teamRole: 'direccion' })
      ).rejects.toMatchObject({ statusCode: 404 })
    })
  })

  describe('database rule', () => {
    it('refuses a team role on a client profile and a team profile without one', async () => {
      await expect(
        fx.db.update(profiles).set({ teamRole: 'direccion' }).where(eq(profiles.id, ids.cliente))
      ).rejects.toThrow()
      await expect(
        fx.db.update(profiles).set({ teamRole: null }).where(eq(profiles.id, ids.produccion))
      ).rejects.toThrow()
    })
  })
})
