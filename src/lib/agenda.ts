import { randomBytes } from 'node:crypto'
import { Prisma, type EstadoCita as EstadoDb } from '@prisma/client'
import { prisma } from './prisma'
import { catalogo } from './catalogo'
import type { Negocio } from './negocios'
import { avisos, recordatorioAl } from './avisos'
import { magenta, type Ocupada } from './magenta'
import { AGENDA_INICIAL, duracionCita, hayCupo, horasLibres, instante, type ConfigAgenda } from './horarios'

/**
 * Citas de cada negocio. El cliente la pide al terminar su cotización y queda
 * PENDIENTE con la hora apartada; el negocio la confirma. Si no responde en
 * 24 horas la hora se libera (se calcula con venceEn, no hay tarea de fondo).
 */

const HORAS_PARA_RESPONDER = 24
/** Un mismo celular no aparta más de estas citas a la vez en un negocio */
const MAX_POR_CELULAR = 3
const DIA = 86_400_000

export type EstadoCita = 'pendiente' | 'confirmada' | 'cancelada' | 'atendida' | 'no-asistio' | 'vencida'

export interface Cita {
  id: string
  clave: string
  cotizacionId: string | null
  inicio: string
  fin: string
  cliente: { nombre: string; celular: string | null; correo: string | null }
  /** Dónde se hace el trabajo, si el negocio va hasta allá */
  direccion: string | null
  servicios: string
  nota: string | null
  estado: EstadoCita
  /** Hasta cuándo se aparta la hora mientras el negocio responde */
  vence: string | null
  canceloCliente: boolean
  /** Su orden de trabajo en Magenta, si el negocio está conectado */
  magenta: { orden: string | null; pendiente: boolean }
  creado: string
}

type CitaDb = Prisma.CitaGetPayload<object>
type Tx = Prisma.TransactionClient

const DE_DB: Record<EstadoDb, EstadoCita> = {
  PENDIENTE: 'pendiente', CONFIRMADA: 'confirmada', CANCELADA: 'cancelada', ATENDIDA: 'atendida', NO_ASISTIO: 'no-asistio',
}

export const estadoCita = (c: Pick<CitaDb, 'estado' | 'venceEn'>, ahora = Date.now()): EstadoCita =>
  c.estado === 'PENDIENTE' && c.venceEn && c.venceEn.getTime() <= ahora ? 'vencida' : DE_DB[c.estado]

export const aCita = (c: CitaDb): Cita => ({
  id: c.id, clave: c.clave, cotizacionId: c.cotizacionId, inicio: c.inicio.toISOString(), fin: c.fin.toISOString(),
  cliente: { nombre: c.clienteNombre, celular: c.clienteCelular, correo: c.clienteCorreo }, direccion: c.direccion, servicios: c.servicios, nota: c.nota,
  estado: estadoCita(c), vence: c.venceEn?.toISOString() ?? null, canceloCliente: c.canceloCliente,
  magenta: { orden: c.magentaOrden, pendiente: c.magentaPendiente }, creado: c.creadoEn.toISOString(),
})

export class ErrorAgenda extends Error {
  constructor(readonly codigo: 'HORA_OCUPADA' | 'CHOQUE' | 'MUCHAS_CITAS' | 'NO_SE_PUEDE', mensaje: string) { super(mensaje) }
}

const OCUPADA = () => new ErrorAgenda('HORA_OCUPADA', 'Esa hora ya no está libre. Elige otra.')

export const configAgenda = (valor: unknown): ConfigAgenda => ({ ...AGENDA_INICIAL, ...((valor as Partial<ConfigAgenda> | null) ?? {}) })

/** Confirmadas y pendientes que aún esperan respuesta: las que ocupan la hora. */
const ocupan = (negocioId: string, desde: Date, hasta: Date, excepto?: string): Prisma.CitaWhereInput => ({
  negocioId, inicio: { lt: hasta }, fin: { gt: desde }, ...(excepto ? { id: { not: excepto } } : {}),
  OR: [{ estado: 'CONFIRMADA' }, { estado: 'PENDIENTE', venceEn: { gt: new Date() } }],
})

const rangoLibre = (config: ConfigAgenda) => [new Date(Date.now() - DIA), new Date(Date.now() + (config.diasAdelante + 2) * DIA)] as const

