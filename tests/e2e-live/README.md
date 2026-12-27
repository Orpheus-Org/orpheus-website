# End-to-end tests, live half

The browser tests that need a real backend: they sign in through the login form and read and write
a Supabase stack. The other half, which needs none and runs in CI, is next door in `tests/e2e/`.
Everything the two share (the site map, how flows and audits work, how to add one) is documented
in `tests/e2e/README.md`.

```bash
yarn test:e2e:live                     # stack, migrations, build, then every project
yarn test:e2e:live --project=equipo    # any Playwright flags
yarn test:e2e:live --stop              # stop the stack and delete its data
```

`run.sh` starts a Supabase stack of its own (`orpheus-website-e2e`, ports 5632x), so the seed never
touches the database you develop against. It needs Docker and the Supabase CLI, and runs headless.
On a machine with Google Chrome and no Playwright browsers, add `E2E_CHANNEL=chrome`.

CI does not run this folder. Run it before merging a change to the portal or the console.
