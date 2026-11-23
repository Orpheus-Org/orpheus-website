/**
 * Platform auth — mirrors the mock's `.acceso` screen (orpheus-mocks portal.html
 * `renderAcceso`), ported for Supabase Auth instead of the mock's local
 * `S.clientes`/`EQUIPO` lookup. See server/database/schema.ts for the matching
 * `profiles` table.
 */

/** `'cliente'` = a client-company contact, `'equipo'` = an Orpheus team member —
 * matches the `user_role` Postgres enum. */
export type UserRole = 'cliente' | 'equipo'

/** One row per authenticated user (mirrors the `profiles` table). */
export interface Profile {
  id: string
  role: UserRole
  clienteId: string | null
}

export interface LoginCredentials {
  correo: string
  password: string
}

export interface ActivationCredentials {
  password: string
  confirmPassword: string
}
