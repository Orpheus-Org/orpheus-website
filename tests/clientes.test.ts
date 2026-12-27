import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { useDatabase } from '../server/database'
import { adminClient, signInCookie } from './helpers/session'
import { clientes, profiles } from '../server/database/schema'

/**
 * `POST /api/clientes` is gated to the team roles that manage projects — exercised through `$fetch` with a
 * real Supabase Auth session cookie (see `signInCookie` in ./helpers/session).
 */
describe('POST /api/clientes', async () => {
  await setup({ server: true })

  const admin = adminClient()
  const db = useDatabase()
  const equipoEmail = `equipo-test-${randomUUID()}@example.com`
  const equipoPassword = 'TestPassword123!'
  let equipoUserId: string
  let createdClienteId: string | undefined
  let invitedUserId: string | undefined

  beforeAll(async () => {
    const { data, error } = await admin.auth.admin.createUser({
      email: equipoEmail,
      password: equipoPassword,
      email_confirm: true,
    })
    if (error) throw error
    equipoUserId = data.user.id
    await db.insert(profiles).values({
      id: equipoUserId,
      role: 'equipo',
      clienteId: null,
      teamRole: 'direccion',
    })
  })

  afterAll(async () => {
    if (invitedUserId) {
      await db.delete(profiles).where(eq(profiles.id, invitedUserId))
      await admin.auth.admin.deleteUser(invitedUserId)
    }
    if (createdClienteId) await db.delete(clientes).where(eq(clientes.id, createdClienteId))
    await db.delete(profiles).where(eq(profiles.id, equipoUserId))
    await admin.auth.admin.deleteUser(equipoUserId)
  })

  it('creates a client and invites the contact via Supabase Auth', async () => {
    const cookie = await signInCookie(equipoEmail, equipoPassword)
    const correo = `new-client-${randomUUID()}@example.com`

    const response = await $fetch('/api/clientes', {
      method: 'POST',
      headers: { Cookie: cookie },
      body: {
        empresa: 'Nuevo Cliente SA',
        contacto: 'Contacto Nuevo',
        correo,
        iniciales: 'NC',
        tipo: 'marketing',
        linea: 1,
      },
    })

    expect(response).toMatchObject({
      data: { inviteSent: true, cliente: { empresa: 'Nuevo Cliente SA', correo } },
    })
    const data = (response as { data: { cliente: { id: string } } }).data
    createdClienteId = data.cliente.id

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.clienteId, createdClienteId))
    expect(profile).toMatchObject({ role: 'cliente', clienteId: createdClienteId })
    invitedUserId = profile!.id
  })

  it('rejects the request from a cliente-role session', async () => {
    const clienteContactPassword = 'TestPassword123!'
    const clienteContactEmail = `cliente-test-${randomUUID()}@example.com`
    const { data, error } = await admin.auth.admin.createUser({
      email: clienteContactEmail,
      password: clienteContactPassword,
      email_confirm: true,
    })
    if (error) throw error
    await db.insert(profiles).values({ id: data.user.id, role: 'cliente', clienteId: null })

    try {
      const cookie = await signInCookie(clienteContactEmail, clienteContactPassword)
      await expect(
        $fetch('/api/clientes', {
          method: 'POST',
          headers: { Cookie: cookie },
          body: {
            empresa: 'No Debe Crearse',
            contacto: 'X',
            correo: `blocked-${randomUUID()}@example.com`,
            iniciales: 'XX',
            tipo: 'marketing',
            linea: 1,
          },
        })
      ).rejects.toMatchObject({ statusCode: 403 })
    } finally {
      await db.delete(profiles).where(eq(profiles.id, data.user.id))
      await admin.auth.admin.deleteUser(data.user.id)
    }
  })
})
