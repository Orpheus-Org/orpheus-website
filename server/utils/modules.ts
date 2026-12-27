/**
 * The automation modules' rows (`module_items`): what each module's row must
 * look like, and who may read a client's module.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'

import {
  FLOW_STATES,
  MODULE_KINDS,
  type ModuleKind,
  TEST_RESULTS,
} from '../../app/config/clientModules'
import type { useDatabase } from '../database'
import { clientes } from '../database/schema'
import { Errors } from '../lib'
import type { AuthedProfile } from './auth'
import { requireClienteAccess } from './auth'

type Db = ReturnType<typeof useDatabase>

const title = z.string().trim().min(1).max(120)

/** A whole row of each module, as the API accepts and returns it. */
export const MODULE_ITEM_SCHEMAS = {
  flujos: z.object({
    title,
    estado: z.enum(FLOW_STATES).default('borrador'),
    payload: z.object({
      /** How often it ran, as the team writes it ("318 esta semana"). */
      ejec: z.string().trim().max(60).default(''),
      pasos: z.array(z.string().trim().min(1).max(60)).min(1).max(12),
    }),
  }),
  pruebas: z.object({
    title,
    estado: z.enum(TEST_RESULTS).default('pendiente'),
    payload: z.object({ flujo: z.string().trim().max(120).default('') }).default({}),
  }),
  documentacion: z.object({
    title,
    estado: z.null().default(null),
    payload: z.object({ desc: z.string().trim().max(400).default('') }).default({}),
  }),
} as const

export function parseModuleKind(value: string | undefined): ModuleKind {
  const parsed = z.enum(MODULE_KINDS).safeParse(value)
  if (!parsed.success) throw Errors.notFound('Unknown module')
  return parsed.data
}

/** Validates a row for `modulo`; a refusal names the field (422). */
export function parseModuleItem(modulo: ModuleKind, input: unknown) {
  const parsed = MODULE_ITEM_SCHEMAS[modulo].safeParse(input)
  if (!parsed.success)
    throw Errors.validation(
      parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    )
  return parsed.data
}

/**
 * Whether `profile` may read `modulo` of this client. The team always can (it
 * prepares a module before turning it on); a client only its own, and only a
 * module turned on for its project — otherwise the module does not exist for it.
 */
export async function requireModuleRead(
  db: Db,
  profile: AuthedProfile,
  clienteId: string,
  modulo: ModuleKind
) {
  requireClienteAccess(profile, clienteId)
  const [cliente] = await db
    .select({ modulos: clientes.modulos })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
    .limit(1)
  if (!cliente) throw Errors.notFound('Client not found')
  if (profile.role === 'cliente' && !cliente.modulos.includes(modulo))
    throw Errors.notFound('This module is not part of the project')
}
