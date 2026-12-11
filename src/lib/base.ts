import type { RequestHandler } from 'express'

/** Negocios, cotizaciones y planes viven en la base (KotizaDB): sin ella no hay dónde guardarlos. */
export const exigirBase: RequestHandler = (_req, res, next) =>
  process.env.DATABASE_URL ? next() : res.status(503).json({ error: 'Kotiza no tiene base de datos configurada.', code: 'SIN_BASE' })
