import { Router, type Response } from 'express'
import { z } from 'zod'
import { exigirCuenta } from '../lib/authoriza'
import { exigirBase } from '../lib/base'
import { prisma } from '../lib/prisma'
import { agenda, ErrorAgenda } from '../lib/agenda'
import { datos } from '../lib/negocios'
import { magenta, SECTOR_MAGENTA } from '../lib/magenta'
import { fechaValida, instante } from '../lib/horarios'

/**
 * Agenda del negocio (con su cuenta): horarios, ratos bloqueados y citas.
 * Encenderla y crear citas pide un plan con agenda (Negocio o Pro); atender
 * las que ya existen, no: si el plan baja, no se le pierde ningún cliente.
 */
export const rutasAgenda = Router({ mergeParams: true })

rutasAgenda.use(exigirCuenta, exigirBase)

export const fecha = z.string().refine(fechaValida, 'Fecha inválida')
export const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora inválida')
const uuid = z.string().uuid()

const franja = z.object({ desde: hora, hasta: z.union([hora, z.literal('24:00')]) }).refine((f) => f.desde < f.hasta, 'La franja termina antes de empezar')
const config = z.object({
  activa: z.boolean(),
  dias: z.record(z.string().regex(/^[0-6]$/), z.array(franja).max(4)),
  cupos: z.number().int().min(1).max(50),
  paso: z.union([z.literal(15), z.literal(20), z.literal(30), z.literal(60)]),
  anticipacion: z.number().int().min(0).max(336),
  diasAdelante: z.number().int().min(1).max(90),
  duracionBase: z.number().int().min(5).max(720),
  duraciones: z.record(z.string().max(30), z.number().int().min(5).max(720)).refine((d) => Object.keys(d).length <= 300),
  avisos: z.boolean().default(true),
}).refine((c) => !c.activa || Object.values(c.dias).some((f) => f.length), 'Pon al menos un día de atención')

/** Los errores de agenda van con su código para que la app sepa qué ofrecer. */
export const responderError = (e: unknown, res: Response) => {
  if (!(e instanceof ErrorAgenda)) return false
  res.status(409).json({ error: e.message, code: e.codigo })
  return true
}

const SIN_PLAN = { error: 'La agenda viene en los planes Negocio y Pro.', code: 'PLAN_SIN_AGENDA' }

rutasAgenda.use(async (req, res, next) => {
  try {
    const id = uuid.safeParse((req.params as { id?: string }).id)
    const n = id.success ? await datos.negocio(req.cuenta!.id, id.data) : null
    if (!n) return void res.status(404).json({ error: 'Negocio no encontrado' })
    res.locals.negocioId = n.id
    res.locals.sector = n.sector
    next()
  } catch (e) { next(e) }
})

const conAgenda = async (cuentaId: string) => (await datos.planDe(cuentaId))?.agenda ?? false
const FECHA = (d: { inicio: Date; fin: Date; id: string; motivo: string | null }) => ({ ...d, inicio: d.inicio.toISOString(), fin: d.fin.toISOString() })

rutasAgenda.get('/agenda', async (req, res, next) => {
  try {
    const id = res.locals.negocioId as string
    const [c, b, disponible] = await Promise.all([agenda.config(id), agenda.bloqueos(id), conAgenda(req.cuenta!.id)])
    res.json({ disponible, config: c, bloqueos: b.map(FECHA), magenta: await magenta.conectado(prisma, id) })
  } catch (e) { next(e) }
})

rutasAgenda.put('/agenda', async (req, res, next) => {
  try {
    const c = config.parse(req.body)
    if (c.activa && !(await conAgenda(req.cuenta!.id))) return void res.status(403).json(SIN_PLAN)
    res.json(await agenda.guardarConfig(res.locals.negocioId, c))
  } catch (e) { next(e) }
})

const bloqueo = z.object({ desde: z.object({ fecha, hora }), hasta: z.object({ fecha, hora }), motivo: z.string().trim().max(80).nullable().default(null) })
  .transform((b) => ({ inicio: instante(b.desde.fecha, b.desde.hora), fin: instante(b.hasta.fecha, b.hasta.hora), motivo: b.motivo || null }))
  .refine((b) => b.inicio < b.fin, 'El bloqueo termina antes de empezar')

rutasAgenda.post('/bloqueos', async (req, res, next) => {
  try { res.status(201).json(FECHA(await agenda.bloquear(res.locals.negocioId, bloqueo.parse(req.body)))) } catch (e) { next(e) }
})

rutasAgenda.delete('/bloqueos/:bid', async (req, res, next) => {
  try {
    const bid = uuid.safeParse(req.params.bid)
    if (!bid.success || !(await agenda.desbloquear(res.locals.negocioId, bid.data))) return void res.status(404).json({ error: 'Bloqueo no encontrado' })
    res.status(204).end()
  } catch (e) { next(e) }
})

