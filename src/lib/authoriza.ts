import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { claveDePaquete, ILIMITADO, type ClavePlan, type LimitesContrato } from './planes'

/**
 * Kotiza no guarda contraseñas: Authoriza es la cuenta única del ecosistema
 * CycloNet. El negocio inicia sesión en Authoriza (applicationName "Kotiza") y
 * con ese JWT llama a esta API. Aquí solo se valida la firma (misma clave que
 * Authoriza) y que el rol sea de Kotiza: un token de otra app no entra.
 *
 * Acceso: contrato de uso KOTIZA BASE con el rol userKotiza (lo crea Authoriza
 * al registrarse o activar Kotiza). Las facturas de Kotiza, cuando haya
 * planes, van ligadas a ese contrato y se pagan en FactoNet.
 */

export const ROLES_KOTIZA = ['userKotiza', 'adminKotiza'] as const

export interface Cuenta {
  id: string
  correo: string
  rol: string
  tenantId: string | null
  contratoId: string | null
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request { cuenta?: Cuenta }
  }
}

export const authoriza = {
  api: () => (process.env.AUTHORIZA_API_URL || 'http://localhost:3000').replace(/\/$/, ''),
  secreto: () => process.env.AUTHORIZA_JWT_SECRET || '',
  factonet: () => process.env.FACTONET_URL || 'https://billing.cyclonet.com.co',
}

export function exigirCuenta(req: Request, res: Response, next: NextFunction) {
  const encabezado = req.headers.authorization || ''
  const token = encabezado.startsWith('Bearer ') ? encabezado.slice(7) : ''
  if (!token) return res.status(401).json({ error: 'Inicia sesión para continuar', code: 'SIN_SESION' })

  const secreto = authoriza.secreto()
  if (!secreto) {
    console.error('[authoriza] Falta AUTHORIZA_JWT_SECRET: no se puede validar ninguna sesión')
    return res.status(503).json({ error: 'No pudimos verificar tu sesión. Intenta de nuevo.' })
  }

  try {
    const p = jwt.verify(token, secreto) as jwt.JwtPayload & Record<string, any>
    if (!p.rol || !(ROLES_KOTIZA as readonly string[]).includes(p.rol)) {
      return res.status(403).json({ error: 'Tu cuenta CycloNet todavía no tiene Kotiza activa.', code: 'SIN_KOTIZA' })
    }
    req.cuenta = {
      id: String(p.sub || p.id),
      correo: String(p.email || p.username || ''),
      rol: p.rol,
      tenantId: p.tenantId ?? null,
      contratoId: p.contractId ?? null,
    }
    next()
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) return res.status(401).json({ error: 'Tu sesión venció', code: 'SESION_VENCIDA' })
    return res.status(401).json({ error: 'Sesión inválida', code: 'SESION_INVALIDA' })
  }
}

/* ------------------------------------------------------------------------ */
/* Planes, contrato y facturas (Authoriza es la fuente; se paga en FactoNet) */
/* ------------------------------------------------------------------------ */


const interno = () => ({ 'Content-Type': 'application/json', 'x-internal-key': process.env.INTERNAL_API_KEY || '' })

async function pedirAuthoriza<T>(ruta: string, init: RequestInit = {}, ms = 6000): Promise<{ status: number; datos: T | null }> {
  const r = await fetch(`${authoriza.api()}/api${ruta}`, { ...init, signal: AbortSignal.timeout(ms) })
  const texto = await r.text()
  let datos: T | null = null
  try { datos = texto ? (JSON.parse(texto) as T) : null } catch { datos = null }
  return { status: r.status, datos }
}

export interface ContratoKotiza {
  /** null = KOTIZA BASE (Gratis) o sin contrato */
  plan: Exclude<ClavePlan, 'gratis'> | null
  paquete: string | null
  contratoId: string | null
  limites: LimitesContrato | null
}

const cacheContrato = new Map<string, { valor: ContratoKotiza; vence: number }>()
const TTL_CONTRATO = 5 * 60_000

