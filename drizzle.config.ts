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
  strict: true,
})
