# End-to-end tests

Browser tests that answer three questions about the site and the portal:

1. **Starting at the home page, can a user get to feature X?** By clicking what a person would
   click, and ending on a screen that shows what it should.
2. **Is any page orphaned?** Every page in `app/pages/` has a way in, or is on a short list of
   known orphans.
3. **Is any button dead?** Every control on every screen is clicked and has to do something.

The flows come from `docs/specs/user-flows.md`, which in turn comes from the screen specs in
`docs/specs/`. Unit and API tests stay in Vitest (`tests/*.test.ts`); nothing here replaces them.

## Running

```bash
yarn test:e2e:install     # once per machine: Chromium and its system libraries
yarn test:e2e:contract    # no browser, no server: the site map against the code (seconds)
yarn test:e2e:public      # signed-out visitor; builds and starts the app first
yarn test:e2e:portal      # client portal, team console, sign-out (needs the Supabase stack)
yarn test:e2e             # everything
yarn test:e2e:types       # type-check the suite (nuxt typecheck does not cover tests/)
```

Useful flags, all standard Playwright: `--grep @audit` (only the dead-control and link audits),
`--grep-invert @audit` (everything else, a faster pass), `--ui`, `--headed`, `--debug`,
`-g "<part of a test title>"`. After a failed run, `yarn playwright show-report tests/e2e/.report`
opens the report with traces and screenshots.

Use Node 22 or newer: on Node 20 the built server answers 500 on every route, because the Supabase
client needs a global `WebSocket`.

By default Playwright builds the app (`yarn build`) and starts the production server on port 3100.
Environment variables change that:

| Variable                                              | Effect                                                                                                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `E2E_BASE_URL`                                        | Test an app that is already running (a dev server, a preview deployment). Nothing is built or started.                                 |
| `E2E_SKIP_BUILD=1`                                    | Start the existing `.output/` without rebuilding.                                                                                      |
| `E2E_NO_SERVER=1`                                     | Start nothing. Only the `contract` project works this way.                                                                             |
| `E2E_PORT`                                            | Port for the self-started server (default 3100).                                                                                       |
| `E2E_ALLOW_ORIGINS`                                   | Comma-separated extra origins the browser may really reach. Every other cross-origin request is answered by the suite.                 |
| `E2E_STRICT_CONSOLE=1`                                | Also fail a test on any `console.error`. Uncaught exceptions always fail it; console errors are otherwise only attached to the report. |
| `E2E_UPDATE_DOCS=1`                                   | With `yarn test:e2e:contract`: rewrite the generated index in `docs/specs/user-flows.md`.                                              |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL` | The Supabase test stack. Without all three, the signed-in projects skip themselves and say why.                                        |

On the Orpheus machines the app is built and run on `pathos-workstation`, as the workspace
`CLAUDE.md` describes: start the Supabase stack there, export the same variables the Vitest suite
uses, and run the commands above from a worktree of your own.

## Projects

| Project    | Who                 | Needs                    | What it covers                                                                                  |
| ---------- | ------------------- | ------------------------ | ----------------------------------------------------------------------------------------------- |
| `contract` | nobody (no browser) | nothing                  | The site map against `app/pages/`, the sidebar config, the brief steps and the flows document.  |
| `public`   | signed-out visitor  | the app                  | Landing, `/planes` and its checkout, the brief, the login and activation screens, orphan crawl. |
| `setup`    |                     | the app + Supabase stack | Seeds the test accounts, signs in once per role through the login form, saves the session.      |
| `cliente`  | a client contact    | `setup`                  | Portal sections by sidebar and by desk, what each section lets a client do, deep links.         |
| `equipo`   | a team member       | `setup`                  | Console sections, the invite form, the preview of a client's portal.                            |
| `sesion`   | throwaway accounts  | the app + Supabase stack | Sign-out. Separate because signing out ends every session of that user.                         |

## In CI

`.github/workflows/e2e.yaml` runs on every pull request and on `main`:

- **Site map contract:** type-checks the suite and runs the `contract` project. Seconds.
- **Public site:** builds the app with no secrets and no database, and runs the `public` project.
- **Portal:** starts a Supabase stack inside the job (`supabase start`), applies the migrations and
  `storage-setup.sql`, builds the app against it and runs `cliente`, `equipo` and `sesion`. The
  stack is gone when the job ends.

Each browser job uploads its HTML report as an artifact (`e2e-report-public`,
`e2e-report-portal`), with a trace and a screenshot for every failed test.

## Layout

```
tests/e2e/
├── site-map.ts          the map: checkpoints, features, routes (start here)
├── contract/            the map against the code, no browser
├── public/              reach · brief · checkout · acceso · orphans · audit
├── auth/                session.setup.ts: seed and sign in
├── cliente/             reach · portal · audit
├── equipo/              reach · console · audit
├── sesion/              sign-out
└── support/
    ├── test.ts          the `test` every file imports: hydration, request stubs, page problems
    ├── flow.ts          walks the map: checkpoints, steps, arrivals
    ├── audit.ts         the dead-control and link audit
    ├── audit-suite.ts   turns a list of screens into audit tests
    ├── seed.ts          accounts and rows in the test stack
    ├── fixtures.ts      what the seed creates (ids, names, titles)
    ├── i18n.ts          `t('some.key')` from locales/es.json
    └── env.ts · pages.ts · docs.ts · session.ts
