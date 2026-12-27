/**
 * Supabase Admin API wrapper — used by `server/api/clientes/index.post.ts` and
 * `server/api/team/index.post.ts` to invite a new client contact or team member
 * (creates their `auth.users` row and emails them an activation link; the
 * matching `profiles` row is inserted by the caller once the invite succeeds). `env.SUPABASE_URL`/`env.SUPABASE_SECRET_KEY`
 * are optional — when unset (e.g. the real project before the key is
 * configured), `getSupabaseAdmin()` returns `null` and client creation simply
 * skips the invite step instead of failing.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { env } from '../env'

let client: SupabaseClient | null | undefined

function getSupabaseAdmin(): SupabaseClient | null {
  if (client !== undefined) return client
  client =
    env.SUPABASE_URL && env.SUPABASE_SECRET_KEY
      ? createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null
  return client
}

/**
 * Invites `email` via Supabase Auth (creates the `auth.users` row, sends the
 * activation email). Returns the new user's id, or `null` if no admin key is
 * configured — the caller treats that as "create the client, skip the
 * invite" rather than an error.
 *
 * `redirectTo` must land on a `/portal/**` route: that's the only part of the
 * app `@nuxtjs/supabase`'s auth middleware runs on (see `redirectOptions` in
 * nuxt.config.ts), which is what actually exchanges the invite link's token
 * for a session. Without it, GoTrue falls back to its own `site_url` (the
 * bare site root), the middleware never sees the token, and `/portal/activar`
 * fails with "Auth session missing!" once the client tries to set a password.
 */
export async function inviteClientContact(
  email: string,
  redirectTo?: string
): Promise<string | null> {
  const admin = getSupabaseAdmin()
  if (!admin) {
    console.warn('[supabaseAdmin] SUPABASE_SECRET_KEY unset — skipping invite for', email)
    return null
  }
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo })
  if (error) throw error
  return data.user.id
}

/** Removes an account that was just invited, when what should follow the invite
 * failed. Best-effort: the caller is already reporting the original error. */
export async function deleteInvitedUser(userId: string): Promise<void> {
  const admin = getSupabaseAdmin()
  if (!admin) return
  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) console.error('[supabaseAdmin] could not remove invited user', userId, error.message)
}
