/**
 * Prueba de negocios, planes con Authoriza, página pública, cotizaciones y
 * precios aprendidos, contra una base PostgreSQL LOCAL y un Authoriza de
 * mentira (no toca el real):
 *
 *   docker run -d --name kotiza_pg_prueba -e POSTGRES_PASSWORD=prueba -e POSTGRES_DB=kotiza -p 5439:5432 postgres:16-alpine
 *   $env:DATABASE_URL="postgresql://postgres:prueba@localhost:5439/kotiza"; npx prisma migrate deploy; npm run prisma:seed
 *   npm run probar:negocios
 *
 * Solo usa cuentas "prueba-…" y las borra al terminar.
 */
import express from 'express'
import type { AddressInfo } from 'node:net'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'

const URL_BASE = process.env.DATABASE_URL || ''
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(URL_BASE)) {
  console.error('Esta prueba solo corre contra una base local (DATABASE_URL en localhost).')
  process.exit(1)
}
const CLAVE = 'clave-de-prueba-local'
const INTERNA = 'clave-interna-de-prueba'
process.env.AUTHORIZA_JWT_SECRET = CLAVE
process.env.INTERNAL_API_KEY = INTERNA
process.env.FACTONET_URL = 'https://facturas.prueba'

let fallas = 0
function revisar(nombre: string, ok: boolean, detalle?: unknown) {
  if (!ok) fallas++
  console.log(`${ok ? 'ok   ' : 'FALLA'} ${nombre}${ok ? '' : ` → ${JSON.stringify(detalle)}`}`)
}

/* ---------- Authoriza de mentira ---------- */
const PAQUETES = [
  { packageId: 'pk-basico', name: 'KOTIZA BÁSICO', price: 49900, annualPrice: 499000 },
  { packageId: 'pk-negocio', name: 'KOTIZA NEGOCIO', price: 99900, annualPrice: 999000 },
  { packageId: 'pk-pro', name: 'KOTIZA PRO', price: 199900, annualPrice: 1999000 },
]
const VARS_PRO = [
  { variableName: 'kotizaCotizadores', maxValue: 10, targetApplication: 'Kotiza' },
  { variableName: 'kotizaCotizacionesMes', maxValue: 999999, targetApplication: 'Kotiza' },
  { variableName: 'kotizaSinMarca', maxValue: 1, targetApplication: 'Kotiza' },
]
const stub = { caido: false, contratos: new Map<string, string>(), compras: [] as any[] }

function authorizaFalso() {
  const a = express()
  a.use(express.json())
  a.use((_req, res, next) => (stub.caido ? res.status(502).json({ message: 'caído' }) : next()))
  a.get('/api/packages/landing', (req, res) => res.json(req.query.application === 'Kotiza' ? PAQUETES : []))
  a.get('/api/contracts/tenant/:id/limits', (req, res) => {
    const paquete = stub.contratos.get(req.params.id) ?? 'KOTIZA BASE'
    res.json({ contractId: `c-${req.params.id}`, packageName: paquete, isBillable: paquete !== 'KOTIZA BASE', limits: paquete === 'KOTIZA PRO' ? VARS_PRO : [] })
  })
  a.post('/api/auth/internal/upgrade-plan', (req, res) => {
    if (req.headers['x-internal-key'] !== INTERNA) return res.status(401).json({ message: 'sin clave' })
    stub.compras.push(req.body)
    const p = PAQUETES.find((x) => x.packageId === req.body.packageId)
    if (!p) return res.status(400).json({ message: 'Ese plan no está disponible.' })
    stub.contratos.set('prueba-1', p.name)
    res.json({ success: true, message: `Plan cambiado a "${p.name}".` })
  })
  a.get('/api/invoices/tenant/:id/application/:app', (req, res) => {
    if (req.headers['x-internal-key'] !== INTERNA) return res.status(401).json({ message: 'sin clave' })
    res.json([{ code: 'FAC-0001', status: 'Issued', total: 199900, value: 167983, issueDate: '2026-12-11', expirationDate: '2026-12-20', plan: { name: 'KOTIZA PRO' } }])
  })
  return a
}