```

Files are named `*.e2e.ts` and `*.setup.ts` so that Vitest, which has no `include` filter, does
not collect them.

## The site map

`site-map.ts` is data. It holds three lists, and the tests are generated from them.

**Checkpoints** are the seven places a flow can start from: `home`, `planes`, `brief`, `login`,
`cliente`, `equipo`, `preview`. Each has a direct URL, the landmarks that prove you are there, and
one `from` edge: the clicks that lead to it from the checkpoint before. The walk from the home page
to a checkpoint is tested once. Every other test opens its checkpoint by URL and starts there, so
the suite never repeats the same clicks.

**Features** are what a user reaches from a checkpoint: a section of the landing, a plan's
checkout, a portal module, an object on the desk. Each one is a checkpoint, the steps to take, and
the arrival to expect (URL, landmarks, and for anchor links the element that has to end up in
view). `defineFeatureTests()` turns each into one test.

A feature with `status: 'planned'` is in the mock but not in the app yet. It appears in the report
as a skipped test that names the master-plan block bringing it. The `contract` project fails the
moment its sidebar item ships, with a message saying to mark it live.

**Routes** list every file in `app/pages/` with how it is reached (`entry`, `link`, `flow`) or
that it is a known `orphan`, and why. The `contract` project fails when a page is added without an
entry here.

Locators use the accessible name a person sees (`getByRole('link', { name: … })`), and the names
come from `locales/es.json` through `t()`. A change of copy needs no test change. A renamed key
fails type-checking. The app carries no `data-testid` attributes for this suite.

### Adding or changing something

- **A new page:** add it to `ROUTES` with the feature or flow that leads to it. If nothing leads to
  it, that is the bug.
- **A new control that leads somewhere:** add a feature. Pick the nearest checkpoint, list the
  clicks, describe the arrival.
- **A planned portal section ships:** change its feature from `planned(...)` to a live one and
  give it steps and an arrival. Then run `E2E_UPDATE_DOCS=1 yarn test:e2e:contract`.
- **A multi-step flow** (a wizard, a checkout): write a test file for it and register it in
  `FLOW_TESTS`, so routes that are only reachable through it can name it.
- **A new screen to audit:** add it to the `SCREENS` list of the right `audit.e2e.ts`.

## The audit

Tests tagged `@audit` do two things on each screen.

**Controls.** Every button, tab, summary and anchor without a real destination that is on screen
is clicked, one at a time. A click passes if anything a user could notice follows: the page, the
address, the scroll position, stored state or focus changes, or a request, a new tab, a download, a
file chooser or a browser dialog is caused. A control with none of these is reported as dead. After
a click that changed something the screen is entered again, with `localStorage` and
`sessionStorage` put back as they were, so every control is judged on the same screen. While the
audit runs, every request that would write (anything but GET) is answered with a 503 by the suite,
so "aprobar" or "invitar cliente" can be clicked without changing data or sending e-mail.

Three things would make a dead control pass, so each is kept out of the comparison:

- **The screen still loading.** A list that arrives during the click changes the page by itself,
  and some screens behave differently before and after (the team desk does). The audit waits until
  no `fetch` or XHR is unanswered and the content has stopped changing, on entry and on every
  re-entry.
- **Scrolling.** The control is scrolled into view before the "before" picture is taken.
- **The pointer arriving.** The pointer is put on the control first as well, so a tooltip or a
  highlight is not taken for the click. The one exception is a control that the pointer alone turns
  into the chosen one and that says so (`aria-selected`, `aria-pressed`, `aria-current` or
  `aria-expanded` changes), like the service tabs on the landing: that counts as working.

Only what is on screen in that state is judged: a control that is transparent, cut off by its
container or not taking pointer events is left out. What appears after an interaction (a dialog, a
desk window and its dock) is audited as a screen of its own, with an `enter` that opens it.

**Links.** Every `<a href>` has to point at a page that answers, a file that exists, or an anchor
that is on the target page.

Each screen can carry four lists, all with a reason per entry:

- `skip`: controls not clicked, for example a submit button that needs its text box filled and is
  exercised by another test.
- `mask`: regions that change on their own and would make every click look alive.
- `knownDead`: controls known to do nothing yet.
- `knownBroken`: links known to lead nowhere.

`knownDead` and `knownBroken` are checked in both directions. When a listed control starts working,
the test fails and says to remove the entry, so the list cannot go stale.

## Known gaps

A defect the specs found and nobody has fixed yet is written as a test that is expected to fail
(`test.fail`), or as a `knownDead` / `knownBroken` / `KNOWN_ORPHANS` entry. The suite stays green,
the gap stays visible in the report, and fixing the app turns the entry into a failure that asks to
be deleted. The current list is section 8 of `docs/specs/user-flows.md`.

`test.fail()` covers whatever fails after it is called, so call it right before the one assertion
that is known to fail, not at the top of the test. Everything before it then still has to work, and
a test cannot "fail as expected" for a different reason. For a feature with `knownGap` in the site
map this is done for you: the steps must succeed and only the arrival is expected to fail.

## What the tests may touch

- **The network.** Every request to another origin is answered by the suite (`support/test.ts`),
  including the Make webhooks and Google Calendar. Tests assert on what would have been sent. The
  self-started server is also given webhook URLs on a domain that cannot resolve.
- **The database.** Only the signed-in projects write, and only to a Supabase stack on this
  machine or a private network: `support/seed.ts` refuses any other host and has no override. It
  creates the accounts and rows of `support/fixtures.ts` (ids starting `e2e00000-`, addresses at
  `example.com`) and resets them on every run. It also applies `seed-demo-client.sql`.
- **Passwords.** Generated at random on each run, set through the Supabase admin API, typed into
  the login form, and never written to disk: the projects that type them keep no trace or
  screenshot. Saved sessions go to `tests/e2e/.auth/`, which git ignores.

## Why Playwright

- It drives a real browser against the built app, which is what "can a user get there" needs.
  Vitest with `@vue/test-utils` or `@nuxt/test-utils` mounts components, and Vitest browser mode
  tests components in a browser; both stop short of navigation between pages, auth redirects and
  cookies.
- Sessions per role (`storageState`), request interception, traces and a parallel runner are built
  in. So is a second tab, which the brief needs (it opens Google Calendar in one) and which
  Cypress does not drive.
- `@nuxt/test-utils/playwright` was considered and left out. Its fixtures build and start a Nuxt
  server per worker; this suite wants one production build for the whole run, or an external URL.
  What it does well, waiting for hydration, is one line and lives in `support/test.ts`.
