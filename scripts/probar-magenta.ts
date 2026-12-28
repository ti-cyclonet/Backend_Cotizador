/**
 * Prueba de la conexión con Magenta: qué se envía al confirmar, mover y
 * cancelar una cita, y qué pasa si Magenta no responde. Contra una base
 * PostgreSQL LOCAL y un Magenta simulado:
 *
 *   npm run probar:magenta
 *
 * Solo usa cuentas "magenta-…" y las borra al terminar.
 */
import express from 'express'
import type { AddressInfo } from 'node:net'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { fechaCo, instante } from '../src/lib/horarios'

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL || '')) {
  console.error('Esta prueba solo corre contra una base local (DATABASE_URL en localhost).')
  process.exit(1)
}
const CLAVE = 'clave-de-prueba-local'
process.env.AUTHORIZA_JWT_SECRET = CLAVE
process.env.INTERNAL_API_KEY = 'clave-interna-de-prueba'

let fallas = 0
function revisar(nombre: string, ok: boolean, detalle?: unknown) {
  if (!ok) fallas++
  console.log(`${ok ? 'ok   ' : 'FALLA'} ${nombre}${ok ? '' : ` → ${JSON.stringify(detalle)}`}`)
}

async function main() {
  const a = express()
  a.get('/api/contracts/tenant/:id/limits', (req, res) => res.json({ contractId: `c-${req.params.id}`, packageName: 'KOTIZA BASE', isBillable: false, limits: [] }))
  /** Magenta simulado: guarda lo que recibe y se puede "caer" */
  const m = { usa: false, caido: false, rechaza: '', recibido: [] as any[], ordenes: new Map<string, string>() }
  a.use('/api/internal/kotiza', express.json(), (req, res, next) => {
    if (m.caido) return void res.status(503).end()
    if (req.headers['x-internal-key'] !== process.env.INTERNAL_API_KEY) return void res.status(401).end()
    next()
  })
  a.get('/api/internal/kotiza/accounts/:id', (_req, res) => res.json({ usesMagenta: m.usa, name: m.usa ? 'Clima Norte' : null }))
  a.put('/api/internal/kotiza/appointments/:id', (req, res) => {
    m.recibido.push({ id: req.params.id, ...req.body })
    if (req.params.id === m.rechaza) return void res.status(400).end()
    if (!m.ordenes.has(req.params.id) && req.body.status === 'CONFIRMED') m.ordenes.set(req.params.id, `MGT-001-0000${m.ordenes.size + 1}`)
    res.json({ linked: true, workOrderCode: m.ordenes.get(req.params.id) ?? null })
  })
  a.use((_req, res) => res.json([]))
  const falso = a.listen(0)
  process.env.AUTHORIZA_API_URL = process.env.MAGENTA_API_URL = `http://localhost:${(falso.address() as AddressInfo).port}`

  const { prisma } = await import('../src/lib/prisma')
  const { reintentarMagenta } = await import('../src/lib/magenta')
  const limpiar = () => Promise.all([
    prisma.cuenta.deleteMany({ where: { id: { startsWith: 'magenta-' } } }),
    prisma.precioObservado.deleteMany({ where: { cuentaId: { startsWith: 'magenta-' } } }),
  ])
  await limpiar()
  const { app } = await import('../src/app')
  const servidor = app.listen(0)
  const api = `http://localhost:${(servidor.address() as AddressInfo).port}/api`
  const token = jwt.sign({ sub: 'magenta-1', email: 'magenta-1@prueba.co', rol: 'userKotiza' }, CLAVE, { expiresIn: '1h' })
  let ip = 1
  const pedir = async (ruta: string, metodo = 'GET', cuerpo?: unknown, publico = false) => {
    const r = await fetch(api + ruta, {
      method: metodo, body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': publico ? `10.2.0.${ip++}` : '10.0.0.1', ...(publico ? {} : { Authorization: `Bearer ${token}` }) },
    })
    return { status: r.status, cuerpo: await r.json().catch(() => null) as any }
  }
  /** El envío no hace esperar a la cita: se espera aquí hasta que se cumpla */
  const hasta = async (f: () => Promise<boolean> | boolean) => { for (let i = 0; i < 60; i++) { if (await f()) return true; await new Promise((r) => setTimeout(r, 50)) } return false }

  try {
    const marca = { logo: null, principal: '#7C3AED', acento: '#08B4D6' }
    const id = randomUUID(), idSalon = randomUUID()
    const slug = (await pedir(`/negocios/${id}`, 'PUT', { nombre: 'Taller Magenta', sector: 'mantenimiento', ciudad: 'Cali', especialidades: ['climatizacion'], unidades: { 'MAN-AIR-001': 120000 }, marca, whatsapp: '3001234567' })).cuerpo.slug as string
    await pedir(`/negocios/${idSalon}`, 'PUT', { nombre: 'Salón Magenta', sector: 'belleza', ciudad: 'Cali', especialidades: ['peluqueria'], unidades: { 'BEL-CAB-001': 55000 }, marca })
    const config = (await pedir(`/negocios/${id}/agenda`)).cuerpo.config
    await pedir(`/negocios/${id}/agenda`, 'PUT', { ...config, activa: true, dias: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [{ desde: '08:00', hasta: '18:00' }]])), duraciones: { 'MAN-AIR-001': 60 } })

    /* ----- conectar ----- */
    const sin = await pedir(`/negocios/${id}/magenta`)
    revisar('sin cuenta en Magenta lo dice y no deja conectar', sin.cuerpo.estado === 'sin-cuenta' && (await pedir(`/negocios/${id}/magenta`, 'PUT', { activa: true })).status === 409, sin)
    m.usa = true
    m.caido = true
    revisar('si Magenta no responde tampoco se conecta', (await pedir(`/negocios/${id}/magenta`)).cuerpo.estado === 'sin-respuesta' && (await pedir(`/negocios/${id}/magenta`, 'PUT', { activa: true })).status === 503)
    m.caido = false
    revisar('otro sector no se conecta', (await pedir(`/negocios/${idSalon}/magenta`)).cuerpo.estado === 'no-aplica' && (await pedir(`/negocios/${idSalon}/magenta`, 'PUT', { activa: true })).status === 409)

    const dia = fechaCo(new Date(Date.now() + 3 * 86_400_000))
    const cita = (hora: string, celular: string, direccion?: string) => pedir(`/publico/${slug}/cotizaciones`, 'POST', {
      cliente: { nombre: 'Ana Pérez', celular }, items: [{ nombre: 'Mantenimiento de aire', cantidad: 2, precio: 240000 }], ajustes: [{ nombre: 'Urgente', valor: '+20 %' }],
      total: 240000, rango: [228000, 264000], nota: 'Es un segundo piso', acepta: true, cita: { fecha: dia, hora, servicios: [{ id: 'MAN-AIR-001', cantidad: 1 }], correo: null, direccion },
    }, true)
    const ver = (clave: string) => prisma.cita.findUniqueOrThrow({ where: { clave } })
    const hacer = (cid: string, accion: object) => pedir(`/negocios/${id}/citas/${cid}`, 'PATCH', accion)

    const previa = await ver((await cita('16:00', '3001110000')).cuerpo.cita.clave)
    await hacer(previa.id, { accion: 'confirmar' })
    revisar('sin conectar no se envía nada ni se pide dirección', m.recibido.length === 0 && (await pedir(`/publico/${slug}`, 'GET', undefined, true)).cuerpo.pideDireccion === false)

    const on = await pedir(`/negocios/${id}/magenta`, 'PUT', { activa: true })
    revisar('con cuenta se conecta y muestra cuál es', on.status === 200 && on.cuerpo.activa && on.cuerpo.nombre === 'Clima Norte', on)
    revisar('al conectar pasan las citas que ya estaban confirmadas', await hasta(async () => !!(await ver(previa.clave)).magentaOrden), await ver(previa.clave))
    revisar('ahora el cotizador pide la dirección', (await pedir(`/publico/${slug}`, 'GET', undefined, true)).cuerpo.pideDireccion === true)
    await pedir(`/negocios/${id}`, 'PUT', { nombre: 'Taller Magenta', sector: 'mantenimiento', unidades: { 'MAN-AIR-001': 120000 }, marca })
    revisar('guardar el catálogo no la desconecta', (await pedir(`/negocios/${id}/magenta`)).cuerpo.activa === true)

    /* ----- una cita completa ----- */
    m.recibido = []
    const c = await ver((await cita('09:00', '3005551234', 'Cra 5 # 10-20, apto 201')).cuerpo.cita.clave)
    await new Promise((r) => setTimeout(r, 150))
    revisar('una cita sin confirmar no crea orden', m.recibido.length === 0 && c.direccion === 'Cra 5 # 10-20, apto 201')
    const conf = await hacer(c.id, { accion: 'confirmar' })
    await hasta(async () => !!(await ver(c.clave)).magentaOrden)
    const e = m.recibido[0]
    revisar('al confirmar sale con cliente, dirección, hora, duración y precio', conf.status === 200 && e?.status === 'CONFIRMED' && e.authorizaUserId === 'magenta-1' && e.address === c.direccion
      && e.scheduledAt === instante(dia, '09:00').toISOString() && e.durationMinutes === 60 && e.quotedPrice === 240000 && e.client.phone === '3005551234', e)
    revisar('la orden explica qué pidió', /2 × Mantenimiento de aire/.test(e?.description) && /Urgente/.test(e?.description) && /segundo piso/.test(e?.description), e?.description)
    const vista = (await pedir(`/negocios/${id}/citas?desde=${dia}&hasta=${dia}`)).cuerpo.find((x: any) => x.id === c.id)
    revisar('el negocio ve el código de la orden', /^MGT-/.test(vista?.magenta.orden) && !vista.magenta.pendiente, vista)
    const publica = (await pedir(`/publico/citas/${c.clave}`, 'GET', undefined, true)).cuerpo
    revisar('el enlace del cliente no muestra su dirección ni la orden', !JSON.stringify(publica).includes('Cra 5') && !JSON.stringify(publica).includes('MGT-'))

    const ultimo = () => m.recibido.filter((x) => x.id === c.id).at(-1)
    await hacer(c.id, { accion: 'mover', fecha: dia, hora: '11:00' })
    revisar('mover la cita avisa la hora nueva', await hasta(() => ultimo().scheduledAt === instante(dia, '11:00').toISOString()), ultimo())
    await pedir(`/publico/citas/${c.clave}/mover`, 'POST', { fecha: dia, hora: '13:00' }, true)
    revisar('si el cliente pide otra hora, la orden queda en espera', await hasta(() => ultimo().status === 'PENDING'), ultimo())

    /* ----- Magenta caída ----- */
    m.caido = true
    const cancelada = await pedir(`/publico/citas/${c.clave}/cancelar`, 'POST', undefined, true)
    revisar('con Magenta caída el cliente cancela igual', cancelada.status === 200 && cancelada.cuerpo.estado === 'cancelada', cancelada)
    await reintentarMagenta()
    revisar('y queda pendiente de enviar', (await ver(c.clave)).magentaPendiente)
    m.caido = false
    await reintentarMagenta()
    revisar('cuando vuelve, se envía sola', ultimo().status === 'CANCELLED' && ultimo().cancelledByClient === true && !(await ver(c.clave)).magentaPendiente, ultimo())

    const x = await ver((await cita('14:00', '3006660001', 'Calle 1 # 2-3')).cuerpo.cita.clave)
    const y = await ver((await cita('15:00', '3006660002', 'Calle 4 # 5-6')).cuerpo.cita.clave)
    m.rechaza = x.id
    await hacer(x.id, { accion: 'confirmar' })
    await hacer(y.id, { accion: 'confirmar' })
    await reintentarMagenta()
    revisar('una cita que Magenta no acepta no frena las demás', !!(await ver(y.clave)).magentaOrden && (await ver(x.clave)).magentaPendiente)

    await pedir(`/negocios/${id}/magenta`, 'PUT', { activa: false })
    m.recibido = []
    await hacer(y.id, { accion: 'cancelar' })
    await reintentarMagenta()
    revisar('desconectada no envía nada más', m.recibido.length === 0 && !(await ver(x.clave)).magentaPendiente)
    m.rechaza = ''
    await pedir(`/negocios/${id}/magenta`, 'PUT', { activa: true })
    revisar('al volver a conectar cancela la orden que quedó vieja', await hasta(() => m.recibido.some((r) => r.id === y.id && r.status === 'CANCELLED')), m.recibido)
    await hasta(async () => !(await prisma.cita.count({ where: { magentaPendiente: true, negocioId: id } })))
  } finally {
    await limpiar()
    servidor.closeAllConnections()
    await new Promise((r) => servidor.close(r))
    falso.close()
    await prisma.$disconnect()
  }
  process.exitCode = fallas ? 1 : 0
}
main()
