// Drizzle schema — single source of truth for the database shape.
//
// Add tables here as features need them (`yarn db:generate` after editing, then
// `yarn db:migrate`/`db:push`).

import { integer, pgEnum, pgSchema, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

/**
 * Supabase Auth owns `auth.users` (email, hashed password, invite/confirmation
 * timestamps) in the same Postgres database — declared here only so our own tables
 * can FK into it. We never migrate or alter this table ourselves.
 */
const authSchema = pgSchema('auth')
export const authUsers = authSchema.table('users', {
  id: uuid('id').primaryKey(),
})

/** `'cliente'` = a client-company contact (mock's `S.clientes`), `'equipo'` = an
 * Orpheus team member (mock's `EQUIPO`). */
export const userRole = pgEnum('user_role', ['cliente', 'equipo'])

/**
 * A client company — modeled off the mock's `S.clientes[id]` shape
 * (orpheus-mocks portal.html), trimmed to what login/identity needs. The much
 * larger per-client payload (facturas, documentos, aprobaciones, brief...) is out
 * of scope until the workspace itself is built.
 */
export const clientes = pgTable('clientes', {
  id: uuid('id').primaryKey().defaultRandom(),
  empresa: text('empresa').notNull(),
  contacto: text('contacto').notNull(),
  correo: text('correo').notNull().unique(),
  iniciales: text('iniciales').notNull(),
  tipo: text('tipo').notNull(),
  linea: integer('linea').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** An Orpheus team member — mirrors the mock's `EQUIPO.{ana,socio,prod,ventas}`. */
export const teamMembers = pgTable('team_members', {
  id: uuid('id')
    .primaryKey()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
  corto: text('corto').notNull(),
  rol: text('rol').notNull(),
  color: text('color').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/**
 * One row per authenticated user — the join between a Supabase session and "which
 * mock-persona is this." `clienteId` is set only when `role = 'cliente'`.
 */
export const profiles = pgTable('profiles', {
  id: uuid('id')
    .primaryKey()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
  role: userRole('role').notNull(),
  clienteId: uuid('cliente_id').references(() => clientes.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})
