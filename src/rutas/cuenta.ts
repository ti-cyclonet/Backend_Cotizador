import { Router } from 'express'
import { authoriza, exigirCuenta } from '../lib/authoriza'
import { datos } from '../lib/negocios'
import { PLANES, PRUEBA } from '../lib/planes'

/** Cuenta del negocio (viene del JWT de Authoriza), su plan y la prueba gratuita. */
export const cuenta = Router()

cuenta.use(exigirCuenta)

cuenta.get('/', async (req, res, next) => {
  try {
    const resumen = await datos.cuenta(req.cuenta!.id)
    res.json({
      cuenta: req.cuenta,
      ...resumen,
      planes: PLANES,
      diasPrueba: PRUEBA.dias,
      // Donde el negocio ve su contrato y paga sus facturas (mismo correo y contraseña)
      facturacion: authoriza.factonet(),
    })
  } catch (e) { next(e) }
})
