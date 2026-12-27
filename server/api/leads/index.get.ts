import { useDatabase } from '../../database'
import { defineApiHandler } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { loadSales, requireSales } from '../../utils/sales'

/** The whole sales workspace: prospects, appointments and the commission
 * percentages. For Ventas and Dirección. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireSales(profile)
  return loadSales(useDatabase())
})
