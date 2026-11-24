import { z } from 'zod'

import { useDatabase } from '../../database'
import { approvals } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  title: z.string().min(1),
  detail: z.string().optional(),
  taskId: z.string().uuid().optional(),
})

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)
  const body = await validateBody(event, bodySchema)

  const [created] = await useDatabase().insert(approvals).values(body).returning()
  return created
})
