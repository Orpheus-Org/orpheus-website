/**
 * Centralized Environment Configuration
 *
 * All server-side env vars are loaded here. This ensures:
 * 1. No API key leakage to frontend (all requests go through server)
 * 2. Build-time validation of required env vars
 * 3. Type-safe access to env vars throughout the server
 *
 * Usage:
 *   import { env } from '../env'
 *   console.log(env.APP_ENV)
 */

import { z } from 'zod'

// =============================================================================
// Schema Definition
// =============================================================================

// Vercel sets VERCEL_ENV ('production' | 'preview' | 'development') on every
// deployment automatically. Used only as APP_ENV's fallback below, so a
// project that hasn't had APP_ENV configured yet still boots — e.g. the
// public landing page shouldn't 500 just because nobody's set up billing/DB
// credentials yet. An explicit APP_ENV always wins.
function defaultAppEnv(): 'development' | 'staging' | 'production' {
  if (process.env.VERCEL_ENV === 'production') return 'production'
  if (process.env.VERCEL_ENV) return 'staging'
  return 'development'
}

const envSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']).default(defaultAppEnv),

  // Optional (services degrade gracefully)
  DATABASE_URL: z.string().optional(),

  // Supabase Auth — @nuxtjs/supabase (see nuxt.config.ts) reads SUPABASE_URL/KEY
  // itself for the client-side session; these are only here for future server-side
  // admin calls (e.g. inviting a client), not needed by login itself yet.
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SECRET_KEY: z.string().optional(),

  // Stripe — billing (see server/lib/stripe.ts). Unset in dev/test on purpose:
  // the `stripe` export there falls back to a mock client so billing endpoints
  // run end-to-end without real credentials until these are configured.
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // Make — the central scenario that emails clients the notices of the Terms and
  // Conditions (see server/lib/make.ts). Unset: notices are still recorded in
  // the portal, and marked as not delivered.
  MAKE_WEBHOOK_URL: z.string().url().optional(),
})

// =============================================================================
// Load and Validate
// =============================================================================

const result = envSchema.safeParse(process.env)

if (!result.success) {
  const errors = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`)
  throw new Error(`Environment validation failed:\n${errors.join('\n')}`)
}

export const env = result.data

// =============================================================================
// Helpers
// =============================================================================

export const isDev = env.APP_ENV === 'development'
export const isStaging = env.APP_ENV === 'staging'
export const isProd = env.APP_ENV === 'production'
