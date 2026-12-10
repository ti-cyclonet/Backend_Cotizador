import { Router } from 'express'
import { authoriza, exigirCuenta } from '../lib/authoriza'

/** Cuenta del negocio (viene del JWT de Authoriza). */
export const cuenta = Router()

cuenta.use(exigirCuenta)

cuenta.get('/', (req, res) => {
  res.json({
    cuenta: req.cuenta,
    // Donde el negocio ve su contrato y paga sus facturas (mismo correo y contraseña)
    facturacion: authoriza.factonet(),
  })
})
