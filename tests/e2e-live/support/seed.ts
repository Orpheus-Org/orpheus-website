import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { createClient } from '@supabase/supabase-js'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as schema from '../../../server/database/schema'
import { e2eEnv, STACK_HINT } from '../../e2e/support/env'
import {
  type AccountKey,
  E2E_ACCOUNTS,
  E2E_CLIENTE,
  E2E_CLIENTE_SALIDA,
  E2E_CONTENT,
} from '../../e2e/support/fixtures'

/**
 * Puts the Supabase test stack in the state the signed-in tests expect: the accounts of
 * `fixtures.ts` exist and can sign in, and the e2e client's portal holds exactly the
 * rows of `E2E_CONTENT`. Safe to run again and again; touches only rows with e2e ids.
 */

/* ----------------------------------------------------------------- safety guard */

function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

/** Loopback, a private range (RFC 1918), a Tailscale address (100.64/10) or a Docker alias. */
export function isLocalHost(host: string): boolean {
  const name = host.replace(/^\[|\]$/g, '').toLowerCase()
  if (!name) return false
  if (['localhost', '::1', 'host.docker.internal'].includes(name)) return true
  if (name.endsWith('.localhost')) return true
  const octets = name.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!octets) return false
  const a = Number(octets[1])
  const b = Number(octets[2])
  return (
    a === 127 ||
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  )
}

/**
 * This file creates accounts, resets passwords and deletes rows. It must never do that to
 * a hosted project, whatever the environment says, so it only talks to a database and an
 * auth server on this machine or on a private network. There is no override.
 */
export function assertLocalStack(): void {
  if (!e2eEnv.hasStack) throw new Error(`Cannot seed: ${STACK_HINT}.`)
  const targets = {
    DATABASE_URL: hostOf(e2eEnv.databaseUrl),
    SUPABASE_URL: hostOf(e2eEnv.supabaseUrl),
  }
  const remote = Object.entries(targets).filter(([, host]) => !isLocalHost(host))
  if (remote.length) {
    const where = remote
      .map(([name, host]) => `${name} points at ${host ? `"${host}"` : 'an unreadable URL'}`)
      .join(' and ')
    throw new Error(
      `Refusing to seed: ${where}. The e2e suite creates accounts and rewrites rows, so it ` +
        'only runs against a Supabase stack on this machine or on a private network.'
    )
  }
}

/* -------------------------------------------------------------------- clients */

/**
 * `@supabase/supabase-js` always builds a Realtime client, which wants a WebSocket
 * constructor. Node 20 has none and nothing here opens a channel, so an empty class is
 * enough (same trick as tests/clientes.test.ts).
 */
const noRealtimeSocket = { transport: class {} as unknown as typeof WebSocket }

function adminClient() {
  return createClient(e2eEnv.supabaseUrl, e2eEnv.supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: noRealtimeSocket,
  })
}

async function withDatabase<T>(
  run: (db: ReturnType<typeof drizzle>, client: postgres.Sql) => Promise<T>
): Promise<T> {
  const client = postgres(e2eEnv.databaseUrl, { max: 1, onnotice: () => {} })
  try {
    return await run(drizzle({ client }), client)
  } finally {
    await client.end({ timeout: 5 })
  }
}

/* ------------------------------------------------------------------- accounts */

export interface Credentials {
  email: string
  /** Generated for this run and kept in memory only. */
  password: string
  userId: string
}

/** A fresh password that satisfies the usual complexity rules. Never logged, never stored. */
function newPassword(): string {
  return `E2e-${randomBytes(18).toString('base64url')}-9a`
}

/**
 * Makes sure the account exists, can sign in with a password only this process knows,
 * and has the rows that give it its role. Returns what a test needs to sign in.
 */
