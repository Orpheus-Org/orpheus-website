import { z } from 'zod'

import { useDatabase } from '../../database'
import { taskOwner, taskPriority, tasks } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  owner: z.enum(taskOwner.enumValues),
  title: z.string().min(1),
  detail: z.string().optional(),
  /** Why the team is asking — shown to the client as "Para qué". */
  reason: z.string().trim().max(400).optional(),
  points: z.number().int().nonnegative().optional(),
  dueDate: z.coerce.date().optional(),
  linea: z.number().int().optional(),
  assignedTo: z.string().uuid().optional(),
  priority: z.enum(taskPriority.enumValues).optional(),
  internalOnly: z.boolean().optional(),
})

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)
  const body = await validateBody(event, bodySchema)

  const [created] = await useDatabase().insert(tasks).values(body).returning()
  return created
})
