import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { ZodError } from 'zod'
import { sectores } from './rutas/sectores'
import { cuenta } from './rutas/cuenta'
import { negocios } from './rutas/negocios'
import { publico } from './rutas/publico'
import { rutasAgenda } from './rutas/agenda'
import { rutasFotos } from './rutas/fotos'
import { citas } from './rutas/citas'
import { interno } from './rutas/interno'
import { origenCatalogo } from './lib/catalogo'

const origenes = (process.env.CORS_ORIGINS || 'http://localhost:9300').split(',').map((s) => s.trim())

export const app = express()

app.disable('x-powered-by')
// Detrás de nginx: sin esto todos los clientes comparten una sola IP y los límites de envío
app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: origenes, credentials: true }))
app.use(express.json({ limit: '2mb' }))
// Las fotos llevan su propio límite: un cotizador puede pedir varias decenas al abrirse
const esFoto = (ruta: string) => /^\/api\/publico\/[^/]+\/fotos\//.test(ruta)
// Magenta llama siempre desde la misma dirección: no comparte el límite de las personas
const esInterno = (ruta: string) => ruta.startsWith('/api/internal/')
const limite = (limit: number, skip: (req: express.Request) => boolean) => rateLimit({ windowMs: 60_000, limit, skip, standardHeaders: 'draft-7', legacyHeaders: false })
app.use('/api', limite(300, (req) => esFoto(req.originalUrl) || esInterno(req.originalUrl)))
app.use('/api', limite(2000, (req) => !esFoto(req.originalUrl) && !esInterno(req.originalUrl)))

app.get('/api/estado', (_req, res) => res.json({
  ok: true, servicio: 'kotiza', catalogo: origenCatalogo(), base: Boolean(process.env.DATABASE_URL), hora: new Date().toISOString(),
}))
app.use('/api/internal', interno)
app.use('/api/sectores', sectores)
app.use('/api/cuenta', cuenta)
app.use('/api/negocios/:id', (req, res, next) => (/^\/(agenda|bloqueos|citas|magenta)(\/|$)/.test(req.path) ? rutasAgenda(req, res, next) : next()))
app.use('/api/negocios/:id/fotos', rutasFotos)
app.use('/api/negocios', negocios)
app.use('/api/publico/citas', citas)
app.use('/api/publico', publico)

app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }))

const errores: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: 'Datos inválidos', detalle: err.flatten() })
  console.error(err)
  res.status(500).json({ error: 'Error interno' })
}
app.use(errores)