/** Las horas de Magenta se piden antes de apartar el turno: nadie espera a otra app con la agenda bloqueada. */
const ocupadasMagenta = (negocioId: string, config: ConfigAgenda) => magenta.ocupadas(negocioId, ...rangoLibre(config), true)

async function libres(tx: Tx, negocioId: string, config: ConfigAgenda, duracion: number, ordenes: Ocupada[], excepto?: string) {
  const [desde, hasta] = rangoLibre(config)
  const [citas, bloqueos] = await Promise.all([
    tx.cita.findMany({ where: ocupan(negocioId, desde, hasta, excepto), select: { inicio: true, fin: true } }),
    tx.bloqueoAgenda.findMany({ where: { negocioId, inicio: { lt: hasta }, fin: { gt: desde } }, select: { inicio: true, fin: true } }),
  ])
  return horasLibres(config, duracion, [...citas, ...ordenes], bloqueos)
}

/** Las citas de un negocio se apartan de a una: dos clientes no toman la misma hora. */
const enTurno = <T>(negocioId: string, f: (tx: Tx) => Promise<T>) => prisma.$transaction(async (tx) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${negocioId}))`
  return f(tx)
}, { timeout: 10_000 })

const plazo = (inicio: Date) => new Date(Math.min(Date.now() + HORAS_PARA_RESPONDER * 3_600_000, inicio.getTime()))
const nuevaClave = () => randomBytes(18).toString('base64url')
const minutosDe = (c: Pick<CitaDb, 'inicio' | 'fin'>) => (c.fin.getTime() - c.inicio.getTime()) / 60_000

export interface Servicio { id: string; cantidad: number }
export interface Momento { fecha: string; hora: string }

const duracionPara = async (n: Negocio, config: ConfigAgenda, servicios: Servicio[]) => {
  // En eventos y turismo la cita es para hablar del evento o del viaje: no depende de lo que pida ni de cuántas personas vayan
  if (n.sector === 'eventos' || n.sector === 'turismo') return duracionCita(config, [], [])
  const todas = await catalogo.unidades(n.sector, { especialidades: [] })
  return duracionCita(config, (todas ?? []).filter((u) => u.codigo in n.unidades), servicios)
}

export const agenda = {
  async config(negocioId: string) {
    const n = await prisma.negocio.findUnique({ where: { id: negocioId }, select: { agenda: true } })
    return configAgenda(n?.agenda)
  },

  async guardarConfig(negocioId: string, c: ConfigAgenda) {
    await prisma.negocio.update({ where: { id: negocioId }, data: { agenda: c as unknown as Prisma.InputJsonValue } })
    return c
  },

  bloqueos: (negocioId: string) => prisma.bloqueoAgenda.findMany({
    where: { negocioId, fin: { gt: new Date() } }, orderBy: { inicio: 'asc' }, take: 200, select: { id: true, inicio: true, fin: true, motivo: true },
  }),

  bloquear: (negocioId: string, b: { inicio: Date; fin: Date; motivo: string | null }) =>
    prisma.bloqueoAgenda.create({ data: { ...b, negocioId }, select: { id: true, inicio: true, fin: true, motivo: true } }),

  async desbloquear(negocioId: string, id: string) {
    return (await prisma.bloqueoAgenda.deleteMany({ where: { id, negocioId } })).count > 0
  },

  /** Horas que puede pedir el cliente según lo que eligió. */
  async horarios(n: Negocio, servicios: Servicio[]) {
    const config = await agenda.config(n.id)
    const duracion = await duracionPara(n, config, servicios)
    return { duracion, dias: config.activa ? await libres(prisma, n.id, config, duracion, await ocupadasMagenta(n.id, config)) : [] }
  },

  /** Guarda la cotización y su cita juntas: si la hora se ocupó, no se guarda ninguna. */
  async pedir(n: Negocio, m: Momento & { servicios: Servicio[] }, d: { nombre: string; celular: string; correo: string | null; direccion: string | null; resumen: string; nota: string | null }, cotizacion: Prisma.CotizacionUncheckedCreateInput) {
    const config = await agenda.config(n.id)
    const duracion = await duracionPara(n, config, m.servicios)
    const ordenes = await ocupadasMagenta(n.id, config)
    const r = await enTurno(n.id, async (tx) => {
      const dias = config.activa ? await libres(tx, n.id, config, duracion, ordenes) : []
      if (!dias.find((x) => x.fecha === m.fecha)?.horas.includes(m.hora)) throw OCUPADA()
      const activas = await tx.cita.count({ where: { ...ocupan(n.id, new Date(), new Date(Date.now() + 400 * DIA)), clienteCelular: d.celular } })
      if (activas >= MAX_POR_CELULAR) throw new ErrorAgenda('MUCHAS_CITAS', `Ya tienes ${activas} citas con este negocio. Cancela una o escríbele para agendar más.`)
      const c = await tx.cotizacion.create({ data: cotizacion })
      const inicio = instante(m.fecha, m.hora)
      const cita = await tx.cita.create({
        data: {
          negocioId: n.id, cotizacionId: c.id, clave: nuevaClave(), inicio, fin: new Date(inicio.getTime() + duracion * 60_000),
          clienteNombre: d.nombre, clienteCelular: d.celular, clienteCorreo: d.correo, direccion: d.direccion, servicios: d.resumen, nota: d.nota, venceEn: plazo(inicio),
        },
      })
      return { cotizacionId: c.id, cita: aCita(cita) }
    })
    avisos.negocio(r.cita.id, 'pedida')
    return r
  },

  /** Las del rango y todas las que esperan respuesta. */
  async citas(negocioId: string, desde: Date, hasta: Date) {
    const lista = await prisma.cita.findMany({
      where: { negocioId, OR: [{ inicio: { gte: desde, lt: hasta } }, { estado: 'PENDIENTE', venceEn: { gt: new Date() } }] },
      orderBy: { inicio: 'asc' }, take: 1000,
    })
    return lista.map(aCita)
  },

  /** La crea el negocio: queda confirmada. Fuera de horario se permite; encima de otra cita, solo si insiste. */
  async crear(negocioId: string, d: Momento & { minutos: number; cliente: { nombre: string; celular: string | null; correo: string | null }; direccion: string | null; servicios: string; nota: string | null; cotizacionId: string | null; forzar: boolean }) {
    const config = await agenda.config(negocioId)
    const inicia = instante(d.fecha, d.hora)
    const fin = new Date(inicia.getTime() + d.minutos * 60_000)
    const ordenes = d.forzar ? [] : await magenta.ocupadas(negocioId, inicia, fin)
    const r = await enTurno(negocioId, async (tx) => {
      if (!d.forzar) await revisarChoque(tx, negocioId, config, { inicio: inicia, fin }, ordenes)
      // La cotización tiene que ser de este negocio
      const cot = d.cotizacionId ? await tx.cotizacion.findFirst({ where: { id: d.cotizacionId, negocioId }, select: { id: true } }) : null
      const c = await tx.cita.create({
        data: {
          negocioId, cotizacionId: cot?.id ?? null, clave: nuevaClave(), inicio: inicia, fin, clienteNombre: d.cliente.nombre,
          clienteCelular: d.cliente.celular, clienteCorreo: d.cliente.correo, direccion: d.direccion, servicios: d.servicios, nota: d.nota, estado: 'CONFIRMADA',
          recordatorioEn: recordatorioAl(inicia), magentaPendiente: await magenta.conectado(tx, negocioId),
        },
      })
      return aCita(c)
    })
    if (r.magenta.pendiente) magenta.cita(r.id)
    if (inicio(r) > Date.now()) avisos.cliente(r.id, 'confirmada')
    return r
  },

  async cambiar(negocioId: string, id: string, a: { accion: 'confirmar' | 'cancelar' | 'atendida' | 'no-asistio' } | ({ accion: 'mover' } & Momento), forzar: boolean) {
    const config = await agenda.config(negocioId)
    let previo: CitaDb | null = null
    let ordenes: Ocupada[] = []
    if (!forzar && (a.accion === 'confirmar' || a.accion === 'mover')) {
      const c = await prisma.cita.findFirst({ where: { id, negocioId } })
      const desde = c && (a.accion === 'mover' ? instante(a.fecha, a.hora) : c.inicio)
      if (desde) ordenes = await magenta.ocupadas(negocioId, desde, new Date(desde.getTime() + minutosDe(c) * 60_000))
    }
    const r = await enTurno(negocioId, async (tx) => {
      const c = previo = await tx.cita.findFirst({ where: { id, negocioId } })
      if (!c) return null
      let data: Prisma.CitaUpdateInput
      if (a.accion === 'cancelar') data = { estado: 'CANCELADA', venceEn: null, canceloCliente: false }
      else if (c.estado === 'CANCELADA') throw new ErrorAgenda('NO_SE_PUEDE', 'Esa cita ya está cancelada. Crea una nueva.')
      else if (a.accion === 'atendida') data = { estado: 'ATENDIDA', venceEn: null }
      else if (a.accion === 'no-asistio') data = { estado: 'NO_ASISTIO', venceEn: null }
      else {
        const inicio = a.accion === 'mover' ? instante(a.fecha, a.hora) : c.inicio
        const fin = new Date(inicio.getTime() + minutosDe(c) * 60_000)
        if (!forzar) await revisarChoque(tx, negocioId, config, { inicio, fin }, ordenes, c.id)
        data = { estado: 'CONFIRMADA', venceEn: null, inicio, fin, recordatorioEn: recordatorioAl(inicio) }
      }
      // Atender o no asistir no viaja: allá la orden se cierra con el valor cobrado y la firma
      if (data.estado === 'CONFIRMADA' || data.estado === 'CANCELADA') data.magentaPendiente = await magenta.conectado(tx, negocioId)
      const r = await tx.cita.update({ where: { id }, data })
      // Al confirmar, la cotización deja de estar "nueva": ya la atendió
      if (r.estado === 'CONFIRMADA' && r.cotizacionId) {
        await tx.cotizacion.updateMany({ where: { id: r.cotizacionId, estado: 'NUEVA' }, data: { estado: 'EN_CHAT' } })
      }
      return aCita(r)
    })
    if (r && previo) avisarCambio(previo, r)
    if (r?.magenta.pendiente) magenta.cita(r.id)
    return r
  },

  /**
   * Cómo quedó en Magenta la orden de esta cita. No se le devuelve a Magenta y
   * repetirlo no cambia nada. Si la cita también cambió aquí y ese cambio aún no
   * sale, la hora que vale es la de aquí; cancelar o terminar allá sí manda.
   */
  async desdeMagenta(id: string, d: { cuentaId: string; estado: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED'; inicio: Date | null; minutos: number | null }) {
    const de = await prisma.cita.findUnique({ where: { id }, select: { negocioId: true, negocio: { select: { cuentaId: true } } } })
    if (!de || de.negocio.cuentaId !== d.cuentaId) return false
    let previo: CitaDb | null = null
    const r = await enTurno(de.negocioId, async (tx) => {
      const c = await tx.cita.findUnique({ where: { id } })
      if (!c || c.estado === 'CANCELADA' || !(await magenta.conectado(tx, de.negocioId))) return null
      const abierta = c.estado === 'PENDIENTE' || c.estado === 'CONFIRMADA'
      let data: Prisma.CitaUpdateInput
      if (d.estado === 'CANCELLED') {
        if (!abierta) return null
        data = { estado: 'CANCELADA', venceEn: null, canceloCliente: false, magentaPendiente: false }
      } else if (d.estado === 'COMPLETED') {
        if (c.estado === 'ATENDIDA') return null
        data = { estado: 'ATENDIDA', venceEn: null, magentaPendiente: false }
      } else {
        if (!abierta || c.magentaPendiente || !d.inicio) return null
        const fin = new Date(d.inicio.getTime() + (d.minutos ?? minutosDe(c)) * 60_000)
        const igual = c.inicio.getTime() === d.inicio.getTime()
        if (c.estado === 'CONFIRMADA' && igual && c.fin.getTime() === fin.getTime()) return null
        // Cambiar solo la duración no repite el recordatorio
        data = { estado: 'CONFIRMADA', venceEn: null, inicio: d.inicio, fin, ...(c.estado === 'CONFIRMADA' && igual ? {} : { recordatorioEn: recordatorioAl(d.inicio) }) }
      }
      previo = c
      return aCita(await tx.cita.update({ where: { id }, data }))
    })
    if (r && previo) avisarCambio(previo, r)
    return !!r
  },

  /* ---------- enlace del cliente (sin cuenta) ---------- */

  async porClave(clave: string) {
    return prisma.cita.findUnique({ where: { clave }, include: { negocio: true } })
  },

  async horariosDe(c: CitaDb) {
    const config = await agenda.config(c.negocioId)
    return config.activa ? libres(prisma, c.negocioId, config, minutosDe(c), await ocupadasMagenta(c.negocioId, config), c.id) : []
  },

  async cancelarCliente(c: CitaDb) {
    const r = await prisma.cita.updateMany({
      where: { id: c.id, estado: { in: ['PENDIENTE', 'CONFIRMADA'] }, inicio: { gt: new Date() } },
      data: { estado: 'CANCELADA', venceEn: null, canceloCliente: true, magentaPendiente: await magenta.conectado(prisma, c.negocioId) },
    })
    if (!r.count) throw new ErrorAgenda('NO_SE_PUEDE', 'Esta cita ya no se puede cancelar.')
    avisos.negocio(c.id, 'cancelada')
    magenta.cita(c.id)
  },

  /** El cliente pide otra hora: el negocio la vuelve a confirmar. */
  async moverCliente(cita: CitaDb, m: Momento) {
    const config = await agenda.config(cita.negocioId)
    const ordenes = await ocupadasMagenta(cita.negocioId, config)
    await enTurno(cita.negocioId, async (tx) => {
      const c = await tx.cita.findUniqueOrThrow({ where: { id: cita.id } })
      if (!sePuedeMover(c)) throw new ErrorAgenda('NO_SE_PUEDE', 'Esta cita ya no se puede mover.')
      const dias = config.activa ? await libres(tx, c.negocioId, config, minutosDe(c), ordenes, c.id) : []
      if (!dias.find((x) => x.fecha === m.fecha)?.horas.includes(m.hora)) throw OCUPADA()
      const inicio = instante(m.fecha, m.hora)
      await tx.cita.update({
        where: { id: c.id },
        data: { inicio, fin: new Date(inicio.getTime() + minutosDe(c) * 60_000), estado: 'PENDIENTE', venceEn: plazo(inicio), avisoVenceEn: null, recordatorioEn: null, magentaPendiente: await magenta.conectado(tx, c.negocioId) },
      })
    })
    avisos.negocio(cita.id, 'cambiada')
    magenta.cita(cita.id)
  },
}

/** Pendiente o confirmada que no ha pasado; o la que el negocio no alcanzó a responder. */
export const sePuedeMover = (c: Pick<CitaDb, 'estado' | 'venceEn' | 'inicio'>) => {
  const e = estadoCita(c)
  return e === 'vencida' || ((e === 'pendiente' || e === 'confirmada') && c.inicio.getTime() > Date.now())
}

const inicio = (c: Pick<Cita, 'inicio'>) => new Date(c.inicio).getTime()

/** Le escribe al cliente solo si algo cambió para él y la cita no ha pasado. */
function avisarCambio(antes: CitaDb, r: Cita) {
  if (inicio(r) <= Date.now()) return
  const movio = antes.inicio.getTime() !== inicio(r)
  if (r.estado === 'cancelada' && antes.estado !== 'CANCELADA') avisos.cliente(r.id, 'cancelada')
  else if (r.estado === 'confirmada' && movio) avisos.cliente(r.id, 'movida')
  else if (r.estado === 'confirmada' && antes.estado !== 'CONFIRMADA') avisos.cliente(r.id, 'confirmada')
}

async function revisarChoque(tx: Tx, negocioId: string, config: ConfigAgenda, x: { inicio: Date; fin: Date }, ordenes: Ocupada[], excepto?: string) {
  const citas = await tx.cita.findMany({ where: ocupan(negocioId, x.inicio, x.fin, excepto), select: { inicio: true, fin: true } })
  if (!hayCupo(x, citas, config.cupos)) throw new ErrorAgenda('CHOQUE', 'Ya tienes otra cita a esa hora.')
  if (!hayCupo(x, [...citas, ...ordenes], config.cupos)) throw new ErrorAgenda('CHOQUE', 'A esa hora ya tienes una orden en Magenta.')
  if (await tx.bloqueoAgenda.count({ where: { negocioId, inicio: { lt: x.fin }, fin: { gt: x.inicio } } })) {
    throw new ErrorAgenda('CHOQUE', 'Bloqueaste ese rato en tu agenda.')
  }
}
