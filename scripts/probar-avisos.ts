/**
 * Prueba de los correos de la agenda: a quién le llegan, cuándo y qué dicen.
 * Authoriza es un servidor simulado que guarda los correos: no sale ninguno.
 * Contra una base PostgreSQL LOCAL:
 *
 *   npm run probar:avisos
 *
 * Solo usa la cuenta "avisos-1" y la borra al terminar.
 */
import express from 'express'
import type { AddressInfo } from 'node:net'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL || '')) {
  console.error('Esta prueba solo corre contra una base local (DATABASE_URL en localhost).')
  process.exit(1)
}
const CLAVE = 'clave-de-prueba-local'
process.env.AUTHORIZA_JWT_SECRET = CLAVE
process.env.INTERNAL_API_KEY = 'clave-interna-de-prueba'
process.env.APP_URL = 'https://app.prueba/'

let fallas = 0
function revisar(nombre: string, ok: boolean, detalle?: unknown) {
  if (!ok) fallas++
  console.log(`${ok ? 'ok   ' : 'FALLA'} ${nombre}${ok ? '' : ` → ${JSON.stringify(detalle)}`}`)
}
const HORA = 3_600_000

async function main() {
  interface Correo { to: string; templateCode: string; tenantId: string; variables: Record<string, string>; clave: string }
  let buzon: Correo[] = []
  let caido = false
  const a = express()
  a.use(express.json())
  a.post('/api/notifications/send', (req, res) => {
    if (caido) return void res.status(500).json({})
    buzon.push({ ...req.body, clave: String(req.headers['x-internal-key']) })
    res.json({ success: true })
  })
  a.get('/api/contracts/tenant/:id/limits', (_req, res) => res.json({ contractId: 'c', packageName: 'KOTIZA BASE', limits: [] }))
  a.use((_req, res) => res.json([]))
  const falso = a.listen(0)
  process.env.AUTHORIZA_API_URL = `http://localhost:${(falso.address() as AddressInfo).port}`

  const { prisma } = await import('../src/lib/prisma')
  const { revisarAvisos } = await import('../src/lib/avisos')
  const limpiar = () => prisma.cuenta.deleteMany({ where: { id: 'avisos-1' } })
  await limpiar()
  const { app } = await import('../src/app')
  const servidor = app.listen(0)
  const api = `http://localhost:${(servidor.address() as AddressInfo).port}/api`
  const token = jwt.sign({ sub: 'avisos-1', email: 'dueno@prueba.co', rol: 'userKotiza' }, CLAVE, { expiresIn: '1h' })
  let ip = 1
  const pedir = async (ruta: string, metodo = 'GET', cuerpo?: unknown, conCuenta = true) => {
    const r = await fetch(api + ruta, {
      method: metodo, body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': conCuenta ? '10.0.0.1' : `10.2.0.${ip++}`, ...(conCuenta ? { Authorization: `Bearer ${token}` } : {}) },
    })
    return { status: r.status, cuerpo: (await r.json().catch(() => null)) as any }
  }
  /** Lo que llegó desde la última vez (los envíos no hacen esperar a la respuesta) */
  const llegaron = async (n: number) => {
    for (let i = 0; i < 40 && buzon.length < n; i++) await new Promise((r) => setTimeout(r, 50))
    await new Promise((r) => setTimeout(r, 120))
    const x = buzon
    buzon = []
    return x
  }

  try {
    const id = randomUUID()
    const slug = (await pedir(`/negocios/${id}`, 'PUT', {
      nombre: 'Taller <b>Uno</b>', sector: 'mantenimiento', ciudad: 'Cali', especialidades: ['climatizacion'], unidades: { 'MAN-AIR-001': 120000 },
      marca: { logo: null, principal: '#7C3AED', acento: '#08B4D6' }, whatsapp: '3001234567',
    })).cuerpo.slug as string
    const ag = (await pedir(`/negocios/${id}/agenda`)).cuerpo.config
    revisar('los avisos vienen encendidos', ag.avisos === true)
    const dias = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [{ desde: '08:00', hasta: '12:00' }]]))
    const { avisos: _x, ...vieja } = { ...ag, activa: true, dias }
    revisar('una app sin actualizar puede guardar horarios', (await pedir(`/negocios/${id}/agenda`, 'PUT', vieja)).cuerpo.avisos === true)

    const libres = (await pedir(`/publico/${slug}/horarios?servicios=MAN-AIR-001:1`, 'GET', undefined, false)).cuerpo.dias
    const fecha = libres[4].fecha as string
    const pedirCita = (hora: string, correo?: string, nombre = 'Ana $& Pérez') => pedir(`/publico/${slug}/cotizaciones`, 'POST', {
      cliente: { nombre, celular: `30055500${ip}` }, items: [{ nombre: 'Servicio secreto', cantidad: 1, precio: 120000 }], ajustes: [],
      total: 120000, rango: [114000, 132000], nota: 'nota secreta', acepta: true, cita: { fecha, hora, servicios: [{ id: 'MAN-AIR-001', cantidad: 1 }], ...(correo === undefined ? {} : { correo }) },
    }, false)

    revisar('rechaza un correo mal escrito', (await pedirCita('08:00', 'ana@')).status === 400)
    const una = await pedirCita('08:00', ' Ana@Prueba.co ')
    let c = await llegaron(1)
    revisar('al pedir cita solo se avisa al negocio', c.length === 1 && c[0].to === 'dueno@prueba.co' && c[0].templateCode === 'KOTIZA_CITA' && c[0].clave === 'clave-interna-de-prueba' && c[0].tenantId === 'avisos-1', c)
    revisar('el correo del negocio lleva a su agenda', c[0]?.variables.url === 'https://app.prueba/agenda' && /8:00 a\. m\./.test(c[0].variables.fecha) && /hasta el/.test(c[0].variables.texto), c[0]?.variables)
    revisar('lo que escribe una persona va escapado', !/[<>${}]/.test(Object.values(c[0]?.variables ?? {}).join('')), c[0]?.variables)
    revisar('ningún correo cuenta los servicios ni la nota', !/secret/.test(JSON.stringify(c)))

    const lista = async () => (await pedir(`/negocios/${id}/citas?desde=${fecha}&hasta=${fecha}`)).cuerpo as any[]
    const cita = (await lista())[0]
    revisar('el negocio ve el correo y el enlace público no lo muestra', cita.cliente.correo === 'ana@prueba.co'
      && await pedir(`/publico/citas/${una.cuerpo.cita.clave}`, 'GET', undefined, false).then((r) => r.cuerpo.avisaCorreo === true && !JSON.stringify(r.cuerpo).includes('ana@')))
    const cambiar = (x: object, cid = cita.id) => pedir(`/negocios/${id}/citas/${cid}`, 'PATCH', x)

    await cambiar({ accion: 'confirmar' })
    c = await llegaron(1)
    revisar('al confirmar se le avisa al cliente con su enlace', c.length === 1 && c[0].to === 'ana@prueba.co' && c[0].variables.url === `https://app.prueba/cita/${una.cuerpo.cita.clave}` && /confirmada/.test(c[0].variables.asunto), c)
    await cambiar({ accion: 'confirmar' })
    revisar('confirmar otra vez no repite el correo', (await llegaron(0)).length === 0)
    await cambiar({ accion: 'mover', fecha, hora: '09:00' })
    c = await llegaron(1)
    revisar('si el negocio la mueve, el cliente recibe la nueva hora', c.length === 1 && c[0].variables.titulo === 'Tu cita tiene nueva hora' && c[0].variables.fecha.includes('9:00'), c)

    const inicio = new Date(`${fecha}T09:00:00-05:00`).getTime()
    revisar('dos días antes todavía no hay recordatorio', await revisarAvisos(inicio - 48 * HORA) === 0 && (await llegaron(0)).length === 0)
    caido = true
    revisar('si el correo falla no se da por enviado', await revisarAvisos(inicio - 23 * HORA) === 0)
    caido = false
    const dos = await Promise.all([revisarAvisos(inicio - 23 * HORA), revisarAvisos(inicio - 23 * HORA)])
    c = await llegaron(1)
    revisar('el recordatorio sale una sola vez aunque se revise dos veces a la par', dos[0] + dos[1] === 1 && c.length === 1 && /Recuerda/.test(c[0].variables.asunto), { dos, c })
    revisar('y no se repite después', await revisarAvisos(inicio - 20 * HORA) === 0)

    await pedir(`/publico/citas/${una.cuerpo.cita.clave}/mover`, 'POST', { fecha, hora: '10:00' }, false)
    c = await llegaron(1)
    revisar('si el cliente pide otra hora se avisa al negocio', c.length === 1 && c[0].to === 'dueno@prueba.co' && /pide otra hora/.test(c[0].variables.asunto), c)
    await cambiar({ accion: 'confirmar' })
    await llegaron(1)
    revisar('la hora nueva vuelve a tener recordatorio', await revisarAvisos(inicio - 22 * HORA) === 1)
    await llegaron(1)
    await pedir(`/publico/citas/${una.cuerpo.cita.clave}/cancelar`, 'POST', undefined, false)
    c = await llegaron(1)
    revisar('si el cliente cancela solo se avisa al negocio', c.length === 1 && c[0].to === 'dueno@prueba.co' && /canceló/.test(c[0].variables.asunto), c)
    revisar('una cita cancelada no tiene recordatorio', await revisarAvisos(inicio - 21 * HORA) === 0)

    /* ----- por vencer ----- */
    const sin = await pedirCita('08:00')
    revisar('el correo es opcional', sin.status === 201)
    await llegaron(1)
    const ahora = Date.now()
    revisar('recién pedida no insiste', await revisarAvisos(ahora) === 0)
    revisar('avisa cuando faltan menos de 4 horas para que se libere', await revisarAvisos(ahora + 21 * HORA) === 1)
    c = await llegaron(1)
    revisar('ese aviso es para el negocio', c.length === 1 && c[0].to === 'dueno@prueba.co' && /por vencerse/.test(c[0].variables.asunto), c)
    revisar('y sale una sola vez', await revisarAvisos(ahora + 22 * HORA) === 0)
    const otra = (await lista()).find((x) => x.clave === sin.cuerpo.cita.clave)
    await cambiar({ accion: 'cancelar' }, otra.id)
    revisar('sin correo del cliente no se intenta escribirle', (await llegaron(0)).length === 0)

    /* ----- a mano y apagados ----- */
    const manual = await pedir(`/negocios/${id}/citas`, 'POST', { fecha, hora: '11:00', minutos: 30, cliente: { nombre: 'Luis', celular: null, correo: 'luis@prueba.co' }, servicios: 'x' })
    c = await llegaron(1)
    revisar('una cita creada a mano también se le confirma al cliente', manual.status === 201 && c.length === 1 && c[0].to === 'luis@prueba.co', c)
    await cambiar({ accion: 'cancelar' }, manual.cuerpo.id)
    c = await llegaron(1)
    revisar('si el negocio cancela, el cliente se entera', c.length === 1 && /canceló tu cita/.test(c[0].variables.asunto), c)
    const pronto = new Date(Date.now() + 3 * HORA - 5 * HORA).toISOString()
    await pedir(`/negocios/${id}/citas`, 'POST', { fecha: pronto.slice(0, 10), hora: pronto.slice(11, 16), minutos: 15, forzar: true, cliente: { nombre: 'Luis', celular: null, correo: 'luis@prueba.co' }, servicios: 'x' })
    await llegaron(1)
    revisar('confirmada con menos de un día, no manda además recordatorio', await revisarAvisos() === 0)
    await pedir(`/negocios/${id}/agenda`, 'PUT', { ...vieja, avisos: false })
    await pedirCita('08:00', 'ana@prueba.co')
    revisar('con los avisos apagados el negocio no recibe correos', (await llegaron(0)).length === 0)
  } finally {
    await limpiar()
    await prisma.precioObservado.deleteMany({ where: { cuentaId: 'avisos-1' } })
    await prisma.$disconnect()
    servidor.close()
    falso.close()
  }
  console.log(fallas ? `\n${fallas} fallas` : '\nTodo bien')
  process.exit(fallas ? 1 : 0)
}

main().catch((e) => { console.error(e); process.exit(1) })
