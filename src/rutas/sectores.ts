import { Router } from 'express'
import { z } from 'zod'
import { catalogo } from '../lib/catalogo'

export const sectores = Router()

/** Lista de sectores (los inactivos salen como "próximamente"). */
sectores.get('/', async (_req, res, next) => {
  try { res.json(await catalogo.sectores()) } catch (e) { next(e) }
})

/** Un sector con sus especialidades y categorías. */
sectores.get('/:slug', async (req, res, next) => {
  try {
    const sector = await catalogo.sector(req.params.slug)
    if (!sector) return res.status(404).json({ error: 'Sector no encontrado' })
    res.json(sector)
  } catch (e) { next(e) }
})

const filtros = z.object({
  especialidades: z.string().max(400).optional()
    .transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20) : [])),
  categoria: z.string().max(60).optional(),
  q: z.string().trim().max(80).optional(),
})

/**
 * Unidades constructivas de un sector.
 * ?especialidades=medicina-general,laboratorio → solo las de esas especialidades;
 * cada una dice si viene sugerida (marcada por defecto) para esa selección.
 */
sectores.get('/:slug/unidades', async (req, res, next) => {
  try {
    const lista = await catalogo.unidades(req.params.slug, filtros.parse(req.query))
    if (!lista) return res.status(404).json({ error: 'Sector no encontrado' })
    res.json(lista)
  } catch (e) { next(e) }
})
