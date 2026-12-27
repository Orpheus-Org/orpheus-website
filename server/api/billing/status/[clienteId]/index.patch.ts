import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { BILLING_ROLES } from '../../../../../app/config/workspaceNav'
import {
  accessIsOpen,
  OFFBOARDING_ITEMS,
  offboardingReady,
} from '../../../../../app/utils/collections'
import { useDatabase } from '../../../../database'
import { clientBillingStatus } from '../../../../database/schema'
import { defineApiHandler, Errors } from '../../../../lib'
import { sendNotice } from '../../../../lib/make'
import { logActivity } from '../../../../utils/activity'
import { requireProfile, requireTeamRole } from '../../../../utils/auth'
import { loadCliente, setBillingStatus } from '../../../../utils/collections'
import { validateBody } from '../../../../utils/validation'

const paramsSchema = z.object({ clienteId: z.string().uuid() })
const checklistSchema = z
  .object(Object.fromEntries(OFFBOARDING_ITEMS.map((item) => [item, z.boolean().optional()])))
  .strict()
const bodySchema = z
  .object({
    /** Checklist items to tick or untick. */
    checklist: checklistSchema.optional(),
    /** Hand the closing package to the client. Needs the whole checklist. */
    delivered: z.literal(true).optional(),
    /** Reopen a canceled client's account once its access has closed. */
    reactivate: z.literal(true).optional(),
  })
  .refine((b) => Object.values(b).filter((v) => v !== undefined).length === 1, {
    message: 'Send exactly one of checklist, delivered, reactivate',
  })

/** The closing of a canceled service: its hand-over checklist, delivering it,
 * and — a decision, never automatic — reactivating the account afterwards. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...BILLING_ROLES)
  const params = paramsSchema.safeParse({ clienteId: getRouterParam(event, 'clienteId') })
  if (!params.success) throw Errors.badRequest('clienteId must be a client id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const { clienteId } = params.data
  const cliente = await loadCliente(db, clienteId)
  const [status] = await db
    .select()
    .from(clientBillingStatus)
    .where(eq(clientBillingStatus.clienteId, clienteId))
    .limit(1)
  if (!status?.canceledAt) throw Errors.conflict('This client has no canceled service')

  if (body.checklist) {
    if (status.offboardedAt) throw Errors.conflict('The closing package was already delivered')
    await setBillingStatus(db, clienteId, {
      offboardingChecklist: {
        ...(status.offboardingChecklist as Record<string, boolean>),
        ...body.checklist,
      },
    })
  } else if (body.delivered) {
    if (status.offboardedAt) throw Errors.conflict('The closing package was already delivered')
    if (!offboardingReady(status.offboardingChecklist))
      throw Errors.conflict('Complete the checklist before delivering')
    await setBillingStatus(db, clienteId, { offboardedAt: new Date() })
    await logActivity(db, {
      clienteId,
      actorId: profile.userId,
      eventType: 'offboarding.delivered',
      payload: {},
    })
    await sendNotice(db, {
      cliente,
      actorId: profile.userId,
      tipo: 'offboarding.entregado',
      asunto: 'Tu entrega de cierre: Client Offboarding',
    })
  } else {
    if (accessIsOpen(status, new Date()))
      throw Errors.conflict("This client's access is still open")
    await setBillingStatus(db, clienteId, {
      firstNoticeAt: null,
      secondNoticeAt: null,
      suspendedAt: null,
      canceledAt: null,
      cancelReason: null,
      cancelDetail: null,
      accessUntil: null,
      offboardingChecklist: {},
      offboardedAt: null,
    })
    await logActivity(db, {
      clienteId,
      actorId: profile.userId,
      eventType: 'service.reactivated',
      payload: {},
    })
    await sendNotice(db, {
      cliente,
      actorId: profile.userId,
      tipo: 'acceso.reactivado',
      asunto: 'Tu acceso al portal está activo de nuevo',
    })
  }

  const [updated] = await db
    .select()
    .from(clientBillingStatus)
    .where(eq(clientBillingStatus.clienteId, clienteId))
    .limit(1)
  return updated
})
