import { Router } from 'express'
import { z } from 'zod'
import { exigirCuenta } from '../lib/authoriza'
import { exigirBase } from '../lib/base'
import { datos, LimitePlan, type Negocio } from '../lib/negocios'

/**
 * Los negocios de la cuenta: cada uno es un cotizador con su catálogo, su
 * marca, su QR y sus cotizaciones. Cuántos puede tener depende del plan.
 */
export const negocios = Router()

negocios.use(exigirCuenta, exigirBase)

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color inválido')
const id = z.string().uuid('Negocio inválido')

const esquema = z.object({
  nombre: z.string().trim().max(60).default(''),
  sector: z.string().trim().min(1).max(40),
  // Ciudad donde atiende: con ella Kotiza sugiere los precios de su zona
  ciudad: z.string().trim().max(60).nullable().default(null).transform((v) => v || null),
  especialidades: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  // Recargos en porcentaje pueden ser negativos (descuentos)
  unidades: z.record(z.string().max(30), z.number().finite().min(-100).max(500_000_000))
    .refine((u) => Object.keys(u).length > 0 && Object.keys(u).length <= 300, 'El catálogo debe tener entre 1 y 300 unidades'),
  marca: z.object({
    // Logo reducido en el navegador (WebP de 384 px); el tope evita guardar imágenes enormes
    logo: z.string().max(400_000).regex(/^data:image\/(png|jpeg|webp);base64,/, 'Logo inválido').nullable().default(null),
    principal: color,
    acento: color,
  }),
  // Portada antes de cotizar; null = sin portada; sin el campo (app vieja) no se toca
  presentacion: z.object({
    activa: z.boolean(),
    titulo: z.string().trim().max(80).default(''),
    texto: z.string().trim().max(500).default(''),
    // Foto reducida en el navegador (WebP de 1080 px); el tope evita guardar imágenes enormes
    portada: z.string().max(700_000).regex(/^data:image\/(png|jpeg|webp);base64,/, 'Portada inválida').nullable().default(null),
    destacados: z.array(z.string().trim().min(1).max(60)).max(4).default([]),
    direccion: z.string().trim().max(120).default(''),
    horario: z.string().trim().max(120).default(''),
    boton: z.string().trim().max(30).default(''),
    rnt: z.string().trim().max(20).regex(/^\d*$/, 'El RNT solo lleva números').default(''),
  }).nullable().optional(),
  whatsapp: z.string().trim().max(20).nullable().default(null)
    .transform((v) => (v ? v.replace(/\D/g, '') : null))
    .refine((v) => v === null || (v.length >= 7 && v.length <= 15), 'Número de WhatsApp inválido'),
})

/** Lo que vuelve al dueño (sin el id de la cuenta). */
const vista = ({ cuentaId: _c, ...n }: Negocio) => n

negocios.get('/', async (req, res, next) => {
  try { res.json((await datos.negocios(req.cuenta!.id)).map(vista)) } catch (e) { next(e) }
})

negocios.put('/:id', async (req, res, next) => {
  try {
    const n = await datos.guardar(req.cuenta!, id.parse(req.params.id), esquema.parse(req.body))
    res.json(vista(n))
  } catch (e) {
    if (e instanceof LimitePlan) return res.status(403).json({ error: e.message, code: e.codigo })
    next(e)
  }
})

negocios.delete('/:id', async (req, res, next) => {
  try {
    const ok = await datos.borrar(req.cuenta!.id, id.parse(req.params.id))
    if (!ok) return res.status(404).json({ error: 'Negocio no encontrado' })
    res.status(204).end()
  } catch (e) { next(e) }
})

negocios.get('/:id/cotizaciones', async (req, res, next) => {
  try {
    const n = await datos.negocio(req.cuenta!.id, id.parse(req.params.id))
    if (!n) return res.status(404).json({ error: 'Negocio no encontrado' })
    res.json(await datos.cotizaciones(n.id))
  } catch (e) { next(e) }
})

const cambioEstado = z.object({ estado: z.enum(['nueva', 'en-chat', 'cerrada', 'descartada']) })

negocios.patch('/:id/cotizaciones/:cid', async (req, res, next) => {
  try {
    const n = await datos.negocio(req.cuenta!.id, id.parse(req.params.id))
    if (!n) return res.status(404).json({ error: 'Negocio no encontrado' })
    const c = await datos.estadoCotizacion(n.id, String(req.params.cid).slice(0, 40), cambioEstado.parse(req.body).estado)
    if (!c) return res.status(404).json({ error: 'Cotización no encontrada' })
    res.json(c)
  } catch (e) { next(e) }
})