/**
 * Contrato de Kotiza que rige la cuenta (contracts/tenant/:id/limits). Si
 * hay uno pagado (BÁSICO, NEGOCIO o PRO) sale con sus topes. null = Authoriza
 * no respondió: quien llama usa lo último que guardó.
 */
export async function contratoKotiza(cuentaId: string, fresco = false): Promise<ContratoKotiza | null> {
  const c = cacheContrato.get(cuentaId)
  if (!fresco && c && c.vence > Date.now()) return c.valor
  try {
    const { status, datos } = await pedirAuthoriza<{
      packageName?: string; contractId?: string
      limits?: { variableName: string; maxValue: number; targetApplication?: string }[]
    }>(`/contracts/tenant/${encodeURIComponent(cuentaId)}/limits?application=Kotiza`, {}, 4000)
    let valor: ContratoKotiza = { plan: null, paquete: null, contratoId: null, limites: null }
    if (status === 200 && datos) {
      const vars = new Map((datos.limits ?? []).filter((l) => l.targetApplication?.toLowerCase() === 'kotiza').map((l) => [l.variableName, Number(l.maxValue)]))
      const limites: LimitesContrato = {}
      if (vars.has('kotizaCotizadores')) limites.negocios = vars.get('kotizaCotizadores')!
      if (vars.has('kotizaCotizacionesMes')) limites.cotizacionesMes = vars.get('kotizaCotizacionesMes')! >= ILIMITADO ? null : vars.get('kotizaCotizacionesMes')!
      if (vars.has('kotizaSinMarca')) limites.sinMarca = vars.get('kotizaSinMarca') === 1
      valor = { plan: claveDePaquete(datos.packageName), paquete: datos.packageName ?? null, contratoId: datos.contractId ?? null, limites: vars.size ? limites : null }
    } else if (status !== 404) {
      throw new Error(`limits ${status}`)
    }
    cacheContrato.set(cuentaId, { valor, vence: Date.now() + TTL_CONTRATO })
    return valor
  } catch (e) {
    console.warn('[authoriza] No se pudo leer el contrato de Kotiza:', (e as Error).message)
    return null
  }
}

export const olvidarContrato = (cuentaId: string) => cacheContrato.delete(cuentaId)

export interface PaqueteKotiza { packageId: string; plan: Exclude<ClavePlan, 'gratis'>; nombre: string; precioMes: number; precioAnual: number | null }

let cachePaquetes: { valor: PaqueteKotiza[]; vence: number } | null = null

/** Planes que se venden (packages/landing?application=Kotiza). null = Authoriza no respondió. */
export async function paquetesKotiza(): Promise<PaqueteKotiza[] | null> {
  if (cachePaquetes && cachePaquetes.vence > Date.now()) return cachePaquetes.valor
  try {
    const { status, datos } = await pedirAuthoriza<{ packageId: string; name: string; displayName?: string; price: number; annualPrice: number | null }[]>('/packages/landing?application=Kotiza')
    if (status !== 200 || !Array.isArray(datos)) throw new Error(`landing ${status}`)
    const valor = datos.flatMap((p) => {
      const plan = claveDePaquete(p.name)
      return plan ? [{ packageId: p.packageId, plan, nombre: p.displayName || p.name, precioMes: Number(p.price) || 0, precioAnual: p.annualPrice != null ? Number(p.annualPrice) : null }] : []
    })
    cachePaquetes = { valor, vence: Date.now() + 10 * 60_000 }
    return valor
  } catch (e) {
    console.warn('[authoriza] No se pudieron leer los planes de Kotiza:', (e as Error).message)
    return null
  }
}

/** Versiones de los documentos que acepta quien contrata (las mismas del registro en Kotiza). */
export const LEGAL_VERSIONS = { terms: 'kotiza-terminos-2026-12-09', habeasData: 'cyclonet-datos-2026-09-25' } as const

export class ErrorAuthoriza extends Error {
  constructor(public status: number, mensaje: string) { super(mensaje) }
}

