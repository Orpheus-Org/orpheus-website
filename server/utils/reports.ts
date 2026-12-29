/** A client's Reportes page in one read: indicators, weekly chart, recommendations. */
import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'

import type { ClientReport } from '../../app/config/clientModules'
import type { useDatabase } from '../database'
import { clientKpis, clientRecommendations, clientWeeklySeries } from '../database/schema'

type Db = ReturnType<typeof useDatabase>

/** An indicator as the team writes it. The trend needs at least two points to
 * be a line, and is capped so a pasted spreadsheet column cannot bloat the row. */
export const kpiSchema = z.object({
  nombre: z.string().trim().min(1).max(60),
  valor: z.string().trim().min(1).max(20),
  delta: z.string().trim().max(20).nullish(),
  serie: z.array(z.number().finite()).min(2).max(26),
})

export async function loadReport(db: Db, clienteId: string): Promise<ClientReport> {
  const [kpis, [weekly], recommendations] = await Promise.all([
    db
      .select({
        id: clientKpis.id,
        nombre: clientKpis.nombre,
        valor: clientKpis.valor,
        delta: clientKpis.delta,
        serie: clientKpis.serie,
      })
      .from(clientKpis)
      .where(eq(clientKpis.clienteId, clienteId))
      .orderBy(asc(clientKpis.orden), asc(clientKpis.createdAt)),
    db
      .select({
        titulo: clientWeeklySeries.titulo,
        unidad: clientWeeklySeries.unidad,
        datos: clientWeeklySeries.datos,
      })
      .from(clientWeeklySeries)
      .where(eq(clientWeeklySeries.clienteId, clienteId))
      .limit(1),
    db
      .select({ id: clientRecommendations.id, body: clientRecommendations.body })
      .from(clientRecommendations)
      .where(eq(clientRecommendations.clienteId, clienteId))
      .orderBy(asc(clientRecommendations.createdAt)),
  ])
  return { kpis, weekly: weekly ?? null, recommendations }
}
