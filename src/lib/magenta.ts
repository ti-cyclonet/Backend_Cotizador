import type { Prisma } from '@prisma/client'
import { prisma } from './prisma'

/**
 * Puente con Magenta (la app de mantenimiento de CycloNet). Si el negocio lo
 * enciende, cada cita confirmada se vuelve una orden de trabajo allá, y mover
 * o cancelar la cita cambia esa orden.
 *
 * Se envía cómo está la cita, no qué le pasó: repetir un envío no duplica
 * nada. La cita queda marcada (magentaPendiente) en la misma transacción que
 * la cambia y se desmarca cuando Magenta responde; si no responde, se
 * reintenta cada 5 minutos. Nunca hace esperar ni falla la cita.
 *
 * De vuelta, Magenta avisa cuando esa orden se mueve, se cancela o se termina
 * (agenda.desdeMagenta), y aquí se le pregunta qué horas ya tiene ocupadas.
 */

const MIN = 60_000
/** Una cita de hace más de esto ya no se reintenta: la orden llegaría tarde */
const REINTENTAR_HASTA = 24 * 60 * MIN

/** Solo los servicios técnicos: Magenta es para mantenimiento. */
export const SECTOR_MAGENTA = 'mantenimiento'

/** En producción, sin variable, usa la red interna del servidor. */
const url = () => (process.env.MAGENTA_API_URL
  || (process.env.NODE_ENV === 'production' ? 'http://cyclonet-magenta-api:4300' : 'http://localhost:4300')).replace(/\/+$/, '')

const llamar = (ruta: string, metodo = 'GET', cuerpo?: unknown, espera = 8000) => fetch(`${url()}/api/internal/kotiza${ruta}`, {
  method: metodo,
  headers: { 'Content-Type': 'application/json', 'x-internal-key': process.env.INTERNAL_API_KEY || '' },
  body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  signal: AbortSignal.timeout(espera),
})

const CON = { negocio: true, cotizacion: true } as const
type Fila = Prisma.CitaGetPayload<{ include: typeof CON }>