async function main() {
  const falso = authorizaFalso().listen(0)
  process.env.AUTHORIZA_API_URL = `http://localhost:${(falso.address() as AddressInfo).port}`

  const { prisma } = await import('../src/lib/prisma')
  const limpiar = async () => {
    await prisma.cuenta.deleteMany({ where: { id: { startsWith: 'prueba-' } } })
    await prisma.precioObservado.deleteMany({ where: { cuentaId: { startsWith: 'prueba-' } } })
  }
  await limpiar()

  const { app } = await import('../src/app')
  const servidor = app.listen(0)
  const api = `http://localhost:${(servidor.address() as AddressInfo).port}/api`
  const firmar = (sub: string) => jwt.sign({ sub, email: `${sub}@prueba.co`, rol: 'userKotiza' }, CLAVE, { expiresIn: '1h' })
  const token = firmar('prueba-1')
  const pedir = async (ruta: string, init: RequestInit = {}, t: string | null = token) => {
    const r = await fetch(api + ruta, { ...init, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) } })
    return { status: r.status, cuerpo: r.status === 204 ? null : await r.json() }
  }

  const negocio = (nombre: string, extra: Record<string, unknown> = {}) => ({
    nombre, sector: 'mantenimiento', ciudad: 'Medellín', especialidades: ['climatizacion'],
    unidades: { 'MAN-AIR-001': 120000, 'MAN-REC-001': 25000, 'MAN-REC-005': -10 },
    marca: { logo: null, principal: '#7C3AED', acento: '#08B4D6' }, whatsapp: '3001234567', ...extra,
  })

  try {
    /* ----- cuenta, prueba y límites ----- */
    const cuenta = await pedir('/cuenta')
    revisar('la cuenta arranca la prueba del plan Negocio', cuenta.status === 200 && cuenta.cuerpo.prueba.activa && cuenta.cuerpo.plan.clave === 'negocio', cuenta.cuerpo)
    revisar('los planes traen el paquete y el precio de Authoriza', cuenta.cuerpo.planesDisponibles && cuenta.cuerpo.planes.find((p: any) => p.clave === 'pro')?.packageId === 'pk-pro', cuenta.cuerpo.planes)
    revisar('la cuenta queda guardada en la base', !!(await prisma.cuenta.findUnique({ where: { id: 'prueba-1' } })))

    const ids = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
    const creados = []
    for (const [i, id] of ids.entries()) creados.push(await pedir(`/negocios/${id}`, { method: 'PUT', body: JSON.stringify(negocio(`Frío Total ${i + 1}`)) }))
    revisar('la prueba permite 3 cotizadores', creados.slice(0, 3).every((r) => r.status === 200), creados.map((r) => r.status))
    revisar('el cuarto pide un plan mayor', creados[3].status === 403 && creados[3].cuerpo.code === 'LIMITE_NEGOCIOS', creados[3])

    const slug = creados[0].cuerpo.slug as string
    revisar('el enlace sale del nombre', /^frio-total-1-[0-9a-f]{4}$/.test(slug), slug)
    const otraVez = await pedir(`/negocios/${ids[0]}`, { method: 'PUT', body: JSON.stringify(negocio('Otro nombre')) })
    revisar('cambiar el nombre no cambia el enlace (el QR sigue sirviendo)', otraVez.cuerpo.slug === slug && otraVez.cuerpo.ciudad === 'Medellín', otraVez.cuerpo)
    const malo = await pedir(`/negocios/${randomUUID()}`, { method: 'PUT', body: JSON.stringify(negocio('X', { whatsapp: '12' })) })
    revisar('valida el WhatsApp', malo.status === 400, malo)

    /* ----- página pública y cotizaciones ----- */
    const pub = await pedir(`/publico/${slug}`, {}, null)
    revisar('la página pública no pide cuenta y trae los precios del negocio',
      pub.status === 200 && pub.cuerpo.unidades.length === 3 && pub.cuerpo.unidades.find((u: any) => u.codigo === 'MAN-AIR-001')?.precio === 120000 && !('cuentaId' in pub.cuerpo), pub.cuerpo)
    revisar('en la prueba no lleva la marca Kotiza', pub.cuerpo.marcaKotiza === false && pub.cuerpo.recibe === true, pub.cuerpo)
    revisar('enlace que no existe → 404', (await pedir('/publico/no-existe-0000', {}, null)).status === 404)

    const cot = {
      cliente: { nombre: 'Ana Pérez', celular: '300 555 1234' },
      items: [{ nombre: 'Mantenimiento de aire', cantidad: 2, precio: 120000 }],
      ajustes: [{ nombre: 'Visita a domicilio', valor: '$25.000' }],
      total: 265000, rango: [250000, 290000], nota: null, acepta: true,
    }
    const sinPermiso = await pedir(`/publico/${slug}/cotizaciones`, { method: 'POST', body: JSON.stringify({ ...cot, acepta: false }) }, null)
    revisar('sin aceptar el tratamiento de datos no se guarda', sinPermiso.status === 400, sinPermiso)
    const enviada = await pedir(`/publico/${slug}/cotizaciones`, { method: 'POST', body: JSON.stringify(cot) }, null)
    revisar('el cliente envía su cotización', enviada.status === 201 && enviada.cuerpo.guardada, enviada)
    const lista = await pedir(`/negocios/${ids[0]}/cotizaciones`)
    revisar('al negocio le llega (guardada en la base)', lista.status === 200 && lista.cuerpo.length === 1 && lista.cuerpo[0].cliente.celular === '3005551234' && lista.cuerpo[0].rango[1] === 290000, lista.cuerpo)
    const estado = await pedir(`/negocios/${ids[0]}/cotizaciones/${lista.cuerpo[0].id}`, { method: 'PATCH', body: JSON.stringify({ estado: 'en-chat' }) })
    revisar('se puede cambiar su estado', estado.status === 200 && estado.cuerpo.estado === 'en-chat', estado)

    const uso = await pedir('/cuenta')
    revisar('el uso cuenta negocios y cotizaciones del mes', uso.cuerpo.uso.negocios === 3 && uso.cuerpo.uso.cotizacionesMes === 1, uso.cuerpo.uso)
    const borrado = await pedir(`/negocios/${ids[2]}`, { method: 'DELETE' })
    revisar('borrar un negocio libera el cupo', borrado.status === 204 && (await pedir(`/negocios/${ids[3]}`, { method: 'PUT', body: JSON.stringify(negocio('Cuarto')) })).status === 200)
    const ajeno = firmar('prueba-2')
    revisar('otra cuenta no ve las cotizaciones ajenas', (await pedir(`/negocios/${ids[0]}/cotizaciones`, {}, ajeno)).status === 404)

    await prisma.cuenta.update({ where: { id: 'prueba-1' }, data: { pruebaInicio: new Date(Date.now() - 31 * 86_400_000) } })
    const vencida = await pedir('/cuenta')
    revisar('al terminar la prueba queda en Gratis', !vencida.cuerpo.prueba.activa && vencida.cuerpo.plan.clave === 'gratis', vencida.cuerpo)
    const pausado = await pedir(`/publico/${creados[1].cuerpo.slug}`, {}, null)
    revisar('en Gratis el segundo cotizador queda en pausa y el primero lleva la marca Kotiza',
      pausado.status === 423 && (await pedir(`/publico/${slug}`, {}, null)).cuerpo.marcaKotiza === true, pausado)

    /* ----- contratar un plan con Authoriza ----- */
    const sinAceptar = await pedir('/cuenta/plan', { method: 'POST', body: JSON.stringify({ plan: 'pro', ciclo: 'anual' }) })
    revisar('contratar exige aceptar Términos y datos', sinAceptar.status === 400, sinAceptar)
    const compra = await pedir('/cuenta/plan', { method: 'POST', body: JSON.stringify({ plan: 'pro', ciclo: 'anual', acepta: true }) })
    const pedido = stub.compras[0]
    revisar('el plan se contrata en Authoriza con la clave interna, el paquete y la firma',
      compra.status === 200 && pedido?.packageId === 'pk-pro' && pedido.billingCycle === 'annual' && pedido.email === 'prueba-1@prueba.co'
      && pedido.acceptTerms === true && pedido.termsVersion?.startsWith('kotiza-'), { compra, pedido })
    revisar('queda en Pro con los topes del contrato (y la app recibe los planes)', Array.isArray(compra.cuerpo.planes) && compra.cuerpo.plan?.clave === 'pro' && compra.cuerpo.plan.negocios === 10 && compra.cuerpo.plan.cotizacionesMes === null && compra.cuerpo.contrato.pagado, compra.cuerpo)
    revisar('ya no lleva la marca Kotiza y el cotizador en pausa vuelve', (await pedir(`/publico/${slug}`, {}, null)).cuerpo.marcaKotiza === false && (await pedir(`/publico/${creados[1].cuerpo.slug}`, {}, null)).status === 200)

    stub.caido = true
    const sinAuthoriza = await pedir('/cuenta?fresco=1')
    revisar('si Authoriza no responde se usa el último plan conocido', sinAuthoriza.status === 200 && sinAuthoriza.cuerpo.plan.clave === 'pro' && sinAuthoriza.cuerpo.contrato.conexion === false, sinAuthoriza.cuerpo)
    stub.caido = false

    const facturas = await pedir('/cuenta/facturas')
    revisar('las facturas vienen de Authoriza con su enlace a FactoNet', facturas.cuerpo.disponible && facturas.cuerpo.facturas[0]?.total === 199900
      && facturas.cuerpo.facturas[0].estado === 'por_pagar' && facturas.cuerpo.facturas[0].url === 'https://facturas.prueba/invoices?pagar=FAC-0001', facturas.cuerpo)

    /* ----- precios que aprende Kotiza ----- */
    const unidades = async (ciudad?: string) => (await pedir(`/sectores/mantenimiento/unidades${ciudad ? `?ciudad=${encodeURIComponent(ciudad)}` : ''}`, {}, null)).cuerpo as any[]
    const ref = (await unidades()).find((u) => u.codigo === 'MAN-AIR-002')
    const sinDatos = (await unidades()).find((u) => !u.comunidad)
    revisar('sin suficientes negocios se sugiere la referencia de mercado', !!sinDatos && sinDatos.precio.sugerido === sinDatos.referencia, sinDatos)
    // Ciudad solo de esta prueba: lo que haya en la base de otras pruebas no la toca
    const CIUDAD = 'Villa Prueba Kotiza'
    const antesPais = ref?.comunidad?.negocios ?? 0

    const otros: [string, string, number, string][] = [
      ['prueba-a', CIUDAD, 150000, 'Aires Antioquia'], ['prueba-b', 'villa prueba kotiza', 160000, 'Clima Sur'],
      ['prueba-c', 'VILLA PRUEBA KOTIZA', 172000, 'Polar'], ['prueba-d', 'Cali', 100000, 'Frío Valle'],
      // Un error de digitación no debe mover la sugerencia
      ['prueba-e', CIUDAD, 50, 'Typo'],
    ]
    for (const [cuentaId, ciudad, precio, nombre] of otros) {
      await pedir(`/negocios/${randomUUID()}`, { method: 'PUT', body: JSON.stringify(negocio(nombre, { ciudad, unidades: { 'MAN-AIR-002': precio } })) }, firmar(cuentaId))
    }
    const med = (await unidades(CIUDAD)).find((u) => u.codigo === 'MAN-AIR-002')
    revisar('en su ciudad sugiere lo típico de los negocios de esa ciudad (sin tildes ni mayúsculas)', med?.comunidad?.alcance === 'ciudad' && med.comunidad.negocios === 3 && med.precio.sugerido === 160000, med?.comunidad)
    const bga = (await unidades('Bucaramanga')).find((u) => u.codigo === 'MAN-AIR-002')
    revisar('donde aún no hay datos usa lo del país', bga?.comunidad?.alcance === 'pais' && bga.comunidad.negocios >= Math.max(antesPais, 4) && bga.referencia === ref.referencia, bga?.comunidad)

    await prisma.negocio.deleteMany({ where: { cuentaId: 'prueba-a' } })
    const sigue = (await unidades(CIUDAD)).find((u) => u.codigo === 'MAN-AIR-002')
    revisar('lo aprendido se queda aunque el negocio se borre', sigue?.comunidad?.negocios === 3, sigue?.comunidad)

    /* ----- eventos: cantidades por persona ----- */
    const fiesta = await pedir(`/negocios/${randomUUID()}`, { method: 'PUT', body: JSON.stringify(negocio('Fiestas', { sector: 'eventos', especialidades: ['banquetes'], unidades: { 'EVE-COM-002': 70000 } })) }, firmar('prueba-f'))
    const pedirFiesta = (cantidad: number) => pedir(`/publico/${fiesta.cuerpo.slug}/cotizaciones`, { method: 'POST', body: JSON.stringify({
      ...cot, items: [{ nombre: 'Bufé', cantidad, precio: 70000 * cantidad }], total: 70000 * cantidad, rango: [70000 * cantidad, 70000 * cantidad], nota: 'Personas: 150',
    }) }, null)
    revisar('en eventos se cotiza para 150 personas', fiesta.status === 200 && (await pedirFiesta(150)).status === 201, fiesta)
    revisar('una cantidad absurda no pasa', (await pedirFiesta(5001)).status === 400)

    const sectores = await pedir('/sectores', {}, null)
    revisar('el sector eventos está activo y salió de los próximos', sectores.cuerpo.filter((s: any) => s.slug === 'eventos' && s.activo && s.totalUnidades > 100).length === 1, sectores.cuerpo)
    revisar('el sector belleza está activo y salió de los próximos', sectores.cuerpo.filter((s: any) => s.slug === 'belleza' && s.activo && s.totalUnidades > 100).length === 1, sectores.cuerpo)
    revisar('el sector turismo está activo', sectores.cuerpo.filter((s: any) => s.slug === 'turismo' && s.activo && s.totalUnidades > 100).length === 1, sectores.cuerpo)
    const portada = (rnt: string) => ({ activa: false, titulo: '', texto: '', portada: null, destacados: [], direccion: '', horario: '', boton: '', rnt })
    const conRnt = (rnt: string, sector = 'turismo', codigo = 'TUR-TOU-001') => pedir(`/negocios/${randomUUID()}`, { method: 'PUT', body: JSON.stringify(negocio('Viajes', { sector, especialidades: [], unidades: { [codigo]: 75000 }, presentacion: portada(rnt) })) }, firmar('prueba-f'))
    const viajes = await conRnt('123456')
    revisar('el RNT sale en el cotizador aunque la portada esté apagada', (await pedir(`/publico/${viajes.cuerpo.slug}`, {}, null)).cuerpo.rnt === '123456', viajes)
    revisar('un RNT con letras no pasa', (await conRnt('abc')).status === 400)
    /* ---------- fotos de los servicios ---------- */
    const webp = (n: number) => `data:image/webp;base64,${Buffer.concat([Buffer.from('RIFF0000WEBP'), Buffer.from(`foto-${n}`)]).toString('base64')}`
    const deF = firmar('prueba-f'), nid = viajes.cuerpo.id, vs = viajes.cuerpo.slug
    const poner = (codigo: string, n: number, quien = deF, negocioId = nid, foto = webp(n)) =>
      pedir(`/negocios/${negocioId}/fotos/${codigo}`, { method: 'PUT', body: JSON.stringify({ foto, mini: webp(n + 1000) }) }, quien)
    const f1 = await poner('TUR-TOU-001', 1)
    revisar('se guarda la foto de un servicio', f1.status === 200 && /^[0-9a-f]{12}$/.test(f1.cuerpo.version), f1)
    const vista = async () => (await pedir(`/publico/${vs}`, {}, null)).cuerpo.unidades.find((u: any) => u.codigo === 'TUR-TOU-001')?.foto
    revisar('el cotizador dice qué servicio tiene foto', (await vista()) === f1.cuerpo.version)
    const imagen = (q: string) => fetch(`${api}/publico/${vs}/fotos/TUR-TOU-001${q}`)
    const grande = await imagen(`?v=${f1.cuerpo.version}`), mini = await imagen(`?v=${f1.cuerpo.version}&t=mini`), vieja = await imagen('?v=otra')
    revisar('la foto se ve sin cuenta, desde otra página y se guarda en el navegador', grande.status === 200 && grande.headers.get('content-type') === 'image/webp'
      && grande.headers.get('cross-origin-resource-policy') === 'cross-origin' && /immutable/.test(grande.headers.get('cache-control') ?? ''), Object.fromEntries(grande.headers))
    revisar('la miniatura es otra imagen', (await grande.text()).endsWith('foto-1') && (await mini.text()).endsWith('foto-1001'))
    revisar('con una versión vieja no queda guardada', vieja.headers.get('cache-control') === 'no-cache')
    const f2 = await poner('TUR-TOU-001', 2)
    revisar('cambiar la foto cambia su versión', f2.cuerpo.version !== f1.cuerpo.version && (await vista()) === f2.cuerpo.version)
    revisar('otra cuenta no puede poner fotos', (await poner('TUR-TOU-001', 3, firmar('prueba-g'))).status === 404)
    revisar('sin cuenta tampoco', (await pedir(`/negocios/${nid}/fotos/TUR-TOU-001`, { method: 'PUT', body: '{}' }, null)).status === 401)
    revisar('un archivo que no es imagen no pasa', (await poner('TUR-TOU-001', 3, deF, nid, `data:image/webp;base64,${Buffer.from('<script>').toString('base64')}`)).status === 400)
    revisar('un SVG no pasa', (await poner('TUR-TOU-001', 3, deF, nid, 'data:image/svg+xml;base64,AAAA')).status === 400)
    revisar('un recargo o un código ajeno no llevan foto', (await poner('TUR-REC-001', 3)).status === 400 && (await poner('EVE-XXX-001', 3)).status === 400)
    const codigos = (await pedir('/sectores/turismo/unidades', {}, null)).cuerpo.filter((u: any) => u.tipo === 'SERVICIO' && u.codigo !== 'TUR-TOU-001').map((u: any) => u.codigo)
    await pedir(`/negocios/${nid}`, { method: 'PUT', body: JSON.stringify(negocio('Viajes', { sector: 'turismo', especialidades: [], unidades: Object.fromEntries(['TUR-TOU-001', ...codigos.slice(0, 40)].map((c) => [c, 1000])) })) }, deF)
    for (const c of codigos.slice(0, 39)) await poner(c, 9)
    const pasada = await poner(codigos[39], 9)
    revisar('la foto 41 no pasa', pasada.status === 409 && pasada.cuerpo.code === 'LIMITE_FOTOS', pasada)
    revisar('al tope todavía se puede cambiar una', (await poner('TUR-TOU-001', 10)).status === 200)
    await pedir(`/negocios/${nid}`, { method: 'PUT', body: JSON.stringify(negocio('Viajes', { sector: 'turismo', especialidades: [], unidades: { 'TUR-TOU-001': 1000 } })) }, deF)
    const cambia = await poner(codigos[39], 11), quedan = (await pedir(`/negocios/${nid}/fotos`, {}, deF)).cuerpo
    revisar('la de un servicio que ya no ofrece le da campo a la nueva', cambia.status === 200 && Object.keys(quedan.fotos).length === 40 && !!quedan.fotos['TUR-TOU-001'], quedan)
    await pedir(`/negocios/${nid}/fotos/TUR-TOU-001`, { method: 'DELETE' }, deF)
    revisar('se puede quitar', (await vista()) === undefined && (await imagen('')).status === 404)
    const salud = await pedir(`/negocios/${randomUUID()}`, { method: 'PUT', body: JSON.stringify(negocio('Consultorio', { sector: 'salud', especialidades: [], unidades: { [(await pedir('/sectores/salud/unidades', {}, null)).cuerpo.find((u: any) => u.tipo === 'SERVICIO').codigo]: 90000 } })) }, firmar('prueba-h'))
    const enSalud = await poner(Object.keys(salud.cuerpo.unidades)[0], 1, firmar('prueba-h'), salud.cuerpo.id)
    revisar('en salud no hay fotos', salud.cuerpo.sector === 'salud' && enSalud.cuerpo.code === 'SIN_FOTOS', enSalud)
    await pedir(`/negocios/${nid}`, { method: 'DELETE' }, deF)
    revisar('al borrar el cotizador se van sus fotos', await prisma.fotoServicio.count({ where: { negocioId: nid } }) === 0)

    const mant = sectores.cuerpo.find((s: any) => s.slug === 'mantenimiento')
    revisar('el sector mantenimiento está activo desde la base', mant?.activo === true && mant.totalUnidades > 50, mant)
    const air = (await unidades()).find((u) => u.codigo === 'MAN-AIR-001')
    revisar('la base guarda el puente con Magenta (tipo de costo)', air?.costo === 'LABOR', air)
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
