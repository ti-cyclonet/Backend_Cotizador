import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { exigirBase } from '../lib/base'
import { agenda, aCita, sePuedeMover } from '../lib/agenda'
import type { MarcaNegocio, Presentacion } from '../lib/negocios'
import { fecha, hora, responderError } from './agenda'

/**
 * La cita desde el enlace del cliente. No pide cuenta: la clave del enlace es
 * larga y al azar. Con ella ve su cita, la cancela o pide otra hora.
 */
export const citas = Router()

citas.use(exigirBase, (_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })

type Fila = NonNullable<Awaited<ReturnType<typeof agenda.porClave>>>

const NO_EXISTE = { error: 'Esta cita no existe. Revisa el enlace.' }
const buscar = (clave: unknown) => agenda.porClave(String(clave).slice(0, 60))

const vista = (f: Fila) => {
  const { negocio: n, ...fila } = f
  const c = aCita(fila)
  return {
    inicio: c.inicio, fin: c.fin, estado: c.estado, canceloCliente: c.canceloCliente, vence: c.vence,
    cliente: c.cliente.nombre, servicios: c.servicios,
    // Sin mostrar la dirección: el enlace se puede compartir
    avisaCorreo: !!c.cliente.correo,
    sePuedeMover: sePuedeMover(fila),
    sePuedeCancelar: (c.estado === 'pendiente' || c.estado === 'confirmada') && fila.inicio.getTime() > Date.now(),
    negocio: {
      nombre: n.nombre, slug: n.slug, whatsapp: n.whatsapp, marca: n.marca as unknown as MarcaNegocio,
      direccion: (n.presentacion as unknown as Presentacion | null)?.direccion || null,
    },
  }
}

citas.get('/:clave', async (req, res, next) => {
  try {
    const f = await buscar(req.params.clave)
    if (!f) return void res.status(404).json(NO_EXISTE)
    res.json(vista(f))
  } catch (e) { next(e) }
})

citas.get('/:clave/horarios', async (req, res, next) => {
  try {
    const f = await buscar(req.params.clave)
    if (!f) return void res.status(404).json(NO_EXISTE)
    res.json({ duracion: (f.fin.getTime() - f.inicio.getTime()) / 60_000, dias: sePuedeMover(f) ? await agenda.horariosDe(f) : [] })
  } catch (e) { next(e) }
})

const freno = rateLimit({ windowMs: 10 * 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false })

citas.post('/:clave/cancelar', freno, async (req, res, next) => {
  try {
    const f = await buscar(req.params.clave)
    if (!f) return void res.status(404).json(NO_EXISTE)
    await agenda.cancelarCliente(f)
    res.json(vista((await buscar(f.clave))!))
  } catch (e) { if (!responderError(e, res)) next(e) }
})

citas.post('/:clave/mover', freno, async (req, res, next) => {
  try {
    const m = z.object({ fecha, hora }).parse(req.body)
    const f = await buscar(req.params.clave)
    if (!f) return void res.status(404).json(NO_EXISTE)
    await agenda.moverCliente(f, m)
    res.json(vista((await buscar(f.clave))!))
  } catch (e) { if (!responderError(e, res)) next(e) }
})

const ics = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '')
const texto = (s: string) => s.replace(/[\\;,]/g, (x) => `\\${x}`).replace(/\r?\n/g, ' ')

/** Evento para el calendario del cliente. Sin los servicios: en salud son un dato sensible. */
citas.get('/:clave/calendario.ics', async (req, res, next) => {
  try {
    const f = await buscar(req.params.clave)
    if (!f || f.estado !== 'CONFIRMADA') return void res.status(404).json(NO_EXISTE)
    res.type('text/calendar; charset=utf-8').set('Content-Disposition', 'inline; filename="cita.ics"').send([
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CycloNet//Kotiza//ES', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:${f.id}@kotiza.cyclonet.com.co`, `DTSTAMP:${ics(f.actualizadoEn)}`, `DTSTART:${ics(f.inicio)}`, `DTEND:${ics(f.fin)}`,
      `SUMMARY:${texto(`Cita con ${f.negocio.nombre || 'el negocio'}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Cita', 'TRIGGER:-PT2H', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', '',
    ].join('\r\n'))
  } catch (e) { next(e) }
})
