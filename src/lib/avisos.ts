import type { Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { authoriza } from './authoriza'
import { fechaCo, horaCo } from './horarios'

/**
 * Correos de la agenda. Los envía Authoriza (notifications/send, plantilla
 * KOTIZA_CITA) con la clave interna: aquí no hay credenciales de correo.
 *
 * Al negocio (al correo de su cuenta, si no los apagó): le piden, le cambian o
 * le cancelan una cita, y cuando una está por vencerse sin respuesta. Al
 * cliente, solo si dejó su correo: confirmada, cambiada, cancelada y un
 * recordatorio el día anterior.
 *
 * Ningún correo lleva los servicios: en salud son un dato sensible. Si un
 * envío falla, la cita sigue igual.
 */

const MIN = 60_000
const HORA = 60 * MIN
/** El recordatorio sale este tiempo antes de la cita */
const ANTES = 24 * HORA
const app = () => (process.env.APP_URL || 'https://kotiza.cyclonet.com.co').replace(/\/+$/, '')

const largo = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' })
const corto = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short' })
const hora = (d: Date) => {
  const [h, m] = horaCo(d).split(':')
  return `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? 'a. m.' : 'p. m.'}`
}
/** viernes, 15 de enero, 2:30 p. m. */
const cuando = (d: Date) => `${largo.format(d)}, ${hora(d)}`

/** La plantilla se llena tal cual: aquí se escapa lo que escribió una persona (también $ y llaves, que la plantilla interpreta). */
const seguro = (s: string) => s.replace(/[&<>"'${}]/g, (x) => `&#${x.charCodeAt(0)};`)
const plano = (s: string) => s.replace(/[\r\n\t]+/g, ' ').replace(/[${}<>]/g, '').trim()

interface Correo { para: string; asunto: string; encabezado: string; titulo: string; texto: string; fecha: string; boton: string; url: string; pie: string; cuentaId: string }

async function enviar(c: Correo): Promise<boolean> {
  try {
    const r = await fetch(`${authoriza.api()}/api/notifications/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-internal-key': process.env.INTERNAL_API_KEY || '' },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        to: c.para, templateCode: 'KOTIZA_CITA', tenantId: c.cuentaId,
        variables: {
          asunto: plano(c.asunto).slice(0, 150), encabezado: seguro(c.encabezado), titulo: seguro(c.titulo), texto: seguro(c.texto),
          fecha: seguro(c.fecha), boton: seguro(c.boton), url: seguro(c.url), pie: seguro(c.pie), year: fechaCo(Date.now()).slice(0, 4),
        },
      }),
    })
    const cuerpo = (await r.json().catch(() => null)) as { success?: boolean } | null
    if (!r.ok || cuerpo?.success === false) throw new Error(`HTTP ${r.status}`)
    return true
  } catch (e) {
    // Sin la dirección: los registros no guardan datos del cliente
    console.warn('[avisos] No se envió un correo de la agenda:', (e as Error).message)
    return false
  }
}

const CON = { negocio: { include: { cuenta: { select: { correo: true } } } } } as const
type Fila = Prisma.CitaGetPayload<{ include: typeof CON }>

export type AvisoNegocio = 'pedida' | 'cambiada' | 'cancelada' | 'por-vencer'
export type AvisoCliente = 'confirmada' | 'movida' | 'cancelada' | 'recordatorio'

/** true = salió, o no había a quién mandarlo. */
async function alNegocio(c: Fila, tipo: AvisoNegocio) {
  const { negocio: n } = c
  const apagados = (n.agenda as { avisos?: boolean } | null)?.avisos === false
  if (apagados || !n.cuenta.correo.includes('@')) return true
  const quien = c.clienteNombre
  const limite = c.venceEn ? `Tienes hasta el ${cuando(c.venceEn)} para confirmarla; después la hora se libera.` : ''
  const m = {
    pedida: { asunto: `Nueva cita por confirmar: ${quien}`, titulo: `${quien} pide una cita`, texto: limite, boton: 'Confirmar en Kotiza' },
    cambiada: { asunto: `${quien} pide otra hora para su cita`, titulo: `${quien} pide otra hora`, texto: limite, boton: 'Confirmar en Kotiza' },
    cancelada: { asunto: `${quien} canceló su cita`, titulo: `${quien} canceló su cita`, texto: 'La hora quedó libre para otra persona.', boton: 'Ver mi agenda' },
    'por-vencer': { asunto: `Responde pronto: la cita de ${quien} está por vencerse`, titulo: `Falta confirmar la cita de ${quien}`, texto: limite, boton: 'Confirmar en Kotiza' },
  }[tipo]
  return enviar({
    ...m, para: n.cuenta.correo, encabezado: n.nombre || 'Tu negocio', fecha: cuando(c.inicio), url: `${app()}/agenda`, cuentaId: n.cuentaId,
    pie: 'Recibes este correo porque tienes la agenda encendida. Puedes apagar los avisos en Agenda, Horarios.',
  })
}

async function alCliente(c: Fila, tipo: AvisoCliente) {
  if (!c.clienteCorreo) return true
  const { negocio: n } = c
  const negocio = n.nombre || 'El negocio'
  const saludo = `Hola, ${c.clienteNombre.split(' ')[0]}.`
  const direccion = (n.presentacion as { direccion?: string } | null)?.direccion?.trim()
  const donde = direccion ? ` Te esperan en ${direccion}.` : ''
  const m = {
    confirmada: { asunto: `Tu cita con ${negocio} está confirmada`, titulo: 'Tu cita está confirmada', texto: `${saludo}${donde || ` ${negocio} te espera.`}` },
    movida: { asunto: `Tu cita con ${negocio} tiene nueva hora`, titulo: 'Tu cita tiene nueva hora', texto: `${saludo} ${negocio} dejó tu cita para esta fecha.${donde}` },
    cancelada: { asunto: `${negocio} canceló tu cita`, titulo: 'Tu cita se canceló', texto: `${saludo} ${negocio} tuvo que cancelar esta cita. Puedes escribirle desde el enlace para acordar otra.` },
    recordatorio: { asunto: `Recuerda tu cita con ${negocio}: ${corto.format(c.inicio)}, ${hora(c.inicio)}`, titulo: 'Recuerda tu cita', texto: `${saludo} Tienes una cita con ${negocio}.${donde} Si no puedes ir, cámbiala o cancélala desde el enlace.` },
  }[tipo]
  return enviar({
    ...m, para: c.clienteCorreo, encabezado: negocio, fecha: cuando(c.inicio), boton: tipo === 'cancelada' ? 'Ver el detalle' : 'Ver, cambiar o cancelar',
    url: `${app()}/cita/${c.clave}`, cuentaId: n.cuentaId, pie: `Recibes este correo porque dejaste tu dirección para una cita con ${negocio}.`,
  })
}

const buscar = (id: string) => prisma.cita.findUnique({ where: { id }, include: CON })

/** Se avisa después de guardar y sin hacer esperar a nadie. */
export const avisos = {
  negocio(id: string, tipo: AvisoNegocio) {
    void buscar(id).then((c) => c && alNegocio(c, tipo)).catch((e) => console.warn('[avisos]', (e as Error).message))
  },
  cliente(id: string, tipo: AvisoCliente) {
    void buscar(id).then((c) => c && alCliente(c, tipo)).catch((e) => console.warn('[avisos]', (e as Error).message))
  },
}

/** Si se confirma con menos de un día, la confirmación ya hace de recordatorio. */
export const recordatorioAl = (inicio: Date) => (inicio.getTime() - Date.now() <= ANTES ? new Date() : null)

/**
 * Avisos que dependen de la hora: la cita que está por vencerse y el
 * recordatorio. Cada uno se aparta antes de enviarlo, así no sale dos veces
 * aunque haya dos servidores; si el envío falla se devuelve y se reintenta.
 */
export async function revisarAvisos(ahora = Date.now()) {
  const en = (ms: number) => new Date(ahora + ms)
  let enviados = 0

  const porVencer = await prisma.cita.findMany({
    // Si la pidieron hace un momento, el primer aviso todavía sirve
    where: { estado: 'PENDIENTE', avisoVenceEn: null, venceEn: { gt: en(0), lte: en(4 * HORA) }, actualizadoEn: { lte: en(-2 * HORA) } },
    include: CON, take: 200, orderBy: { venceEn: 'asc' },
  })
  for (const c of porVencer) {
    if (!(await prisma.cita.updateMany({ where: { id: c.id, estado: 'PENDIENTE', inicio: c.inicio, avisoVenceEn: null }, data: { avisoVenceEn: en(0) } })).count) continue
    if (await alNegocio(c, 'por-vencer')) enviados++
    else await prisma.cita.updateMany({ where: { id: c.id }, data: { avisoVenceEn: null } })
  }

  const manana = await prisma.cita.findMany({
    where: { estado: 'CONFIRMADA', recordatorioEn: null, clienteCorreo: { not: null }, inicio: { gt: en(HORA), lte: en(ANTES) } },
    include: CON, take: 200, orderBy: { inicio: 'asc' },
  })
  for (const c of manana) {
    if (!(await prisma.cita.updateMany({ where: { id: c.id, estado: 'CONFIRMADA', inicio: c.inicio, recordatorioEn: null }, data: { recordatorioEn: en(0) } })).count) continue
    if (await alCliente(c, 'recordatorio')) enviados++
    else await prisma.cita.updateMany({ where: { id: c.id }, data: { recordatorioEn: null } })
  }
  return enviados
}

/** Revisa cada 5 minutos mientras la API esté arriba. */
export function programarAvisos() {
  let ocupado = false
  const correr = async () => {
    if (ocupado) return
    ocupado = true
    try { await revisarAvisos() } catch (e) { console.warn('[avisos] No se pudieron revisar:', (e as Error).message) } finally { ocupado = false }
  }
  setTimeout(correr, 20_000).unref()
  setInterval(correr, 5 * MIN).unref()
}
