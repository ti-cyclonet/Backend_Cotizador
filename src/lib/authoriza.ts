import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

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
