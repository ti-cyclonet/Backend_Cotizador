/**
 * Planes de Kotiza: se miden por cuántos cotizadores (negocios) tiene la
 * cuenta y cuántas cotizaciones recibe al mes entre todos.
 *
 * PRECIOS: propuesta inicial (COP, IVA incluido). Se cobran como paquetes de
 * Authoriza y se pagan en FactoNet; mientras esos paquetes no existan, la
 * cuenta queda en la prueba y luego en el plan Gratis.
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
  destacado?: boolean
  incluye: string[]
}

export const PLANES: Plan[] = [
  {
    clave: 'gratis', nombre: 'Gratis', precioMes: 0, precioAnual: 0, negocios: 1, cotizacionesMes: 15, marcaKotiza: true,
    incluye: ['1 cotizador', '15 cotizaciones al mes', 'Tu QR y tu enlace', 'Cotizaciones a tu WhatsApp'],
  },
  {
    clave: 'basico', nombre: 'Básico', precioMes: 19_900, precioAnual: 199_000, negocios: 1, cotizacionesMes: 100, marcaKotiza: false,
    incluye: ['1 cotizador', '100 cotizaciones al mes', 'Tu logo y tus colores, sin la marca Kotiza', 'Historial de cotizaciones'],
  },
  {
    clave: 'negocio', nombre: 'Negocio', precioMes: 39_900, precioAnual: 399_000, negocios: 3, cotizacionesMes: 400, marcaKotiza: false, destacado: true,
    incluye: ['3 cotizadores (sedes o negocios)', '400 cotizaciones al mes', 'Todo lo del Básico', 'Varios sectores en una cuenta'],
  },
  {
    clave: 'pro', nombre: 'Pro', precioMes: 79_900, precioAnual: 799_000, negocios: 10, cotizacionesMes: null, marcaKotiza: false,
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

const DIA = 86_400_000

/** Plan que rige hoy: el pagado; si no hay, el de la prueba mientras dure; luego Gratis. */
export function estadoPlan(cuenta: { pruebaInicio: string; plan: ClavePlan | null }, ahora = Date.now()): EstadoPlan {
  const inicio = new Date(cuenta.pruebaInicio).getTime()
  const fin = inicio + PRUEBA.dias * DIA
  const activa = !cuenta.plan && ahora < fin
  return {
    plan: plan(cuenta.plan ?? (activa ? PRUEBA.plan : 'gratis')),
    prueba: { activa, inicio: new Date(inicio).toISOString(), fin: new Date(fin).toISOString(), diasRestantes: activa ? Math.ceil((fin - ahora) / DIA) : 0 },
  }
}

/** Primer día del mes en curso (hora de Colombia, UTC-5) para contar cotizaciones. */
export function inicioDeMes(ahora = Date.now()) {
  const co = new Date(ahora - 5 * 3_600_000)
  return new Date(Date.UTC(co.getUTCFullYear(), co.getUTCMonth(), 1, 5)).toISOString()
}
