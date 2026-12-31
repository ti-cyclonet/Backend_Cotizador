import { prisma } from './prisma'

const DIA_MS = 24 * 60 * 60 * 1000

interface Actividad { userId: string; lastAt: Date; events7: number; events30: number }

/**
 * Uso de Kotiza para el inicio de Authoriza: cotizaciones y citas de cada
 * negocio (y la última vez que lo editó), por la cuenta que lo paga.
 */
export async function metricasEcosistema(ahora = new Date()) {
  const hace7 = new Date(ahora.getTime() - 7 * DIA_MS), hace30 = new Date(ahora.getTime() - 30 * DIA_MS)
  const [activity, quotes30, appointments30, businesses] = await Promise.all([
    prisma.$queryRaw<Actividad[]>`
      SELECT COALESCE(c."tenantId", c.id) AS "userId", MAX(e.at) AS "lastAt",
             (COUNT(*) FILTER (WHERE e.at >= ${hace7}))::int AS "events7",
             (COUNT(*) FILTER (WHERE e.at >= ${hace30}))::int AS "events30"
        FROM (
          SELECT id AS nid, "actualizadoEn" AS at FROM "Negocio"
          UNION ALL SELECT "negocioId", "creadoEn" FROM "Cotizacion"
          UNION ALL SELECT "negocioId", "creadoEn" FROM "Cita"
        ) e
        JOIN "Negocio" n ON n.id = e.nid
        JOIN "Cuenta" c ON c.id = n."cuentaId"
       GROUP BY 1`,
    prisma.cotizacion.count({ where: { creadoEn: { gte: hace30 } } }),
    prisma.cita.count({ where: { creadoEn: { gte: hace30 } } }),
    prisma.negocio.count(),
  ])
  return {
    application: 'Kotiza',
    startedAt: new Date(ahora.getTime() - process.uptime() * 1000).toISOString(),
    activity,
    metrics: { quotes30, appointments30, businesses },
  }
}