export async function ensureAccount(key: AccountKey): Promise<Credentials> {
  assertLocalStack()
  const account = E2E_ACCOUNTS[key]
  const password = newPassword()
  const admin = adminClient()

  return withDatabase(async (db, client) => {
    const existing = await client<{ id: string }[]>`
      select id::text as id from auth.users where lower(email) = ${account.email.toLowerCase()}
    `
    let userId = existing[0]?.id
    if (userId) {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        password,
        email_confirm: true,
      })
      if (error) throw new Error(`Could not reset the "${key}" e2e account: ${error.message}`)
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true,
      })
      if (error || !data.user) {
        throw new Error(`Could not create the "${key}" e2e account: ${error?.message ?? 'no user'}`)
      }
      userId = data.user.id
    }

    if (account.clienteId) {
      const cliente = [E2E_CLIENTE, E2E_CLIENTE_SALIDA].find((c) => c.id === account.clienteId)!
      await db
        .insert(schema.clientes)
        .values({ ...cliente })
        .onConflictDoUpdate({
          target: schema.clientes.id,
          set: {
            empresa: cliente.empresa,
            contacto: cliente.contacto,
            correo: cliente.correo,
            iniciales: cliente.iniciales,
            tipo: cliente.tipo,
            linea: cliente.linea,
          },
        })
    }

    const profile = { role: account.role, clienteId: account.clienteId ?? null }
    await db
      .insert(schema.profiles)
      .values({ id: userId, ...profile })
      .onConflictDoUpdate({ target: schema.profiles.id, set: profile })

    if (account.team) {
      await db
        .insert(schema.teamMembers)
        .values({ id: userId, ...account.team })
        .onConflictDoUpdate({ target: schema.teamMembers.id, set: { ...account.team } })
    }

    return { email: account.email, password, userId }
  })
}

/* -------------------------------------------------------------------- content */

const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000)

/**
 * Resets the e2e client's portal to `E2E_CONTENT` and makes sure the permanent demo
 * client exists. `equipoUserId` owns the team task and the team's upload.
 */
export async function seedWorkspace(equipoUserId: string): Promise<void> {
  assertLocalStack()
  const clienteId = E2E_CLIENTE.id
  const { tasks, documents, approvals, invoices } = E2E_CONTENT

  await withDatabase(async (db, client) => {
    // The demo client the team desk links to: the repo's own script, idempotent.
    await client.unsafe(
      readFileSync(path.resolve(process.cwd(), 'server/database/seed-demo-client.sql'), 'utf8')
    )

    // Everything a previous run (or a test that clicked "aprobar") left behind.
    await db.delete(schema.approvals).where(eq(schema.approvals.clienteId, clienteId))
    await db.delete(schema.documents).where(eq(schema.documents.clienteId, clienteId))
    await db.delete(schema.tasks).where(eq(schema.tasks.clienteId, clienteId))
    await db.delete(schema.invoices).where(eq(schema.invoices.clienteId, clienteId))
    await db.delete(schema.activityLog).where(eq(schema.activityLog.clienteId, clienteId))
    await db.delete(schema.clientBriefs).where(eq(schema.clientBriefs.clienteId, clienteId))

    await db.insert(schema.tasks).values([
      {
        id: tasks.clientePendiente.id,
        clienteId,
        owner: 'cliente',
        title: tasks.clientePendiente.title,
        status: 'todo',
        points: 10,
        dueDate: daysFromNow(3),
      },
      {
        id: tasks.clienteHecha.id,
        clienteId,
        owner: 'cliente',
        title: tasks.clienteHecha.title,
        status: 'done',
        points: 5,
      },
      {
        id: tasks.equipo.id,
        clienteId,
        owner: 'equipo',
        title: tasks.equipo.title,
        status: 'in_progress',
        assignedTo: equipoUserId,
        dueDate: daysFromNow(2),
      },
    ])

    await db.insert(schema.documents).values([
      {
        id: documents.solicitado.id,
        clienteId,
        direction: 'client_upload',
        category: documents.solicitado.category,
        status: 'requested',
      },
      {
        id: documents.subido.id,
        clienteId,
        direction: 'team_upload',
        category: documents.subido.category,
        status: 'uploaded',
        fileName: documents.subido.fileName,
        // Only the row exists: no test opens the file, so nothing is put in Storage.
        bucketPath: `${clienteId}/${documents.subido.fileName}`,
        mimeType: 'application/pdf',
        sizeBytes: 48_213,
        uploadedBy: equipoUserId,
      },
    ])

    await db.insert(schema.approvals).values(
      [approvals.pendiente, approvals.paraCambios].map((approval) => ({
        id: approval.id,
        clienteId,
        title: approval.title,
        detail: approval.detail,
        status: 'pending' as const,
      }))
    )

    await db.insert(schema.invoices).values({
      id: invoices.abierta.id,
      clienteId,
      stripeInvoiceId: invoices.abierta.stripeInvoiceId,
      folio: invoices.abierta.folio,
      concept: invoices.abierta.concept,
      subtotal: invoices.abierta.subtotal,
      status: 'open',
      dueDate: daysFromNow(10),
    })

    await db.insert(schema.activityLog).values({
      clienteId,
      eventType: 'task.completed',
      payload: { title: tasks.clienteHecha.title },
    })
  })
}
