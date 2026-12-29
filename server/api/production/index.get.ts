import { useDatabase } from '../../database'
import { defineApiHandler } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { loadProduction, requireProduction } from '../../utils/production'

/** The content and production workspace: calendar, scripts, shooting dates,
 * campaigns and production files of every client. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  return loadProduction(useDatabase())
})
