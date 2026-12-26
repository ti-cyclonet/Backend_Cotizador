/**
 * Planes de Kotiza: se miden por cuántos cotizadores (negocios) tiene la
 * cuenta y cuántas cotizaciones recibe al mes entre todos.
 *
 * Los planes pagos son paquetes de Authoriza (KOTIZA BÁSICO, NEGOCIO y PRO,
 * seeds/kotiza-planes.seed.ts) y se pagan en FactoNet. Gratis es el contrato
 * de uso KOTIZA BASE. Precio y topes de Authoriza mandan sobre esta copia,
 * que se usa para mostrar los planes y cuando Authoriza no responde: si
 * cambias un valor aquí, cámbialo también allá.
 */

export type ClavePlan = 'gratis' | 'basico' | 'negocio' | 'pro'

export interface Plan {
  clave: ClavePlan
  nombre: string
  precioMes: number
  /** Precio por 12 meses (2 meses de regalo) */
  precioAnual: number
  negocios: number
  /** null = sin límite */
  cotizacionesMes: number | null
  /** El cotizador del cliente muestra "Hecho con Kotiza" */
  marcaKotiza: boolean
  /** Sus clientes le piden cita y la maneja en su agenda */
  agenda: boolean
  destacado?: boolean
  incluye: string[]
}

export const PLANES: Plan[] = [
  {
    clave: 'gratis', nombre: 'Gratis', precioMes: 0, precioAnual: 0, negocios: 1, cotizacionesMes: 15, marcaKotiza: true, agenda: false,
    incluye: ['1 cotizador', '15 cotizaciones al mes', 'Tu QR y tu enlace', 'Cotizaciones a tu WhatsApp'],
  },
  {
    clave: 'basico', nombre: 'Básico', precioMes: 49_900, precioAnual: 499_000, negocios: 1, cotizacionesMes: 100, marcaKotiza: false, agenda: false,
    incluye: ['1 cotizador', '100 cotizaciones al mes', 'Tu logo y tus colores, sin la marca Kotiza', 'Historial de cotizaciones'],
  },
  {
    clave: 'negocio', nombre: 'Negocio', precioMes: 99_900, precioAnual: 999_000, negocios: 3, cotizacionesMes: 400, marcaKotiza: false, agenda: true, destacado: true,
    incluye: ['3 cotizadores (sedes o negocios)', '400 cotizaciones al mes', 'Todo lo del Básico', 'Agenda: tus clientes piden cita', 'Varios sectores en una cuenta'],
  },
  {
    clave: 'pro', nombre: 'Pro', precioMes: 199_900, precioAnual: 1_999_000, negocios: 10, cotizacionesMes: null, marcaKotiza: false, agenda: true,
    incluye: ['10 cotizadores', 'Cotizaciones sin límite', 'Todo lo del Negocio', 'Soporte prioritario'],
  },
]

/** Al crear la cuenta: 30 días del plan Negocio, sin tarjeta. */
export const PRUEBA = { dias: 30, plan: 'negocio' as ClavePlan }

export const plan = (clave: ClavePlan) => PLANES.find((p) => p.clave === clave) ?? PLANES[0]

export interface EstadoPlan {
  plan: Plan
  prueba: { activa: boolean; inicio: string; fin: string; diasRestantes: number }
}

/** Topes del contrato en Authoriza (variables kotiza*). */
export interface LimitesContrato { negocios?: number; cotizacionesMes?: number | null; sinMarca?: boolean }

/** En Authoriza "sin límite" es 999999 (nunca 0). */
export const ILIMITADO = 999999

/** Clave del plan según el nombre del paquete de Authoriza; null = KOTIZA BASE (Gratis) u otro. */
export function claveDePaquete(nombre: string | null | undefined): Exclude<ClavePlan, 'gratis'> | null {
  const n = String(nombre ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  if (!n.startsWith('KOTIZA')) return null
  if (n.includes('PRO')) return 'pro'
  if (n.includes('NEGOCIO')) return 'negocio'
  if (n.includes('BASICO')) return 'basico'
  return null
}

const DIA = 86_400_000

/** Plan que rige hoy: el pagado; si no hay, el de la prueba mientras dure; luego Gratis. */
export function estadoPlan(
  cuenta: { pruebaInicio: string | Date; planPagado: string | null; planLimites?: unknown },
  ahora = Date.now(),
): EstadoPlan {
  const inicio = new Date(cuenta.pruebaInicio).getTime()
  const fin = inicio + PRUEBA.dias * DIA
  const pagado = PLANES.some((p) => p.clave === cuenta.planPagado && p.clave !== 'gratis') ? (cuenta.planPagado as ClavePlan) : null
  const activa = !pagado && ahora < fin
  let p = plan(pagado ?? (activa ? PRUEBA.plan : 'gratis'))
  // Lo que diga el contrato en Authoriza manda sobre la copia local
  const l = (pagado ? cuenta.planLimites : null) as LimitesContrato | null
  if (l) {
    p = {
      ...p,
      ...(typeof l.negocios === 'number' && l.negocios > 0 ? { negocios: l.negocios } : {}),
      ...(l.cotizacionesMes !== undefined ? { cotizacionesMes: l.cotizacionesMes === null || l.cotizacionesMes >= ILIMITADO ? null : l.cotizacionesMes } : {}),
      ...(typeof l.sinMarca === 'boolean' ? { marcaKotiza: !l.sinMarca } : {}),
    }
  }
  return {
    plan: p,
    prueba: { activa, inicio: new Date(inicio).toISOString(), fin: new Date(fin).toISOString(), diasRestantes: activa ? Math.ceil((fin - ahora) / DIA) : 0 },
  }
}

/** Primer día del mes en curso (hora de Colombia, UTC-5) para contar cotizaciones. */
export function inicioDeMes(ahora = Date.now()) {
  const co = new Date(ahora - 5 * 3_600_000)
  return new Date(Date.UTC(co.getUTCFullYear(), co.getUTCMonth(), 1, 5)).toISOString()
}