const pesos = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`

/** Lo que lee el técnico en la orden: de dónde llegó, qué pidió y cuánto vio el cliente. */
function descripcion(c: Fila) {
  const q = c.cotizacion
  const items = (q?.items ?? []) as { nombre: string; cantidad: number }[]
  const ajustes = (q?.ajustes ?? []) as { nombre: string; valor: string }[]
  return [
    `Llegó por Kotiza${c.negocio.nombre ? ` (${c.negocio.nombre})` : ''}.`,
    items.length ? `Servicios:\n${items.map((i) => `- ${i.cantidad > 1 ? `${i.cantidad} × ` : ''}${i.nombre}`).join('\n')}` : c.servicios && `Servicios: ${c.servicios}`,
    ajustes.length && `Ajustes: ${ajustes.map((a) => `${a.nombre} (${a.valor})`).join(', ')}`,
    q && `El cliente vio un precio aproximado de ${pesos(q.rangoMin)} a ${pesos(q.rangoMax)}.`,
    c.nota && `Nota del cliente: ${c.nota}`,
  ].filter(Boolean).join('\n\n').slice(0, 4000)
}

const ESTADO = { CONFIRMADA: 'CONFIRMED', PENDIENTE: 'PENDING', CANCELADA: 'CANCELLED' } as const

async function enviar(id: string): Promise<boolean> {
  const c = await prisma.cita.findUnique({ where: { id }, include: CON })
  if (!c?.magentaPendiente || !c.negocio.magenta) return true
  const status = ESTADO[c.estado as keyof typeof ESTADO]
  let orden = c.magentaOrden
  if (status) {
    try {
      const r = await llamar(`/appointments/${c.id}`, 'PUT', {
        authorizaUserId: c.negocio.cuentaId, businessName: c.negocio.nombre || 'Kotiza', status,
        scheduledAt: c.inicio.toISOString(), durationMinutes: Math.round((c.fin.getTime() - c.inicio.getTime()) / MIN),
        title: (c.servicios.length > 1 ? c.servicios : 'Cita de Kotiza').slice(0, 160), description: descripcion(c), address: c.direccion,
        quotedPrice: c.cotizacion ? Math.round(c.cotizacion.total) : null, cancelledByClient: c.canceloCliente,
        client: { name: c.clienteNombre, phone: c.clienteCelular, email: c.clienteCorreo },
      })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      orden = ((await r.json()) as { workOrderCode?: string | null }).workOrderCode ?? orden
    } catch (e) {
      console.warn('[magenta] No se pudo enviar una cita; se reintenta:', (e as Error).message)
      return false
    }
  }
  // Si la cita cambió mientras tanto, sigue marcada y sale otra vez con lo nuevo
  await prisma.cita.updateMany({ where: { id, actualizadoEn: c.actualizadoEn }, data: { magentaPendiente: false, magentaOrden: orden } })
  return true
}

/** Los envíos de una misma cita van en fila: cancelar nunca llega antes que crear. */
const filas = new Map<string, Promise<unknown>>()
function enFila(id: string) {
  const p = (filas.get(id) ?? Promise.resolve()).then(() => enviar(id)).catch((e) => { console.warn('[magenta]', (e as Error).message); return false })
  filas.set(id, p)
  void p.finally(() => { if (filas.get(id) === p) filas.delete(id) })
  return p
}

/** Una orden de Magenta ocupa su hora como si fuera una cita. */
export interface Ocupada { inicio: Date; fin: Date; orden: string; citaId: string | null }

async function traerOcupadas(cuentaId: string, desde: Date, hasta: Date): Promise<Ocupada[] | null> {
  try {
    // El cliente está esperando las horas: si Magenta tarda, se sigue sin ella
    const r = await llamar(`/accounts/${encodeURIComponent(cuentaId)}/busy?from=${desde.toISOString()}&to=${hasta.toISOString()}`, 'GET', undefined, 3000)
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const lista = (await r.json()) as { start: string; end: string; workOrderCode: string; appointmentId: string | null }[]
    return lista.map((o) => ({ inicio: new Date(o.start), fin: new Date(o.end), orden: o.workOrderCode, citaId: o.appointmentId }))
  } catch (e) {
    console.warn('[magenta] No se pudieron consultar las horas ocupadas:', (e as Error).message)
    return null
  }
}

/** Lo último que respondió por cuenta: evita repetir la consulta y cubre una caída corta. */
const recientes = new Map<string, { en: number; bien: number; lista: Ocupada[] }>()
const FRESCO = 15_000
const SIRVE = 6 * 60 * MIN

export const magenta = {
  /**
   * Horas ocupadas en Magenta entre dos fechas, sin las órdenes de las citas de
   * este mismo negocio (esas ya cuentan como citas). Vacía si no está conectado.
   * `reciente` acepta una respuesta de hace segundos y, si Magenta se cae, la
   * última que dio: siempre con el mismo rango (el de las horas libres).
   */
  async ocupadas(negocioId: string, desde: Date, hasta: Date, reciente = false): Promise<Ocupada[]> {
    const n = await prisma.negocio.findUnique({ where: { id: negocioId }, select: { magenta: true, sector: true, cuentaId: true } })
    if (!n?.magenta || n.sector !== SECTOR_MAGENTA) return []
    let lista: Ocupada[]
    const previa = reciente ? recientes.get(negocioId) : undefined
    const ahora = Date.now()
    if (previa && ahora - previa.en < FRESCO) lista = previa.lista
    else {
      const nueva = await traerOcupadas(n.cuentaId, desde, hasta)
      lista = nueva ?? (previa && ahora - previa.bien < SIRVE ? previa.lista : [])
      if (reciente) {
        if (recientes.size > 1000) recientes.clear()
        recientes.set(negocioId, { en: ahora, bien: nueva ? ahora : previa?.bien ?? 0, lista })
      }
    }
    const ids = lista.flatMap((o) => (o.citaId ? [o.citaId] : []))
    if (!ids.length) return lista
    const propias = new Set((await prisma.cita.findMany({ where: { negocioId, id: { in: ids } }, select: { id: true } })).map((c) => c.id))
    return lista.filter((o) => !o.citaId || !propias.has(o.citaId))
  },

  /** true = las citas de este negocio van a Magenta. */
  async conectado(tx: Prisma.TransactionClient, negocioId: string) {
    const n = await tx.negocio.findUnique({ where: { id: negocioId }, select: { magenta: true, sector: true } })
    return !!n?.magenta && n.sector === SECTOR_MAGENTA
  },

  /** Después de guardar la cita y sin hacer esperar a nadie. */
  cita(id: string) { void enFila(id) },

  /** ¿La cuenta usa Magenta? null = Magenta no respondió. */
  async cuenta(cuentaId: string): Promise<{ usa: boolean; nombre: string | null } | null> {
    try {
      const r = await llamar(`/accounts/${encodeURIComponent(cuentaId)}`)
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const c = (await r.json()) as { usesMagenta: boolean; name: string | null }
      return { usa: c.usesMagenta, nombre: c.name }
    } catch (e) {
      console.warn('[magenta] No se pudo consultar la cuenta:', (e as Error).message)
      return null
    }
  },

  async conectar(negocioId: string, activa: boolean) {
    await prisma.negocio.update({ where: { id: negocioId }, data: { magenta: activa } })
    if (!activa) return void await prisma.cita.updateMany({ where: { negocioId, magentaPendiente: true }, data: { magentaPendiente: false } })
    // Las citas que ya tiene por atender también pasan; y si estuvo apagada, las órdenes se ponen al día
    const donde = { negocioId, inicio: { gt: new Date() }, OR: [{ estado: 'CONFIRMADA' as const }, { magentaOrden: { not: null } }] }
    await prisma.cita.updateMany({ where: donde, data: { magentaPendiente: true } })
    for (const { id } of await prisma.cita.findMany({ where: donde, select: { id: true } })) this.cita(id)
  },
}

export async function reintentarMagenta(ahora = Date.now()) {
  const lista = await prisma.cita.findMany({
    where: { magentaPendiente: true, negocio: { magenta: true }, inicio: { gt: new Date(ahora - REINTENTAR_HASTA) } },
    select: { id: true }, orderBy: { inicio: 'asc' }, take: 100,
  })
  // Una cita que Magenta no acepta no frena las demás; tres fallas seguidas = Magenta caída
  let fallas = 0
  for (const { id } of lista) {
    fallas = (await enFila(id)) ? 0 : fallas + 1
    if (fallas === 3) return
  }
}

export function programarMagenta() {
  let ocupado = false
  const correr = async () => {
    if (ocupado) return
    ocupado = true
    try { await reintentarMagenta() } catch (e) { console.warn('[magenta]', (e as Error).message) } finally { ocupado = false }
  }
  setTimeout(correr, 30_000).unref()
  setInterval(correr, 5 * MIN).unref()
}
