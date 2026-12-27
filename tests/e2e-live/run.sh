#!/usr/bin/env bash
#
# Runs the live e2e suite (tests/e2e-live) against a Supabase stack of its own.
#
# The suite creates accounts and rewrites rows, so it does not borrow the stack you
# develop against. It starts a second one (project "orpheus-website-e2e", ports 5632x),
# applies the migrations and the storage policies to it, builds the app against it and
# runs Playwright with playwright.live.config.ts. The stack stays up between runs.
#
#   yarn test:e2e:live                     everything
#   yarn test:e2e:live --project=equipo    any Playwright flags
#   yarn test:e2e:live --stop              stop the stack and delete its data
#
# Needs Docker and the Supabase CLI. Environment:
#   E2E_STACK_PORTS    first four digits of the stack's ports (default 5632)
#   E2E_SKIP_BUILD=1   start the .output of the last build instead of building again
#   E2E_CHANNEL, E2E_PORT and the rest are in tests/e2e/README.md
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."

PROJECT="orpheus-website-e2e"
STACK="tests/e2e-live/.stack"
PORTS="${E2E_STACK_PORTS:-5632}"
# Services the portal does not use.
EXCLUDE="studio,imgproxy,edge-runtime,logflare,vector,supavisor,postgres-meta,realtime"

for tool in docker supabase; do
  command -v "$tool" >/dev/null || {
    echo "e2e-live: $tool is not installed" >&2
    exit 1
  }
done

if [ "${1:-}" = "--stop" ]; then
  if [ -d "$STACK" ]; then supabase --workdir "$STACK" stop --no-backup; fi
  exit 0
fi

config="$STACK/supabase/config.toml"
if [ ! -f "$config" ]; then
  mkdir -p "$STACK"
  supabase --workdir "$STACK" init </dev/null >/dev/null
  # Its own name and ports, so it runs next to the development stack.
  sed -E \
    -e "s/^project_id = .*/project_id = \"$PROJECT\"/" \
    -e "s/(port = )5432([0-9])/\1$PORTS\2/" \
    "$config" >"$config.tmp"
  mv "$config.tmp" "$config"
fi

echo "e2e-live: Supabase stack \"$PROJECT\" on ports ${PORTS}x"
start_stack() { supabase --workdir "$STACK" start -x "$EXCLUDE" >/dev/null; }
# A first boot can outlast the CLI's health checks, which then stops everything. The
# second try finds the containers' first-run work already cached.
start_stack || start_stack

# The keys are the ones the CLI generates for local development. They go from the CLI
# into this process and its children, never to a file or to the terminal.
set -a
# shellcheck disable=SC1090
source <(supabase --workdir "$STACK" status -o env 2>/dev/null)
set +a
export SUPABASE_URL="$API_URL"
export SUPABASE_KEY="${ANON_KEY:-${PUBLISHABLE_KEY:-}}"
export SUPABASE_SECRET_KEY="${SERVICE_ROLE_KEY:-${SECRET_KEY:-}}"
export DATABASE_URL="$DB_URL"
export APP_ENV="${APP_ENV:-development}"

echo "e2e-live: migrations and storage policies"
yarn db:migrate >/dev/null
node --input-type=module -e "
  import { readFileSync } from 'node:fs'
  import postgres from 'postgres'
  const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} })
  await sql.unsafe(readFileSync('server/database/storage-setup.sql', 'utf8'))
  await sql.end()
"

if [ "${E2E_SKIP_BUILD:-}" != "1" ]; then
  echo "e2e-live: building the app"
  yarn build >/dev/null
fi

E2E_SKIP_BUILD=1 exec yarn playwright test -c playwright.live.config.ts "$@"
