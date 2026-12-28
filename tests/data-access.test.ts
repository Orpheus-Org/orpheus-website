import type { SupabaseClient } from '@supabase/supabase-js'
import { eq, sql } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { anonClient, testFixtures, userClient } from './helpers/session'
import { documents, profiles } from '../server/database/schema'

/**
 * The publishable key and every signed-in user's token ship to the browser, so
 * anything Supabase itself answers for them is reachable without `/api` — the
 * role/visibility checks in `server/api` only hold if the database and the
 * `client-files` bucket refuse direct access on their own. These tests talk to
 * Supabase directly (PostgREST + Storage), never through the Nuxt server.
 *
 * Needs the migrations and `server/database/storage-setup.sql` applied.
 */
/** Tables the fixtures below always leave at least one row in — an empty result from
 * these means access was refused, not that there was nothing to read. */
const POPULATED_TABLES = ['clientes', 'profiles', 'documents']

describe('direct Supabase access', () => {
  const fx = testFixtures()
  const bucket = () => fx.admin.storage.from('client-files')
  let clienteA: string
  let clienteB: string
  let clientA: SupabaseClient
  let teamMember: SupabaseClient
  let clienteAUserId: string
  let visiblePath: string
  let hiddenPath: string
  let unregisteredPath: string
  let otherClientPath: string
  const seededPaths: string[] = []

  async function seedObject(path: string) {
    const { error } = await bucket().upload(path, Buffer.from('fixture'), {
      contentType: 'text/plain',
    })
    if (error) throw error
    seededPaths.push(path)
  }

  beforeAll(async () => {
    clienteA = await fx.cliente('Cliente A')
    clienteB = await fx.cliente('Cliente B')
    const a = await fx.user('cliente', clienteA)
    const team = await fx.user('equipo')
    clienteAUserId = a.id
    clientA = await userClient(a.email)
    teamMember = await userClient(team.email)

    visiblePath = `${clienteA}/team_upload/marca/logo.txt`
    hiddenPath = `${clienteA}/team_upload/docs/costos-internos.txt`
    unregisteredPath = `${clienteA}/team_upload/docs/sin-registro.txt`
    otherClientPath = `${clienteB}/team_upload/marca/logo.txt`
    for (const path of [visiblePath, hiddenPath, unregisteredPath, otherClientPath])
      await seedObject(path)

    const row = (clienteId: string, bucketPath: string, visibleToClient: boolean) => ({
      clienteId,
      direction: 'team_upload' as const,
      category: 'marca',
      bucketPath,
      fileName: bucketPath.split('/').pop()!,
      mimeType: 'text/plain',
      sizeBytes: 7,
      visibleToClient,
    })
    await fx.db
      .insert(documents)
      .values([
        row(clienteA, visiblePath, true),
        row(clienteA, hiddenPath, false),
        row(clienteB, otherClientPath, true),
      ])
  })

  afterAll(async () => {
    if (seededPaths.length) await bucket().remove(seededPaths)
    await fx.cleanup()
  })

  describe('tables', () => {
    it('every table in the public schema has row-level security on', async () => {
      const rows = await fx.db.execute<{ relname: string }>(sql`
        select c.relname from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
      `)
      expect([...rows].map((row) => row.relname)).toEqual([])
    })

    it.each(POPULATED_TABLES)('%s is not readable with only the publishable key', async (table) => {
      const { data } = await anonClient().from(table).select('*').limit(1)
      expect(data ?? []).toEqual([])
    })

    it.each(POPULATED_TABLES)('%s is not readable by a signed-in client', async (table) => {
      const { data } = await clientA.from(table).select('*').limit(1)
      expect(data ?? []).toEqual([])
    })

    it('a client cannot promote its own profile to equipo', async () => {
      await clientA.from('profiles').update({ role: 'equipo' }).eq('id', clienteAUserId)
      const [profile] = await fx.db.select().from(profiles).where(eq(profiles.id, clienteAUserId))
      expect(profile?.role).toBe('cliente')
    })

    it('a visitor cannot insert rows', async () => {
      const { error } = await anonClient()
        .from('tasks')
        .insert({ cliente_id: clienteA, owner: 'cliente', title: 'inyectada' })
      expect(error).not.toBeNull()
    })
  })

  describe('client-files bucket', () => {
    const sign = (client: SupabaseClient, path: string) =>
      client.storage.from('client-files').createSignedUrl(path, 60)

    it('a client opens a file shared with it', async () => {
      const { data, error } = await sign(clientA, visiblePath)
      expect(error).toBeNull()
      expect(data?.signedUrl).toContain('/object/sign/client-files/')
    })

    it('a client cannot open a team-only file even knowing its path', async () => {
      const { data, error } = await sign(clientA, hiddenPath)
      expect(error).not.toBeNull()
      expect(data?.signedUrl).toBeUndefined()
    })

    it('a client cannot open a file that has no documents row', async () => {
      const { error } = await sign(clientA, unregisteredPath)
      expect(error).not.toBeNull()
    })

    it("a client cannot open another client's file", async () => {
      const { error } = await sign(clientA, otherClientPath)
      expect(error).not.toBeNull()
    })

    it('a client cannot download a team-only file directly', async () => {
      const { data } = await clientA.storage.from('client-files').download(hiddenPath)
      expect(data).toBeNull()
    })

    it('a client uploads only into its own client_upload folder', async () => {
      const files = clientA.storage.from('client-files')
      const own = `${clienteA}/client_upload/fotos/${Date.now()}-foto.txt`
      const ok = await files.upload(own, Buffer.from('foto'), { contentType: 'text/plain' })
      expect(ok.error).toBeNull()
      seededPaths.push(own)

      const asTeam = await files.upload(
        `${clienteA}/team_upload/marca/falso-entregable.txt`,
        Buffer.from('x'),
        { contentType: 'text/plain' }
      )
      expect(asTeam.error).not.toBeNull()

      const elsewhere = await files.upload(
        `${clienteB}/client_upload/fotos/intruso.txt`,
        Buffer.from('x'),
        { contentType: 'text/plain' }
      )
      expect(elsewhere.error).not.toBeNull()
    })

    it('a client cannot overwrite or delete a deliverable', async () => {
      const files = clientA.storage.from('client-files')
      const overwrite = await files.update(visiblePath, Buffer.from('alterado'), {
        contentType: 'text/plain',
      })
      expect(overwrite.error).not.toBeNull()

      await files.remove([visiblePath])
      const { data } = await bucket().download(visiblePath)
      expect(await data?.text()).toBe('fixture')
    })

    it('a team member opens any file, including team-only ones', async () => {
      for (const path of [visiblePath, hiddenPath, otherClientPath]) {
        const { error } = await sign(teamMember, path)
        expect(error).toBeNull()
      }
    })

    it('a team member uploads a deliverable', async () => {
      const path = `${clienteA}/team_upload/entregables/${Date.now()}-reporte.txt`
      const { error } = await teamMember.storage
        .from('client-files')
        .upload(path, Buffer.from('reporte'), { contentType: 'text/plain' })
      expect(error).toBeNull()
      seededPaths.push(path)
    })

    it('a visitor with only the publishable key reads nothing', async () => {
      const { error } = await sign(anonClient(), visiblePath)
      expect(error).not.toBeNull()
    })
  })
})
