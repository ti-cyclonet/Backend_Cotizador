import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { catalogo } from '../lib/catalogo'
import { exigirBase } from '../lib/base'
import { fotos } from '../lib/fotos'
import { datos } from '../lib/negocios'
import { agenda } from '../lib/agenda'
import { correo, direccion, fecha, hora, responderError } from './agenda'

/**
 * Página pública de cada negocio (la que abre el QR). No pide cuenta: el
 * cliente final cotiza sin registrarse. Solo sale lo que el cliente necesita.
 */
export const publico = Router()

publico.use(exigirBase)

/** En eventos se cotiza por persona o por silla. El mismo tope de la app (MAXIMO_CANTIDAD). */
const MAX_CANTIDAD = 5000

const slug = (s: unknown) => String(s).slice(0, 60)

publico.get('/:slug', async (req, res, next) => {
  try {
    const r = await datos.porSlug(slug(req.params.slug))
    if (!r) return res.status(404).json({ error: 'Este cotizador no existe o ya no está disponible' })
    const { negocio: n } = r
    if (!r.activo) return res.status(423).json({ error: `${n.nombre || 'Este negocio'} tiene su cotizador en pausa por ahora`, code: 'PAUSADO' })

    const [sector, todas, conFoto] = await Promise.all([
      catalogo.sector(n.sector),
      catalogo.unidades(n.sector, { especialidades: [] }),
      fotos.de(n),
    ])
    const unidades = (todas ?? [])
      .filter((u) => u.codigo in n.unidades)
      .map((u) => ({
        codigo: u.codigo, nombre: u.nombre, resumen: u.resumen, unidad: u.unidad,
        tipo: u.tipo, modo: u.modo, categoria: u.categoria, precio: n.unidades[u.codigo],
        // Versión de su foto: con ella se arma la dirección /fotos/:codigo?v=
        ...(conFoto[u.codigo] ? { foto: conFoto[u.codigo] } : {}),
      }))

    res.set('Cache-Control', 'no-store')
    res.json({
      slug: n.slug,
      nombre: n.nombre,
      marca: n.marca,
      whatsapp: n.whatsapp,
      // Solo si el negocio la encendió
      presentacion: n.presentacion?.activa ? n.presentacion : null,
      // La publicidad de un prestador turístico debe llevar su RNT (Ley 300 de 1996 y Ley 2068 de 2020)
      rnt: (n.sector === 'turismo' && n.presentacion?.rnt) || null,
      sector: n.sector,
      categorias: sector?.categorias ?? [],
      unidades,
      marcaKotiza: r.plan.marcaKotiza,
      // Pasado el límite del mes la cotización igual llega al WhatsApp, pero no se guarda
      recibe: r.recibe,
      // El cliente puede pedir cita al terminar
      agenda: r.agenda,
      pideDireccion: r.pideDireccion,
    })
  } catch (e) { next(e) }
})

/** Foto de un servicio: ?v=versión, y ?t=mini para la de la lista */
publico.get('/:slug/fotos/:codigo', async (req, res, next) => {
  try {
    const f = await fotos.ver(slug(req.params.slug), String(req.params.codigo).slice(0, 30), req.query.t === 'mini')
    if (!f) return res.status(404).json({ error: 'Foto no encontrada' })
    // Con su versión en la dirección nunca cambia: el navegador no la vuelve a pedir
    res.set('Cache-Control', req.query.v === f.version ? 'public, max-age=31536000, immutable' : 'no-cache')
    // La página está en otro dominio
    res.set('Cross-Origin-Resource-Policy', 'cross-origin')
    res.type(f.tipo).send(Buffer.from(f.datos))
  } catch (e) { next(e) }
})

/** Horas libres para lo que eligió: ?servicios=COD-001:2,COD-002:1 */
publico.get('/:slug/horarios', async (req, res, next) => {
  try {
    const r = await datos.porSlug(slug(req.params.slug))
    if (!r) return res.status(404).json({ error: 'Este cotizador no existe o ya no está disponible' })
    res.set('Cache-Control', 'no-store')
    if (!r.agenda) return res.json({ duracion: 0, dias: [] })
    const servicios = String(req.query.servicios ?? '').slice(0, 4000).split(',').slice(0, 60).filter(Boolean).map((s) => {
      // Un paquete se llama "paquete:categoria": la cantidad va después de los últimos dos puntos
      const i = s.lastIndexOf(':')
      return { id: s.slice(0, i), cantidad: Math.min(MAX_CANTIDAD, Math.max(1, Number.parseInt(s.slice(i + 1), 10) || 1)) }
    })
    res.json(await agenda.horarios(r.negocio, servicios))
  } catch (e) { next(e) }
})

const linea = z.object({ nombre: z.string().trim().min(1).max(120), cantidad: z.number().int().min(1).max(MAX_CANTIDAD), precio: z.number().finite().min(0).max(500_000_000) })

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
  // Si además pide cita (entonces el celular es obligatorio)
  cita: z.object({
    fecha, hora,
    servicios: z.array(z.object({ id: z.string().min(1).max(80), cantidad: z.number().int().min(1).max(MAX_CANTIDAD) })).min(1).max(60),
    // Opcional: para confirmarle y recordarle
    correo,
    direccion,
  }).nullable().default(null),
}).refine((c) => !c.cita || (c.cliente.celular ?? '').replace(/\D/g, '').length >= 7, 'Para la cita necesitamos tu celular')

/** Un mismo celular no debería mandar más de unas cuantas cotizaciones seguidas. */
const freno = rateLimit({ windowMs: 10 * 60_000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false })

publico.post('/:slug/cotizaciones', freno, async (req, res, next) => {
  try {
    const r = await datos.porSlug(slug(req.params.slug))
    if (!r || !r.activo) return res.status(404).json({ error: 'Este cotizador no está disponible' })
    const { acepta: _a, cita, ...c } = cotizacion.parse(req.body)
    if (!r.recibe) return res.json({ guardada: false, motivo: 'LIMITE_MES' })
    if (cita) {
      if (!r.agenda) return res.status(409).json({ error: 'Este negocio no está recibiendo citas por ahora. Envía tu solicitud sin cita.', code: 'SIN_AGENDA' })
      const con = await datos.nuevaConCita(r.negocio, c, cita)
      return res.status(201).json({ guardada: true, id: con.cotizacionId, cita: { clave: con.cita.clave, inicio: con.cita.inicio, fin: con.cita.fin } })
    }
    const nueva = await datos.nuevaCotizacion(r.negocio.id, c)
    res.status(201).json({ guardada: true, id: nueva.id })
  } catch (e) { if (!responderError(e, res)) next(e) }
})
