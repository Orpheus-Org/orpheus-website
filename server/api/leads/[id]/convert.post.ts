import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { isContractCode } from '../../../../app/config/docCatalog'
import { LEAD_CONVERT_ROLES } from '../../../../app/config/sales'
import { OPTIONAL_MODULES } from '../../../../app/config/workspaceNav'
import { useDatabase } from '../../../database'
import { leads } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import type { BriefAnswers } from '../../../utils/briefAnswers'
import { createClientAccount } from '../../../utils/clientAccounts'
import { loadLead, loadSales } from '../../../utils/sales'
import { validateBody } from '../../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z.object({
  /** The address the client will sign in with; the prospect's own by default. */
  correo: z.string().trim().email().optional(),
  iniciales: z.string().trim().min(1).max(3),
  tipo: z.string().trim().min(1).max(80),
  linea: z.number().int().positive(),
  modulos: z.array(z.enum(OPTIONAL_MODULES)).optional(),
})

/**
 * Turns a won prospect into a client: creates the company and invites its
 * contact (the same path as "Invitar cliente"), carries the brief it answered on
 * the site, and starts its contracted services from what was sold. Dirección
 * only: sales closes the deal, it does not open portal accounts.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...LEAD_CONVERT_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a prospect id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const lead = await loadLead(db, params.data.id)
  if (lead.clienteId) throw Errors.conflict('This prospect already is a client')
  if (lead.etapa !== 'ganado') throw Errors.conflict('Only a won prospect becomes a client')
  const correo = body.correo ?? lead.correo
  if (!correo) throw Errors.validation('The client needs an email to sign in with')

  const { correo: _correo, ...account } = body
  const created = await createClientAccount(event, {
    ...account,
    correo,
    empresa: lead.empresa,
    contacto: lead.contacto || lead.empresa,
    contratado: lead.items.filter(isContractCode),
    ...(lead.briefAnswers
      ? { brief: { answers: lead.briefAnswers as BriefAnswers, source: 'sitio' } }
      : {}),
  })
  await db
    .update(leads)
    .set({ clienteId: created.cliente.id, updatedAt: new Date() })
    .where(eq(leads.id, lead.id))

  setResponseStatus(event, 201)
  return {
    ...(await loadSales(db)),
    clienteId: created.cliente.id,
    inviteSent: created.inviteSent,
    inviteError: created.inviteError,
  }
})
