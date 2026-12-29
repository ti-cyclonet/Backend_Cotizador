import { Router } from 'express'
import { z } from 'zod'
import { exigirCuenta } from '../lib/authoriza'
import { exigirBase } from '../lib/base'
import { ErrorFoto, fotos, TOPE_FOTOS } from '../lib/fotos'
import { datos } from '../lib/negocios'

/** Fotos de los servicios, para el dueño del cotizador. La imagen se ve por la ruta pública. */
export const rutasFotos = Router({ mergeParams: true })

rutasFotos.use(exigirCuenta, exigirBase)

const id = z.string().uuid('Negocio inválido')
const codigo = z.string().trim().min(1).max(30)
// Reducidas en el navegador: 1080 px la grande y 240 px la miniatura
const imagen = (max: number) => z.string().max(max).regex(/^data:image\/(jpeg|webp);base64,/, 'Foto inválida')
const cuerpo = z.object({ foto: imagen(300_000), mini: imagen(60_000) })

const negocioDe = (req: { cuenta?: { id: string }; params: unknown }) =>
  datos.negocio(req.cuenta!.id, id.parse((req.params as { id: string }).id))

rutasFotos.get('/', async (req, res, next) => {
  try {
    const n = await negocioDe(req)
    if (!n) return res.status(404).json({ error: 'Negocio no encontrado' })
    res.json({ fotos: await fotos.de(n), tope: TOPE_FOTOS })
  } catch (e) { next(e) }
})

rutasFotos.put('/:codigo', async (req, res, next) => {
  try {
    const n = await negocioDe(req)
    if (!n) return res.status(404).json({ error: 'Negocio no encontrado' })
    res.json({ version: await fotos.guardar(n, codigo.parse(req.params.codigo), cuerpo.parse(req.body)) })
  } catch (e) {
    if (e instanceof ErrorFoto) return res.status(e.codigo === 'LIMITE_FOTOS' ? 409 : 400).json({ error: e.message, code: e.codigo })
    next(e)
  }
})

rutasFotos.delete('/:codigo', async (req, res, next) => {
  try {
    const n = await negocioDe(req)
    if (!n) return res.status(404).json({ error: 'Negocio no encontrado' })
    await fotos.quitar(n.id, codigo.parse(req.params.codigo))
    res.status(204).end()
  } catch (e) { next(e) }
})
