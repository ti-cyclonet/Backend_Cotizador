import { Router } from 'express'
import { z } from 'zod'
import { catalogo } from '../lib/catalogo'
import { conPreciosAprendidos } from '../lib/precios'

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
  ciudad: z.string().trim().max(60).optional(),
})

/**
 * Unidades constructivas de un sector.
 * ?especialidades=medicina-general,laboratorio → solo las de esas especialidades;
 * cada una dice si viene sugerida (marcada por defecto) para esa selección.
 * ?ciudad=Medellín → el precio sugerido es el que Kotiza aprendió de los
 * negocios de esa ciudad (o del país) cuando ya hay suficientes.
 */
sectores.get('/:slug/unidades', async (req, res, next) => {
  try {
    const { ciudad, ...f } = filtros.parse(req.query)
    const lista = await catalogo.unidades(req.params.slug, f)
    if (!lista) return res.status(404).json({ error: 'Sector no encontrado' })
    res.json(process.env.DATABASE_URL ? await conPreciosAprendidos(req.params.slug, lista, ciudad) : lista)
  } catch (e) { next(e) }
})
