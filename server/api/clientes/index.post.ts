import { z } from 'zod'

import { OPTIONAL_MODULES, PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { defineApiHandler } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { buildBriefAnswersSchema } from '../../utils/briefAnswers'
import { createClientAccount } from '../../utils/clientAccounts'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  empresa: z.string().min(1),
  contacto: z.string().min(1),
  correo: z.string().email(),
  iniciales: z.string().min(1).max(3),
  tipo: z.string().min(1),
  linea: z.number().int().positive(),
  /** Optional portal sections to turn on from the start; changeable later with
   * `PATCH /api/clientes/[id]`. */
  modulos: z.array(z.enum(OPTIONAL_MODULES)).optional(),
  /**
   * Optional — an admin can fill the client's own Client Brief on their
   * behalf right when creating the account (e.g. transcribing answers a lead
   * already gave through the public `/brief` wizard, which only reaches an
   * external webhook today, not this database). `correo` above stays the
   * single "email the client will use to access the portal" — independent of
   * whatever `answers.correo` the brief itself records, which may be a
   * different contact.
   */
  answers: buildBriefAnswersSchema().optional(),
})

/**
 * Creates a client company and invites its contact (`createClientAccount`): the
 * row is created even when the invite cannot be sent, and `inviteSent: false`
 * (+ `inviteError`) tells the admin console to invite manually later.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const { answers, ...body } = await validateBody(event, bodySchema)
  return createClientAccount(event, {
    ...body,
    ...(answers && { brief: { answers, source: 'admin' } }),
  })
})
