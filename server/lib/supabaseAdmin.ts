/**
 * Supabase Admin API wrapper — used only by `server/api/clientes/index.post.ts`
 * to invite a new client's contact (creates their `auth.users` row and emails
 * them an activation link; the matching `profiles` row is inserted by the
 * caller once the invite succeeds). `env.SUPABASE_URL`/`env.SUPABASE_SECRET_KEY`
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
 */
export async function inviteClientContact(email: string): Promise<string | null> {
  const admin = getSupabaseAdmin()
  if (!admin) {
    console.warn('[supabaseAdmin] SUPABASE_SECRET_KEY unset — skipping invite for', email)
    return null
  }
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email)
  if (error) throw error
  return data.user.id
}
