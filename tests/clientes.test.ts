import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { createBrowserClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { useDatabase } from '../server/database'
import { clientes, profiles } from '../server/database/schema'

/**
 * `@supabase/supabase-js` always constructs a Realtime client, which needs a
 * WebSocket constructor — absent under Vitest's Node environment. Neither
 * test client here ever opens a channel, so a dummy transport is enough to
 * skip `WebSocketFactory`'s throw without pulling in a real implementation.
 */
const noRealtimeSocket = { realtime: { transport: class {} as unknown as typeof WebSocket } }

/**
 * `POST /api/clientes` is `requireEquipo`-gated, so this is the project's
 * first e2e test to exercise an authenticated route through `$fetch` — no
 * existing test signs in a real session. `signInCookie` drives the real
 * Supabase Auth flow (`createBrowserClient`, same package `@nuxtjs/supabase`
 * uses server-side) and captures whatever cookie it writes, rather than
 * hand-replicating `@supabase/ssr`'s cookie encoding.
 */
async function signInCookie(email: string, password: string): Promise<string> {
  const jar = new Map<string, string>()
  const client = createBrowserClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
    isSingleton: false,
    cookies: {
      getAll: () => [...jar.entries()].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const c of cookies) jar.set(c.name, c.value)
      },
    },
    ...noRealtimeSocket,
  })
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw error
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ')
}

describe('POST /api/clientes', async () => {
  await setup({ server: true })

  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
    ...noRealtimeSocket,
  })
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
    await db.insert(profiles).values({ id: equipoUserId, role: 'equipo', clienteId: null })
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
