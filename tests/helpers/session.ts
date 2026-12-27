import { randomUUID } from 'node:crypto'

import { createBrowserClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { eq } from 'drizzle-orm'

import type { TeamRole } from '../../app/config/workspaceNav'
import { useDatabase } from '../../server/database'
import { clientes, profiles } from '../../server/database/schema'

/**
 * `@supabase/supabase-js` always constructs a Realtime client, which needs a
 * WebSocket constructor — absent under Vitest's Node environment. No test
 * client ever opens a channel, so a dummy transport is enough to skip
 * `WebSocketFactory`'s throw without pulling in a real implementation.
 */
export const noRealtimeSocket = {
  realtime: { transport: class {} as unknown as typeof WebSocket },
}

export const TEST_PASSWORD = 'TestPassword123!'

/** Service-role client — creates/deletes auth users and seeds Storage objects. */
export function adminClient(): SupabaseClient {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
    ...noRealtimeSocket,
  })
}

/** What any visitor's browser holds: the publishable key and no session. */
export function anonClient(): SupabaseClient {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
    ...noRealtimeSocket,
  })
}

/** A signed-in browser-side client, for probing Supabase directly (REST/Storage)
 * the way a logged-in user's own browser could, without going through `/api`. */
export async function userClient(email: string, password = TEST_PASSWORD): Promise<SupabaseClient> {
  const client = anonClient()
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw error
  return client
}

/**
 * Session cookie for authenticated `$fetch` calls against `/api`. Drives the
 * real Supabase Auth flow (`createBrowserClient`, same package `@nuxtjs/supabase`
 * uses server-side) and captures whatever cookie it writes, rather than
 * hand-replicating `@supabase/ssr`'s cookie encoding.
 */
export async function signInCookie(email: string, password = TEST_PASSWORD): Promise<string> {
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

/**
 * Throwaway clientes/users for one test file. `cleanup()` removes everything it
 * created (deleting a `clientes` row cascades to its tasks/documents/approvals).
 */
export function testFixtures() {
  const admin = adminClient()
  const db = useDatabase()
  const userIds: string[] = []
  const clienteIds: string[] = []

  return {
    admin,
    db,
    async cliente(empresa = 'Fixture Co'): Promise<string> {
      const id = randomUUID()
      await db.insert(clientes).values({
        id,
        empresa,
        contacto: 'Contacto Fixture',
        correo: `fixture-${id}@example.com`,
        iniciales: 'FX',
        tipo: 'marketing',
        linea: 1,
      })
      clienteIds.push(id)
      return id
    },
    /** A team user is `direccion` (can do everything) unless `teamRole` says otherwise. */
    async user(
      role: 'cliente' | 'equipo',
      clienteId: string | null = null,
      teamRole: TeamRole = 'direccion'
    ): Promise<{ id: string; email: string }> {
      const email = `${role}-test-${randomUUID()}@example.com`
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: TEST_PASSWORD,
        email_confirm: true,
      })
      if (error) throw error
      userIds.push(data.user.id)
      await db.insert(profiles).values({
        id: data.user.id,
        role,
        clienteId,
        teamRole: role === 'equipo' ? teamRole : null,
      })
      return { id: data.user.id, email }
    },
    /** Registers an account or client the API created, so `cleanup()` removes it. */
    track(created: { userId?: string; clienteId?: string }) {
      if (created.userId) userIds.push(created.userId)
      if (created.clienteId) clienteIds.push(created.clienteId)
    },
    async cleanup() {
      for (const id of userIds) {
        await db.delete(profiles).where(eq(profiles.id, id))
        await admin.auth.admin.deleteUser(id)
      }
      for (const id of clienteIds) await db.delete(clientes).where(eq(clientes.id, id))
    },
  }
}
