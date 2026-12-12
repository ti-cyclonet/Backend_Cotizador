import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { catalogo } from '../lib/catalogo'
import { exigirBase } from '../lib/base'
import { datos } from '../lib/negocios'

/**
 * Página pública de cada negocio (la que abre el QR). No pide cuenta: el
 * cliente final cotiza sin registrarse. Solo sale lo que el cliente necesita.
 */
export const publico = Router()

publico.use(exigirBase)

const slug = (s: unknown) => String(s).slice(0, 60)

publico.get('/:slug', async (req, res, next) => {
  try {
    const r = await datos.porSlug(slug(req.params.slug))
    if (!r) return res.status(404).json({ error: 'Este cotizador no existe o ya no está disponible' })
    const { negocio: n } = r
    if (!r.activo) return res.status(423).json({ error: `${n.nombre || 'Este negocio'} tiene su cotizador en pausa por ahora`, code: 'PAUSADO' })

    const [sector, todas] = await Promise.all([
      catalogo.sector(n.sector),
      catalogo.unidades(n.sector, { especialidades: [] }),
    ])
    const unidades = (todas ?? [])
      .filter((u) => u.codigo in n.unidades)
      .map((u) => ({
        codigo: u.codigo, nombre: u.nombre, resumen: u.resumen, unidad: u.unidad,
        tipo: u.tipo, modo: u.modo, categoria: u.categoria, precio: n.unidades[u.codigo],
      }))

    res.set('Cache-Control', 'no-store')
    res.json({
      slug: n.slug,
      nombre: n.nombre,
      marca: n.marca,
      whatsapp: n.whatsapp,
      // Solo si el negocio la encendió
      presentacion: n.presentacion?.activa ? n.presentacion : null,
      sector: n.sector,
      categorias: sector?.categorias ?? [],
      unidades,
      marcaKotiza: r.plan.marcaKotiza,
      // Pasado el límite del mes la cotización igual llega al WhatsApp, pero no se guarda
      recibe: r.recibe,
    })
  } catch (e) { next(e) }
})

const linea = z.object({ nombre: z.string().trim().min(1).max(120), cantidad: z.number().int().min(1).max(99), precio: z.number().finite().min(0).max(500_000_000) })

const cotizacion = z.object({
  cliente: z.object({
    nombre: z.string().trim().min(2).max(80),
    celular: z.string().trim().max(20).nullable().default(null).transform((v) => (v ? v.replace(/[^\d+]/g, '') || null : null)),
  }),
  items: z.array(linea).min(1).max(60),
  ajustes: z.array(z.object({ nombre: z.string().trim().min(1).max(120), valor: z.string().trim().max(40) })).max(20).default([]),
  total: z.number().finite().min(0).max(5_000_000_000),
  rango: z.tuple([z.number().finite().min(0), z.number().finite().min(0)]),
  nota: z.string().trim().max(500).nullable().default(null),
  // El cliente aceptó el tratamiento de sus datos antes de enviar
  acepta: z.literal(true),
})

/** Un mismo celular no debería mandar más de unas cuantas cotizaciones seguidas. */
const freno = rateLimit({ windowMs: 10 * 60_000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false })

publico.post('/:slug/cotizaciones', freno, async (req, res, next) => {
  try {
    const r = await datos.porSlug(slug(req.params.slug))
    if (!r || !r.activo) return res.status(404).json({ error: 'Este cotizador no está disponible' })
    const { acepta: _a, ...c } = cotizacion.parse(req.body)
    if (!r.recibe) return res.json({ guardada: false, motivo: 'LIMITE_MES' })
    const nueva = await datos.nuevaCotizacion(r.negocio.id, c)
    res.status(201).json({ guardada: true, id: nueva.id })
  } catch (e) { next(e) }
})