/**
 * Contrata o cambia el plan (auth/internal/upgrade-plan). La aceptación de
 * Términos + datos es la firma del contrato: queda activo de inmediato y la
 * factura se paga en FactoNet.
 */
export async function contratarPlan(input: {
  correo: string; packageId: string; ciclo: 'mensual' | 'anual'; ip: string | null; navegador: string | null
}): Promise<{ mensaje: string; pendiente: boolean }> {
  if (!process.env.INTERNAL_API_KEY) throw new ErrorAuthoriza(503, 'Kotiza no tiene configurada la conexión con Authoriza (INTERNAL_API_KEY).')
  let r: { status: number; datos: { message?: string | string[]; pendingActivation?: boolean } | null }
  try {
    r = await pedirAuthoriza('/auth/internal/upgrade-plan', {
      method: 'POST',
      headers: interno(),
      body: JSON.stringify({
        email: input.correo,
        packageId: input.packageId,
        billingCycle: input.ciclo === 'anual' ? 'annual' : 'monthly',
        acceptTerms: true,
        acceptHabeasData: true,
        termsVersion: LEGAL_VERSIONS.terms,
        habeasDataVersion: LEGAL_VERSIONS.habeasData,
        consentMeta: { ipAddress: input.ip, userAgent: input.navegador?.slice(0, 500) ?? null },
      }),
    }, 15000)
  } catch {
    throw new ErrorAuthoriza(503, 'No pudimos conectar con CycloNet para cambiar tu plan. Intenta en un momento.')
  }
  const msg = Array.isArray(r.datos?.message) ? r.datos!.message.join(' ') : r.datos?.message
  if (r.status >= 400) throw new ErrorAuthoriza(r.status >= 500 ? 502 : 400, msg || 'No pudimos cambiar tu plan.')
  return { mensaje: msg || 'Tu plan quedó activo.', pendiente: !!r.datos?.pendingActivation }
}

export type EstadoFactura = 'por_pagar' | 'vence_hoy' | 'vencida' | 'suspendida' | 'en_revision' | 'pagada'

const ESTADOS: Record<string, EstadoFactura> = {
  Unconfirmed: 'por_pagar', Issued: 'por_pagar', Notification1: 'vence_hoy', 'In arrears': 'vencida',
  Notification2: 'vencida', Suspended: 'suspendida', 'Payment Reported': 'en_revision', Paid: 'pagada',
}

export interface FacturaKotiza {
  codigo: string; estado: EstadoFactura; total: number
  emitida: string | null; vence: string | null; pagada: string | null
  periodo: { desde: string | null; hasta: string | null }; plan: string | null
  /** Abre la factura en FactoNet para pagarla */
  url: string
}

const dia = (d: unknown) => (d && /^\d{4}-\d{2}-\d{2}/.test(String(d)) ? String(d).slice(0, 10) : null)

/** Facturas de Kotiza de la cuenta. null = Authoriza no respondió. */
export async function facturasKotiza(cuentaId: string): Promise<FacturaKotiza[] | null> {
  try {
    const { status, datos } = await pedirAuthoriza<any[]>(`/invoices/tenant/${encodeURIComponent(cuentaId)}/application/Kotiza?limit=24`, { headers: interno() }, 8000)
    if (status !== 200 || !Array.isArray(datos)) return null
    const base = authoriza.factonet().replace(/\/+$/, '')
    return datos.map((f) => {
      const codigo = String(f.code)
      const total = Number(f.total ?? f.totalValue ?? f.value) || 0
      return {
        codigo, estado: ESTADOS[f.status] ?? 'por_pagar', total: Math.round(total),
        emitida: dia(f.issueDate), vence: dia(f.expirationDate), pagada: dia(f.paymentDate),
        periodo: { desde: dia(f.periodStart), hasta: dia(f.periodEnd) }, plan: f.plan?.name ?? null,
        url: `${base}/invoices?pagar=${encodeURIComponent(codigo)}`,
      }
    })
  } catch {
    return null
  }
}
