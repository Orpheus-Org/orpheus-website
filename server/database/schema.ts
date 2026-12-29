// Drizzle schema — single source of truth for the database shape.
//
// Add tables here as features need them (`yarn db:generate` after editing, then
// `yarn db:migrate`/`db:push`).
//
// Every table is declared with `pgTable.withRLS` and NO policies, on purpose:
// Supabase exposes the `public` schema to the browser through PostgREST, and
// the publishable key plus each signed-in user's token ship to the client. With
// row-level security on and no policy, those roles (`anon`/`authenticated`) get
// nothing, so the only way to data is `/api`, where `server/utils/auth.ts`
// decides who sees what. The server itself connects as the tables' owner
// (`DATABASE_URL`), which row-level security does not restrict. A new table
// must use `pgTable.withRLS` too — `tests/data-access.test.ts` fails otherwise.

import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  integer,
  jsonb,
  pgEnum,
  pgSchema,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

import { DOC_STATES } from '../../app/config/docCatalog'
import {
  CAMPAIGN_STATES,
  CONTENT_STAGES,
  type Scene,
  SCRIPT_STATES,
  SHOOT_TYPES,
} from '../../app/config/production'
import { LEAD_INTERESTS, LEAD_PAYMENTS, LEAD_STAGES } from '../../app/config/sales'
import { TEAM_ROLES } from '../../app/config/workspaceNav'
import { PHASE_STATES } from '../../app/utils/projectRoute'

/**
 * Supabase Auth owns `auth.users` (email, hashed password, invite/confirmation
 * timestamps) in the same Postgres database — declared here only so our own tables
 * can FK into it. We never migrate or alter this table ourselves, so declare no
 * other column: drizzle-kit would emit an `ALTER TABLE auth.users` for it.
 */
const authSchema = pgSchema('auth')
export const authUsers = authSchema.table('users', {
  id: uuid('id').primaryKey(),
})

/** `'cliente'` = a client-company contact (mock's `S.clientes`), `'equipo'` = an
 * Orpheus team member (mock's `EQUIPO`). */
export const userRole = pgEnum('user_role', ['cliente', 'equipo'])

/** What a team member does, which decides what they can open and change — see
 * `TEAM_ROLES` in app/config/workspaceNav.ts and `requireTeamRole` in
 * server/utils/auth.ts. */
export const teamRole = pgEnum('team_role', TEAM_ROLES)

/**
 * A client company — modeled off the mock's `S.clientes[id]` shape
 * (orpheus-mocks portal.html), trimmed to what login/identity needs. The much
 * larger per-client payload (facturas, documentos, aprobaciones, brief...) is out
 * of scope until the workspace itself is built.
 */
