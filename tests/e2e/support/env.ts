import path from 'node:path'

/**
 * Everything the e2e suite reads from the environment, in one place.
 *
 * - `E2E_BASE_URL`   Test an app that is already running (a dev server, a Vercel
 *                    preview). When unset, Playwright builds and starts the app itself
 *                    on `E2E_PORT` (default 3100).
 * - `E2E_SKIP_BUILD` `1` to start the existing `.output` without rebuilding.
 * - `E2E_NO_SERVER`  `1` to start nothing at all (the `contract` project needs no app).
 * - `E2E_ALLOW_ORIGINS` Comma-separated extra origins the browser may really reach.
 *   Every other cross-origin request is stubbed (see `support/test.ts`).
 * - `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL` The Supabase test stack, same
 *   names the Vitest suite uses. The signed-in projects (`cliente`, `equipo`) need all
 *   three to create their accounts; without them those projects are skipped.
 */
const port = Number(process.env.E2E_PORT || 3100)

const supabaseUrl = process.env.SUPABASE_URL || ''
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || ''
const databaseUrl = process.env.DATABASE_URL || ''

export const e2eEnv = {
  port,
  baseURL: (process.env.E2E_BASE_URL || `http://127.0.0.1:${port}`).replace(/\/$/, ''),
  /** The app is someone else's process: don't build or start one. */
  externalServer: Boolean(process.env.E2E_BASE_URL) || process.env.E2E_NO_SERVER === '1',
  skipBuild: process.env.E2E_SKIP_BUILD === '1',
  strictConsole: process.env.E2E_STRICT_CONSOLE === '1',
  supabaseUrl,
  supabaseSecretKey,
  databaseUrl,
  /** True when accounts can be created, i.e. the signed-in projects can run. */
  hasStack: Boolean(supabaseUrl && supabaseSecretKey && databaseUrl),
  allowOrigins: (process.env.E2E_ALLOW_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
} as const

/**
 * Where the self-started server sends its Make webhooks: `.invalid` never resolves, and
 * the browser-side stub answers these before any lookup happens.
 */
export const E2E_WEBHOOKS = {
  brief: 'https://make.e2e.invalid/brief',
  planes: 'https://make.e2e.invalid/planes',
} as const

export const STACK_HINT =
  'needs the Supabase test stack: set SUPABASE_URL, SUPABASE_SECRET_KEY and DATABASE_URL'

/** Where the `setup` project leaves each role's signed-in browser state. */
const authDir = path.resolve(process.cwd(), 'tests/e2e/.auth')
export const AUTH_FILES = {
  cliente: path.join(authDir, 'cliente.json'),
  equipo: path.join(authDir, 'equipo.json'),
} as const
