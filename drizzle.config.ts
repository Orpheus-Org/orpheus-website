// drizzle-kit's CLI doesn't auto-load .env itself (unlike `nuxt dev`) — without
// this, every db:* script needs DATABASE_URL exported by hand.
import 'dotenv/config'

import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  // Supabase owns `auth.*` (schema.ts declares `auth.users` only as an FK target,
  // never to be migrated by us) — scope generated/pushed migrations to our own
  // tables so `auth.users` is never emitted as a CREATE TABLE.
  schemaFilter: ['public'],
  verbose: true,
  // `strict` was removed in drizzle-kit v1 (push always asks for confirmation now,
  // which was `strict`'s old behavior — nothing to opt into here anymore).
})
