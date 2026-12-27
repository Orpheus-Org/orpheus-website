# Site specs

Specs of every screen and control, written from two sources:

- **`mock-*.md`** describe the design reference: the static prototype in
  `Orpheus-Org/orpheus-mocks`, folder `mocks/pagina-web-actualizada-3` (23 Dec 2026). This is the
  target the app is being built towards (see `docs/portal-master-plan.md`).
- **`app-*.md`** describe what the Nuxt app in this repo does today.

`user-flows.md` joins the two into user flows per role, and `tests/e2e/` and `tests/e2e-live/`
turn those flows into browser tests. When a screen or control changes, change its spec, then the flow, then the test.

## Files

| File                         | Describes                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `mock-public-site.md`        | Mock: landing, Client Brief, plans and the contracting dialog                |
| `mock-portal-shell.md`       | Mock: access screen, session, the sidebar per role, the desk scene           |
| `mock-portal-client.md`      | Mock: every client module                                                    |
| `mock-portal-team.md`        | Mock: management panels of the founder and co-founder                        |
| `mock-portal-ventas.md`      | Mock: sales workspace                                                        |
| `mock-portal-produccion.md`  | Mock: production workspace and the client folder                             |
| `mock-document-templates.md` | Mock: the 16 document templates and their shared editor                      |
| `app-public-site.md`         | App today: landing, `/about`, `/planes`, the Client Brief                    |
| `app-portal.md`              | App today: login, activation, client workspace, team console, client preview |
| `user-flows.md`              | The flows per role across all of the above, with the test that covers each   |

## Spec format

Every spec file uses this structure, so the files can be compared and merged.

```markdown
# <Title>

> Source: <files and line ranges> · <mock version or app commit>

## 1. Overview

What this surface is and who uses it. 5 to 10 lines.

## 2. Screens

### `<screen-id>` · <Screen name>

- **Role(s):** who can see it.
- **Reached from:** every entry point, as `<screen-id>` via "<exact control label>".
- **Identifying content:** the heading plus 2 to 4 strings that prove you are on this screen.
- **Sections:** one bullet per card or section: its heading and the data it shows.
- **Controls:**

  | Control (exact label or aria-label) | Element | What it does | Leads to |
  | ----------------------------------- | ------- | ------------ | -------- |

- **States and rules:** empty states (exact text), conditional visibility, validation.
- **Source:** function or component, with file and line range.

## 3. Navigation edges

One per line: `<from-id> -> <to-id> | via: "<control label>" | role: <role> | when: <condition or always>`

## 4. Data touched

Entities and fields this surface reads or writes, as the source names them.

## 5. Observations

Dead or placeholder controls, screens with no way in, "POR DEFINIR" items, inconsistencies,
demo-only scaffolding.
```

## Rules

- **Copy is quoted verbatim, in Spanish, exactly as the source has it.** These strings become test
  assertions. Where a label is built from data, give the pattern and one example.
- **Every interactive control is listed**: links, buttons, icon-only buttons (use their
  `aria-label` or `title`), form fields, tabs, toggles, drag targets, keyboard shortcuts.
- **Nothing is invented.** If the source is unclear, write "unclear" and cite the line.
- **Cite line numbers** for every screen (`file:start-end`).
- Styling is out of scope unless it changes behaviour (a drawer that only exists on mobile, a
  control hidden below a breakpoint).

## Screen ids

`<area>.<name>`, lower case, using the source's own internal id (tab id, hash route, route path,
component name) as `<name>` whenever one exists. Sub-states get a third segment.

| Area prefix   | Covers                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------- |
| `public.`     | Landing page and its sections (`public.home`, `public.home#servicios`), other public pages   |
| `planes.`     | Plans catalog and the contracting dialog (`planes.catalogo`, `planes.checkout.datos`)        |
| `brief.`      | Public Client Brief flow (`brief.intro`, `brief.step.<id>`, `brief.agenda`, `brief.gracias`) |
| `acceso.`     | Login, account activation, profile selection, logout                                         |
| `cliente.`    | Client portal modules (`cliente.inicio`, `cliente.entregables`)                              |
| `equipo.`     | Team panels shared by founder and co-founder (`equipo.tablero`, `equipo.clientes`)           |
| `ventas.`     | Sales workspace                                                                              |
| `produccion.` | Production workspace                                                                         |
| `docs.`       | Document templates (`docs.propuesta`)                                                        |

## Roles

`publico` (not signed in), `cliente`, and the team roles. The mock names team members by person;
the specs use the function: `direccion` (Ana Sofía, founder), `desarrollo` (Daniel, co-founder),
`produccion` (Renzu Media), `ventas` (sales). Where the mock says "ana", "socio", "prod", write the
function and keep the mock's id in parentheses the first time.