export const clientes = pgTable.withRLS('clientes', {
  id: uuid('id').primaryKey().defaultRandom(),
  empresa: text('empresa').notNull(),
  contacto: text('contacto').notNull(),
  correo: text('correo').notNull().unique(),
  iniciales: text('iniciales').notNull(),
  tipo: text('tipo').notNull(),
  linea: integer('linea').notNull(),
  /** Optional portal sections turned on for this client's project (ids from
   * `OPTIONAL_MODULES` in app/config/workspaceNav.ts); the base sections are
   * always there. Validated in the API, not by the column type, so adding a
   * module is a code change and not a migration. */
  modulos: text('modulos')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  /** What the client contracted: service and membership codes from the catalog
   * (`CONTRACT_CODES` in app/config/docCatalog.ts). Decides which documents its
   * project calls for. Validated in the API, like `modulos`. */
  contratado: text('contratado')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  /** Documents the team added to this client's project by hand, beyond what
   * its contract requires (`DOC_KIND_IDS`). */
  docsExtra: text('docs_extra')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  /** Set lazily on the client's first billing interaction (see `clientPlans`/
   * `invoices`) — Stripe is the source of billing truth for phase 2. */
  stripeCustomerId: text('stripe_customer_id').unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** An Orpheus team member's display card — mirrors the mock's
 * `EQUIPO.{ana,socio,prod,ventas}`. `rol` is the title shown next to the name
 * ("Fundadora · diseño y estrategia"), not a permission: what the person can do
 * is `profiles.teamRole`. */
export const teamMembers = pgTable.withRLS('team_members', {
  id: uuid('id')
    .primaryKey()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
  corto: text('corto').notNull(),
  rol: text('rol').notNull(),
  color: text('color').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/**
 * One row per authenticated user — the join between a Supabase session and "which
 * mock-persona is this." `clienteId` is set only when `role = 'cliente'`;
 * `teamRole` is set exactly when `role = 'equipo'` (the check below), so every
 * permission decision reads this one row.
 */
export const profiles = pgTable.withRLS(
  'profiles',
  {
    id: uuid('id')
      .primaryKey()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    role: userRole('role').notNull(),
    clienteId: uuid('cliente_id').references(() => clientes.id),
    teamRole: teamRole('team_role'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'profiles_team_role_matches_role',
      sql`(${table.role} = 'equipo') = (${table.teamRole} is not null)`
    ),
  ]
)

// =============================================================================
// Phase 2 — client workspace core + billing
// =============================================================================

/** File-upload/request direction: the team requesting something from the
 * client, or the team pushing something to the client (brand assets, raw/
 * edited media, internal docs, deliverables). */
export const documentDirection = pgEnum('document_direction', ['client_upload', 'team_upload'])

/** Lifecycle of one `documents` row. `requested` rows are team-created
 * placeholders with no file yet — the mock's `documentos` checklist. */
export const documentStatus = pgEnum('document_status', [
  'requested',
  'uploaded',
  'approved',
  'changes_requested',
])

/**
 * A file's metadata row — the actual bytes live in the Supabase Storage
 * `client-files` bucket at `bucketPath`. Replaces the mock's three
 * metadata-only shapes (`documentos`, `entregables`, `carpetas`), none of
 * which ever stored a real file ("en el prototipo los archivos no se suben a
 * ningún lado"). `category` is free text, not an enum, on purpose — it covers
 * both the mock's 4 fixed team folders (marca/crudos/editados/docs) and the
 * client's free-typed request types (marca/fotos/accesos/datos/legal/...),
 * so the team adding a 5th category later never needs a migration.
 */
export const documents = pgTable.withRLS('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  direction: documentDirection('direction').notNull(),
  category: text('category').notNull(),
  status: documentStatus('status').notNull().default('uploaded'),
  bucketPath: text('bucket_path'),
  fileName: text('file_name'),
  mimeType: text('mime_type'),
  sizeBytes: integer('size_bytes'),
  version: text('version'),
  visibleToClient: boolean('visible_to_client').notNull().default(true),
  /** The script a production file is for, when it is for one piece. */
  scriptId: uuid('script_id').references(() => scripts.id, { onDelete: 'set null' }),
  uploadedBy: uuid('uploaded_by').references(() => authUsers.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** Who owns a task — mirrors `tareas[].quien`. */
export const taskOwner = pgEnum('task_owner', ['cliente', 'equipo'])

/** Team task workflow — mirrors `tareas[].estado`. Client-owned tasks only
 * ever move `todo` <-> `done` in the UI; the richer states are team-only. */
export const taskStatus = pgEnum('task_status', [
  'todo',
  'in_progress',
  'in_review',
  'blocked',
  'waiting_on_client',
  'done',
])

export const taskPriority = pgEnum('task_priority', ['low', 'medium', 'high'])

/** A project task — mirrors `S.clientes[id].tareas[]`. */
export const tasks = pgTable.withRLS('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  owner: taskOwner('owner').notNull(),
  title: text('title').notNull(),
  detail: text('detail'),
  /** Why the team is asking — the "Para qué" line under a request (mock's `porque`). */
  reason: text('reason'),
  points: integer('points').notNull().default(0),
  dueDate: timestamp('due_date', { withTimezone: true }),
  linea: integer('linea'),
  assignedTo: uuid('assigned_to').references(() => authUsers.id),
  status: taskStatus('status').notNull().default('todo'),
  priority: taskPriority('priority').notNull().default('medium'),
  internalOnly: boolean('internal_only').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const approvalStatus = pgEnum('approval_status', [
  'pending',
  'approved',
  'changes_requested',
])

/** A client approval request — mirrors `S.clientes[id].aprobaciones[]`,
 * optionally tied to the task it gates. */
export const approvals = pgTable.withRLS('approvals', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  detail: text('detail'),
  taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
  /** The deliverable this approval is about, when it is about one. Older rows have
   * none and are matched to a file by `title` instead. */
  documentId: uuid('document_id').references(() => documents.id, { onDelete: 'set null' }),
  status: approvalStatus('status').notNull().default('pending'),
  comment: text('comment'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const briefStatus = pgEnum('brief_status', ['pending', 'submitted'])

/**
 * One row per cliente, mirrors `S.clientes[id].brief`. `answers` is JSONB
 * keyed by whatever field ids `app/config/briefFields.ts` currently defines —
 * the 25-field catalog can change (add/rename/remove a question) without ever
 * touching this table, per the explicit requirement that the form stay
 * flexible.
 */
export const clientBriefs = pgTable.withRLS('client_briefs', {
  clienteId: uuid('cliente_id')
    .primaryKey()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  status: briefStatus('status').notNull().default('pending'),
  source: text('source'),
  answers: jsonb('answers').notNull().default({}),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/**
 * Structured activity feed, replacing the mock's `actividad[]` (which stored
 * pre-rendered HTML + relative-time strings — e.g. `{t: "Orpheus subió <b>
 * X</b>", f: "hace 1 día"}`). `eventType` is free text (a TS union in app
 * code, e.g. `'document.uploaded'`), not an enum — same flexibility reasoning
 * as `documents.category`. Display text is rendered from `payload` at read
 * time; `createdAt` is a real timestamp, not a baked-in "hace 2 días" string.
 */
export const activityLog = pgTable.withRLS('activity_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(),
  payload: jsonb('payload').notNull().default({}),
  actorId: uuid('actor_id').references(() => authUsers.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** Individual vs business taxpayer — mirrors `fiscal.persona` ('fisica' |
 * 'moral'), renamed to English since it drives billing math (IVA retención
 * applies to `business` only), not UI copy. */
export const personType = pgEnum('person_type', ['individual', 'business'])

/**
 * Tax/billing profile — mirrors `S.clientes[id].fiscal`. A separate table
 * (not nullable columns on `clientes`) because it genuinely doesn't exist
 * until the client's first invoice, same pattern as `profiles`/`teamMembers`.
 */
export const clientFiscalProfiles = pgTable.withRLS('client_fiscal_profiles', {
  clienteId: uuid('cliente_id')
    .primaryKey()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  legalName: text('legal_name').notNull(),
  taxId: text('tax_id').notNull(),
  taxRegime: text('tax_regime').notNull(),
  cfdiUse: text('cfdi_use').notNull(),
  billingEmail: text('billing_email').notNull(),
  personType: personType('person_type').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const planType = pgEnum('plan_type', ['membership', 'project'])

/**
 * Mirrors `S.clientes[id].plan`. History-capable — a client can have several
 * rows over time; the active one is whichever has `endedAt IS NULL`.
 */
export const clientPlans = pgTable.withRLS('client_plans', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  type: planType('type').notNull(),
  name: text('name').notNull(),
  detail: text('detail'),
  stripeSubscriptionId: text('stripe_subscription_id').unique(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  renewsAt: timestamp('renews_at', { withTimezone: true }),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/**
 * One row per cliente, merging the mock's `cobranza`/`suspension`/
 * `cancelacion`/`offboarding` state into a single table — all of these are
 * mutable client-level state, not append-only logs (unlike `changeRequests`
 * below). `offboardingChecklist` is JSONB (the mock's fixed 5-item checklist)
 * kept flexible for the same reason as `clientBriefs.answers`.
 */
export const clientBillingStatus = pgTable.withRLS('client_billing_status', {
  clienteId: uuid('cliente_id')
    .primaryKey()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  firstNoticeAt: timestamp('first_notice_at', { withTimezone: true }),
  secondNoticeAt: timestamp('second_notice_at', { withTimezone: true }),
  suspendedAt: timestamp('suspended_at', { withTimezone: true }),
  canceledAt: timestamp('canceled_at', { withTimezone: true }),
  cancelReason: text('cancel_reason'),
  cancelDetail: text('cancel_detail'),
  accessUntil: timestamp('access_until', { withTimezone: true }),
  offboardingChecklist: jsonb('offboarding_checklist').notNull().default({}),
  offboardedAt: timestamp('offboarded_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** Mirrors Stripe's own invoice status strings directly, so syncing a
 * webhook is a plain copy, never a translation table. */
export const invoiceStatus = pgEnum('invoice_status', [
  'draft',
  'open',
  'paid',
  'uncollectible',
  'void',
])

/**
 * Mirrors `S.clientes[id].facturas[]`. Stripe is the actual billing system —
 * this table is a synced read cache (kept in sync by the `billing/webhook`
 * route), never what collects the money. IVA/retención (16% / 1.25%, business
 * only) stay computed at render time from `subtotal` + the client's
 * `personType`, exactly like the mock — never stored.
 */
export const invoices = pgTable.withRLS('invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  stripeInvoiceId: text('stripe_invoice_id').notNull().unique(),
  folio: text('folio'),
  concept: text('concept').notNull(),
  subtotal: integer('subtotal').notNull(),
  currency: text('currency').notNull().default('mxn'),
  status: invoiceStatus('status').notNull(),
  dueDate: timestamp('due_date', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const changeRequestType = pgEnum('change_request_type', ['change', 'cancellation'])
export const changeRequestStatus = pgEnum('change_request_status', [
  'submitted',
  'approved',
  'rejected',
])

/** Mirrors `S.clientes[id].cambios[]` — membership change/cancellation
 * requests. */
export const changeRequests = pgTable.withRLS('change_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  type: changeRequestType('type').notNull(),
  title: text('title').notNull(),
  detail: text('detail'),
  status: changeRequestStatus('status').notNull().default('submitted'),
  response: text('response'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/**
 * Webhook idempotency — not from the mock. Stripe can redeliver the same
 * event; `id` is Stripe's own event id (`evt_...`), so a retry is a harmless
 * duplicate-key no-op instead of double-processing a payment.
 */
export const stripeEvents = pgTable.withRLS('stripe_events', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }).defaultNow().notNull(),
})

// =============================================================================
// Project route — phases and milestones (plan block 2)
// =============================================================================

export const phaseState = pgEnum('phase_state', PHASE_STATES)

/**
 * One station on a client's project route — the mock's `c.fases[]`. `orden` is
 * the position on the line. `estado` is kept consistent by the API
 * (server/utils/phases.ts): finished phases first, then at most one `actual`,
 * then the ones ahead.
 */
export const projectPhases = pgTable.withRLS('project_phases', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  nombre: text('nombre').notNull(),
  orden: integer('orden').notNull(),
  estado: phaseState('estado').notNull().default('prox'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** Something concrete that happens within a phase — the mock's `fase.hitos[]`.
 * Project progress is milestones done over milestones in total. */
export const projectMilestones = pgTable.withRLS('project_milestones', {
  id: uuid('id').primaryKey().defaultRandom(),
  phaseId: uuid('phase_id')
    .notNull()
    .references(() => projectPhases.id, { onDelete: 'cascade' }),
  nombre: text('nombre').notNull(),
  orden: integer('orden').notNull(),
  done: boolean('done').notNull().default(false),
  /** The date the team has committed to, if any. */
  fecha: date('fecha'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// =============================================================================
// Results, support and the automation modules (plan block 3)
// =============================================================================

/**
 * One indicator on a client's Reportes page — the mock's `c.kpis[]`. `valor` and
 * `delta` are shown as written ("18.4k", "+22%"): what an indicator measures
 * differs per client, so nothing here is computed. `serie` is the trend drawn
 * under it, oldest first.
 */
export const clientKpis = pgTable.withRLS('client_kpis', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  nombre: text('nombre').notNull(),
  valor: text('valor').notNull(),
  delta: text('delta'),
  serie: jsonb('serie').$type<number[]>().notNull().default([]),
  orden: integer('orden').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** The week-by-week chart on Reportes — the mock's `c.semanas`. One per client. */
export const clientWeeklySeries = pgTable.withRLS('client_weekly_series', {
  clienteId: uuid('cliente_id')
    .primaryKey()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  titulo: text('titulo').notNull(),
  /** What a bar counts, for its tooltip ("mensajes"). */
  unidad: text('unidad').notNull().default(''),
  datos: jsonb('datos').$type<{ etiqueta: string; valor: number }[]>().notNull().default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

/** A recommendation the team leaves on Reportes — the mock's `c.recomendaciones[]`. */
export const clientRecommendations = pgTable.withRLS('client_recommendations', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const supportAuthor = pgEnum('support_author', ['cliente', 'equipo'])
/** What a client says its message is — the mock's `.tipos` buttons. */
export const supportKind = pgEnum('support_kind', ['duda', 'cambio', 'acuerdo'])

/**
 * One message of a client's Soporte thread — the mock's `c.mensajes[]`. One
 * thread per client. `authorId` is kept when the account is deleted (set null)
 * so the thread stays whole; `author` says which side wrote it either way.
 */
export const supportMessages = pgTable.withRLS('support_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  author: supportAuthor('author').notNull(),
  authorId: uuid('author_id').references(() => profiles.id, { onDelete: 'set null' }),
  /** Only on a client's message. */
  kind: supportKind('kind'),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const moduleKind = pgEnum('module_kind', ['flujos', 'pruebas', 'documentacion'])

/**
 * A row of one of the automation modules a client can have turned on
 * (`clientes.modulos`) — one table, three lists:
 * - `flujos`: an automation. `estado` activo | prueba | borrador;
 *   `payload` `{ ejec, pasos[] }` (how often it ran, its steps in order).
 * - `pruebas`: a test case. `estado` pasa | falla | pendiente;
 *   `payload` `{ flujo }` (the automation it tests).
 * - `documentacion`: a technical note. `payload` `{ desc }`; no `estado`.
 * The API validates `estado` and `payload` per module (server/utils/modules.ts).
 */
export const moduleItems = pgTable.withRLS('module_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  modulo: moduleKind('modulo').notNull(),
  title: text('title').notNull(),
  estado: text('estado'),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
  orden: integer('orden').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// =============================================================================
// Portal plan, PR 5 — document library
// =============================================================================

export const docFormStatus = pgEnum('doc_form_status', DOC_STATES)

/**
 * One document of a client's project (a kind from `DOC_CATALOG`): who has it,
 * where it stands, and what has been filled in. A document nobody has touched
 * has no row; the list a client's project calls for is computed from
 * `clientes.contratado` and `clientes.docsExtra`.
 */
export const clientDocForms = pgTable.withRLS(
  'client_doc_forms',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clienteId: uuid('cliente_id')
      .notNull()
      .references(() => clientes.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    estado: docFormStatus('estado').notNull().default('pendiente'),
    /** The document's content, in the shape its template defines. */
    answers: jsonb('answers').$type<Record<string, unknown>>().notNull().default({}),
    version: integer('version').notNull().default(1),
    assignedTo: uuid('assigned_to').references(() => profiles.id, { onDelete: 'set null' }),
    authorId: uuid('author_id').references(() => profiles.id, { onDelete: 'set null' }),
    /** When it last changed state. */
    stateAt: timestamp('state_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique('client_doc_forms_cliente_kind').on(table.clienteId, table.kind)]
)

// =============================================================================
// Portal plan, PR 6 — sales workspace
// =============================================================================

export const leadInterest = pgEnum('lead_interest', LEAD_INTERESTS)
export const leadStage = pgEnum('lead_stage', LEAD_STAGES)
export const leadPayment = pgEnum('lead_payment', LEAD_PAYMENTS)

/**
 * A prospect: a company that may become a client. Origin, catalog codes and
 * appointment kinds are validated in the API against `app/config/sales.ts`.
 */
export const leads = pgTable.withRLS('leads', {
  id: uuid('id').primaryKey().defaultRandom(),
  empresa: text('empresa').notNull(),
  contacto: text('contacto').notNull().default(''),
  correo: text('correo'),
  whatsapp: text('whatsapp'),
  origen: text('origen').notNull(),
  interes: leadInterest('interes').notNull().default('tibio'),
  etapa: leadStage('etapa').notNull().default('nuevo'),
  /** Catalog codes the prospect is interested in (`SRV-…`, `MEM-…`). */
  items: text('items')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  /** The next thing to do with this prospect, and when. */
  accion: text('accion').notNull().default(''),
  fechaAccion: date('fecha_accion'),
  notas: text('notas').notNull().default(''),
  /** What was actually collected once won, MXN before IVA: the commission's base. */
  cobrado: integer('cobrado'),
  pago: leadPayment('pago').notNull().default('mensual'),
  ownerId: uuid('owner_id').references(() => profiles.id, { onDelete: 'set null' }),
  /**
   * The Client Brief this prospect filled in on the public site, before it is a
   * client: the same shape as `clientBriefs.answers`. Converting the prospect
   * copies it there.
   */
  briefAnswers: jsonb('brief_answers'),
  briefAt: timestamp('brief_at', { withTimezone: true }),
  /** The client this prospect became, once it has a portal. */
  clienteId: uuid('cliente_id').references(() => clientes.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

/** A sales appointment with a prospect. `fecha`/`hora` are Mexico City wall
 * clock, as the seller typed them. */
export const appointments = pgTable.withRLS('appointments', {
  id: uuid('id').primaryKey().defaultRandom(),
  leadId: uuid('lead_id')
    .notNull()
    .references(() => leads.id, { onDelete: 'cascade' }),
  tipo: text('tipo').notNull(),
  modalidad: text('modalidad').notNull(),
  fecha: date('fecha').notNull(),
  hora: text('hora').notNull(),
  duracion: integer('duracion').notNull().default(60),
  notas: text('notas').notNull().default(''),
  hecha: boolean('hecha').notNull().default(false),
  createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** The seller's commission percentages: one row, changed by Dirección. */
export const commissionScheme = pgTable.withRLS(
  'commission_scheme',
  {
    id: integer('id').primaryKey().default(1),
    mensual: real('mensual').notNull(),
    anual: real('anual').notNull(),
    updatedBy: uuid('updated_by').references(() => profiles.id, { onDelete: 'set null' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [check('commission_scheme_single_row', sql`${table.id} = 1`)]
)

export const campaignStatus = pgEnum('campaign_status', CAMPAIGN_STATES)
export const contentStage = pgEnum('content_stage', CONTENT_STAGES)
export const scriptStatus = pgEnum('script_status', SCRIPT_STATES)
export const shootType = pgEnum('shoot_type', SHOOT_TYPES)

/** A client's marketing campaign: what its Campañas tab lists. */
export const campaigns = pgTable.withRLS('campaigns', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  nombre: text('nombre').notNull(),
  canal: text('canal').notNull(),
  estado: campaignStatus('estado').notNull().default('planeada'),
  inicio: date('inicio'),
  resultado: text('resultado').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** One publication on a client's content calendar. Format and channel are
 * validated in the API against `app/config/production.ts`. */
export const contentPieces = pgTable.withRLS('content_pieces', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  titulo: text('titulo').notNull(),
  formato: text('formato').notNull(),
  canal: text('canal').notNull(),
  etapa: contentStage('etapa').notNull().default('idea'),
  fecha: date('fecha').notNull(),
  responsable: teamRole('responsable').notNull().default('produccion'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** The script of a piece: hook, scenes and shots, closing line. */
export const scripts = pgTable.withRLS('scripts', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  pieceId: uuid('piece_id').references(() => contentPieces.id, { onDelete: 'set null' }),
  titulo: text('titulo').notNull(),
  formato: text('formato').notNull(),
  canal: text('canal').notNull(),
  estado: scriptStatus('estado').notNull().default('borrador'),
  duracion: text('duracion').notNull().default(''),
  gancho: text('gancho').notNull().default(''),
  cta: text('cta').notNull().default(''),
  notas: text('notas').notNull().default(''),
  escenas: jsonb('escenas').$type<Scene[]>().notNull().default([]),
  createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

/** A date on the shooting calendar: a recording, a photo session or a
 * delivery. `fecha`/`hora` are Mexico City wall clock. */
export const shoots = pgTable.withRLS('shoots', {
  id: uuid('id').primaryKey().defaultRandom(),
  clienteId: uuid('cliente_id')
    .notNull()
    .references(() => clientes.id, { onDelete: 'cascade' }),
  tipo: shootType('tipo').notNull(),
  titulo: text('titulo').notNull(),
  fecha: date('fecha').notNull(),
  hora: text('hora').notNull(),
  duracion: integer('duracion').notNull(),
  lugar: text('lugar').notNull().default(''),
  notas: text('notas').notNull().default(''),
  hecho: boolean('hecho').notNull().default(false),
  createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/** Which scripts a shooting date covers. */
export const shootScripts = pgTable.withRLS(
  'shoot_scripts',
  {
    shootId: uuid('shoot_id')
      .notNull()
      .references(() => shoots.id, { onDelete: 'cascade' }),
    scriptId: uuid('script_id')
      .notNull()
      .references(() => scripts.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.shootId, table.scriptId] })]
)
