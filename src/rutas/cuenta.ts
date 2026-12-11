import { Router, type Request } from 'express'
import { z } from 'zod'
import { authoriza, contratarPlan, ErrorAuthoriza, exigirCuenta, facturasKotiza, olvidarContrato, paquetesKotiza } from '../lib/authoriza'
import { exigirBase } from '../lib/base'
import { datos } from '../lib/negocios'
import { PLANES, PRUEBA, type Plan } from '../lib/planes'

/**
 * Cuenta del negocio (viene del JWT de Authoriza), su plan y la prueba
 * gratuita. Los planes pagos son paquetes de Authoriza: aquí se contratan y
 * sus facturas se pagan en FactoNet con el mismo correo y contraseña.
 */
export const cuenta = Router()

cuenta.use(exigirCuenta, exigirBase)

export interface PlanVenta extends Plan {
  /** Paquete de Authoriza; null = no se puede contratar ahora (o es Gratis) */
  packageId: string | null
}

/** Los planes con el precio y el paquete que tiene Authoriza (si responde). */
async function planesEnVenta(): Promise<{ planes: PlanVenta[]; disponibles: boolean }> {
  const paquetes = await paquetesKotiza()
  return {
    disponibles: !!paquetes?.length,
    planes: PLANES.map((p) => {
      const pk = paquetes?.find((x) => x.plan === p.clave)
      return pk
        ? { ...p, packageId: pk.packageId, precioMes: pk.precioMes || p.precioMes, precioAnual: pk.precioAnual ?? p.precioAnual }
        : { ...p, packageId: null }
    }),
  }
}

/** Lo que la app necesita de la cuenta: plan, prueba, uso y planes en venta. */
async function estadoCuenta(s: NonNullable<Request['cuenta']>, fresco: boolean) {
  const [resumen, venta] = await Promise.all([datos.cuenta(s, { fresco }), planesEnVenta()])
  return {
    cuenta: { id: s.id, correo: s.correo },
    ...resumen,
    planes: venta.planes,
    planesDisponibles: venta.disponibles,
    diasPrueba: PRUEBA.dias,
    // Donde el negocio ve su contrato y paga sus facturas (mismo correo y contraseña)
    facturacion: authoriza.factonet(),
  }
}

cuenta.get('/', async (req, res, next) => {
  try { res.json(await estadoCuenta(req.cuenta!, req.query.fresco === '1')) } catch (e) { next(e) }
})

const contratar = z.object({
  plan: z.enum(['basico', 'negocio', 'pro']),
  ciclo: z.enum(['mensual', 'anual']).default('mensual'),
  // Aceptar los Términos de Kotiza y la autorización de datos ES la firma del contrato
  acepta: z.literal(true, { errorMap: () => ({ message: 'Para contratar debes aceptar los Términos y la autorización de datos' }) }),
})

/** Contrata o cambia el plan en Authoriza; la factura se paga en FactoNet. */
cuenta.post('/plan', async (req, res, next) => {
  try {
    const { plan, ciclo } = contratar.parse(req.body)
    const { planes } = await planesEnVenta()
    const elegido = planes.find((p) => p.clave === plan)
    if (!elegido?.packageId) {
      return res.status(503).json({ error: 'Este plan no se puede contratar en este momento. Intenta en un rato.', code: 'PLANES_NO_DISPONIBLES' })
    }
    const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.ip || null
    const r = await contratarPlan({ correo: req.cuenta!.correo, packageId: elegido.packageId, ciclo, ip, navegador: req.headers['user-agent'] ?? null })
    olvidarContrato(req.cuenta!.id)
    res.json({ mensaje: r.mensaje, pendiente: r.pendiente, factonet: authoriza.factonet(), ...(await estadoCuenta(req.cuenta!, true)) })
  } catch (e) {
    if (e instanceof ErrorAuthoriza) return res.status(e.status).json({ error: e.message })
    next(e)
  }
})

/** Facturas de Kotiza (las emite Authoriza y se pagan en FactoNet). */
cuenta.get('/facturas', async (req, res, next) => {
  try {
    const facturas = await facturasKotiza(req.cuenta!.id)
    res.json({ disponible: facturas !== null, facturas: facturas ?? [], factonet: authoriza.factonet() })
  } catch (e) { next(e) }
})
