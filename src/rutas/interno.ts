import { timingSafeEqual } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { exigirBase } from '../lib/base'
import { agenda } from '../lib/agenda'
import { metricasEcosistema } from '../lib/metricas'

/** Rutas entre backends: con INTERNAL_API_KEY en x-internal-key, no con la sesión de una persona. */
export const interno = Router()

const claveValida = (dada: unknown) => {
  const a = Buffer.from(typeof dada === 'string' ? dada : ''), b = Buffer.from(process.env.INTERNAL_API_KEY || '')
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b)
}

interno.use((req, res, next) => (claveValida(req.headers['x-internal-key']) ? next() : void res.status(401).json({ error: 'No autorizado' })), exigirBase)

const orden = z.object({
  authorizaUserId: z.string().min(1).max(100),
  status: z.enum(['SCHEDULED', 'CANCELLED', 'COMPLETED']),
  scheduledAt: z.string().datetime().nullable(),
  durationMinutes: z.number().int().min(5).max(1440).nullable(),
})

/** Una cita que ya no existe o que está desconectada responde bien: Magenta no tiene que insistir. */
interno.put('/magenta/citas/:id', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id)
    const d = orden.parse(req.body)
    res.json({ aplicada: await agenda.desdeMagenta(id, { cuentaId: d.authorizaUserId, estado: d.status, inicio: d.scheduledAt ? new Date(d.scheduledAt) : null, minutos: d.durationMinutes }) })
  } catch (e) { next(e) }
})

/** Uso y cifras de Kotiza para el inicio de Authoriza. */
interno.get('/metrics', async (_req, res, next) => {
  try { res.json(await metricasEcosistema()) } catch (e) { next(e) }
})
