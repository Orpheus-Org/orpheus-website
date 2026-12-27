import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { toDay } from '../../../app/utils/collections'
import { useDatabase } from '../../database'
import { clientBriefs } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { loadClientDocs } from '../../utils/docForms'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid() })

/**
 * One client's documents for the team: what it contracted, every document its
 * project calls for with who has it and where it stands, and whether the client
 * has answered its brief (the first thing the commercial documents build on).
 * Team only; a client never sees this list.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)
  const { clienteId } = validateQuery(event, querySchema)

  const db = useDatabase()
  const [docs, [brief]] = await Promise.all([
    loadClientDocs(db, clienteId),
    db
      .select({ status: clientBriefs.status, submittedAt: clientBriefs.submittedAt })
      .from(clientBriefs)
      .where(eq(clientBriefs.clienteId, clienteId)),
  ])
  return {
    ...docs,
    me: profile.userId,
    brief: {
      respondido: brief?.status === 'submitted',
      fecha: brief?.submittedAt ? toDay(brief.submittedAt) : null,
    },
  }
})
