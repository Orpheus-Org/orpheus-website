// Vitest doesn't load .env itself (unlike `nuxt dev`), and the e2e tests need
// DATABASE_URL / SUPABASE_URL / SUPABASE_KEY / SUPABASE_SECRET_KEY in this process.
import 'dotenv/config'

import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  test: {
    environment: 'nuxt',
    environmentOptions: {
      nuxt: {
        mock: {
          intersectionObserver: true,
          indexedDb: true,
        },
      },
    },
  },
})