const rango = z.object({ desde: fecha, hasta: fecha })

rutasAgenda.get('/citas', async (req, res, next) => {
  try {
    const r = rango.parse(req.query)
    res.json(await agenda.citas(res.locals.negocioId, instante(r.desde, '00:00'), new Date(instante(r.hasta, '00:00').getTime() + 86_400_000)))
  } catch (e) { next(e) }
})

export const celular = z.string().trim().max(20).nullable().default(null).transform((v) => (v ? v.replace(/[^\d+]/g, '') || null : null))
/** Opcional; vacío = sin correo */
export const correo = z.preprocess((v) => (typeof v === 'string' && !v.trim() ? null : v), z.string().trim().toLowerCase().max(120).email('Revisa el correo').nullable().default(null))
/** Dónde se hace el trabajo; vacío = en el negocio */
export const direccion = z.string().trim().max(200).nullable().default(null).transform((v) => v || null)
const nueva = z.object({
  fecha, hora,
  minutos: z.number().int().min(5).max(720),
  cliente: z.object({ nombre: z.string().trim().min(2).max(80), celular, correo }),
  direccion,
  servicios: z.string().trim().max(500).default(''),
  nota: z.string().trim().max(500).nullable().default(null),
  cotizacionId: uuid.nullable().default(null),
  forzar: z.boolean().default(false),
})

rutasAgenda.post('/citas', async (req, res, next) => {
  try {
    const d = nueva.parse(req.body)
    if (!(await conAgenda(req.cuenta!.id))) return void res.status(403).json(SIN_PLAN)
    res.status(201).json(await agenda.crear(res.locals.negocioId, d))
  } catch (e) { if (!responderError(e, res)) next(e) }
})

const accion = z.union([
  z.object({ accion: z.enum(['confirmar', 'cancelar', 'atendida', 'no-asistio']), forzar: z.boolean().default(false) }),
  z.object({ accion: z.literal('mover'), fecha, hora, forzar: z.boolean().default(false) }),
])

rutasAgenda.patch('/citas/:cid', async (req, res, next) => {
  try {
    const { forzar, ...a } = accion.parse(req.body)
    const cid = uuid.safeParse(req.params.cid)
    const c = cid.success ? await agenda.cambiar(res.locals.negocioId, cid.data, a, forzar) : null
    if (!c) return void res.status(404).json({ error: 'Cita no encontrada' })
    res.json(c)
  } catch (e) { if (!responderError(e, res)) next(e) }
})

/** Conexión con Magenta. La cuenta es la misma en las dos apps: no se piden claves. */
const estadoMagenta = async (cuentaId: string, id: string, sector: string) => {
  if (sector !== SECTOR_MAGENTA) return { estado: 'no-aplica' as const, activa: false, nombre: null }
  const [activa, c] = await Promise.all([magenta.conectado(prisma, id), magenta.cuenta(cuentaId)])
  return { estado: !c ? 'sin-respuesta' as const : c.usa ? 'lista' as const : 'sin-cuenta' as const, activa, nombre: c?.nombre ?? null }
}

rutasAgenda.get('/magenta', async (req, res, next) => {
  try { res.json(await estadoMagenta(req.cuenta!.id, res.locals.negocioId, res.locals.sector)) } catch (e) { next(e) }
})

/** Para que el negocio vea por qué esas horas no se ofrecen. */
rutasAgenda.get('/magenta/ocupadas', async (req, res, next) => {
  try {
    const r = rango.parse(req.query)
    const lista = await magenta.ocupadas(res.locals.negocioId, instante(r.desde, '00:00'), new Date(instante(r.hasta, '00:00').getTime() + 86_400_000))
    res.json(lista.map((o) => ({ inicio: o.inicio.toISOString(), fin: o.fin.toISOString(), orden: o.orden })))
  } catch (e) { next(e) }
})

rutasAgenda.put('/magenta', async (req, res, next) => {
  try {
    const { activa } = z.object({ activa: z.boolean() }).parse(req.body)
    // Apagarla siempre se puede; para encenderla Magenta tiene que reconocer la cuenta
    const e = await estadoMagenta(req.cuenta!.id, res.locals.negocioId, res.locals.sector)
    if (activa && e.estado !== 'lista') {
      const error = { 'no-aplica': 'Magenta es para negocios de mantenimiento y reparaciones.', 'sin-cuenta': 'Todavía no usas Magenta. Entra una vez con tu cuenta CycloNet y vuelve.', 'sin-respuesta': 'Magenta no responde en este momento. Intenta en unos minutos.' }[e.estado]
      return void res.status(e.estado === 'sin-respuesta' ? 503 : 409).json({ error, code: 'MAGENTA' })
    }
    await magenta.conectar(res.locals.negocioId, activa)
    res.json({ ...e, activa })
  } catch (e) { next(e) }
})
