/**
 * Prueba de la agenda: horas libres, pedir, confirmar, mover y cancelar citas,
 * y qué pasa al cambiar de plan. Contra una base PostgreSQL LOCAL (la misma de
 * probar-negocios.ts):
 *
 *   npm run probar:agenda
 *
 * Solo usa cuentas "agenda-…" y las borra al terminar.
 */
import express from 'express'
import type { AddressInfo } from 'node:net'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { AGENDA_INICIAL, duracionCita, fechaCo, hayCupo, horasLibres, instante, type ConfigAgenda } from '../src/lib/horarios'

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

/* ---------- cálculo de horas (sin base) ---------- */
function horas() {
  const lunes = '2027-01-11'
  const ahora = instante(lunes, '07:00').getTime()
  const c: ConfigAgenda = { ...AGENDA_INICIAL, activa: true, dias: { 1: [{ desde: '08:00', hasta: '10:00' }] }, diasAdelante: 1, anticipacion: 0 }
  const x = (a: string, b: string) => ({ inicio: instante(lunes, a), fin: instante(lunes, b) })
  const de = (cfg: ConfigAgenda, dur: number, citas: ReturnType<typeof x>[] = [], bloqueos: ReturnType<typeof x>[] = []) => horasLibres(cfg, dur, citas, bloqueos, ahora)[0]?.horas.join(' ') ?? ''

  revisar('la cita tiene que caber completa en la franja', de(c, 60) === '08:00 08:30 09:00', de(c, 60))
  revisar('no ofrece horas ocupadas ni las que se cruzan', de(c, 60, [x('08:30', '09:00')]) === '09:00', de(c, 60, [x('08:30', '09:00')]))
  revisar('una cita puede empezar justo cuando termina otra', de(c, 30, [x('08:00', '08:30')]).startsWith('08:30'))
  revisar('un bloqueo quita las horas aunque haya cupos', de({ ...c, cupos: 5 }, 30, [], [x('08:00', '09:30')]) === '09:30')
  revisar('respeta la anticipación', de({ ...c, anticipacion: 2 }, 30) === '09:00 09:30', de({ ...c, anticipacion: 2 }, 30))
  revisar('con 2 cupos, dos citas seguidas no llenan el rato', hayCupo(x('08:00', '10:00'), [x('08:00', '09:00'), x('09:00', '10:00')], 2) === true)
  revisar('con 2 cupos, dos citas a la vez sí lo llenan', hayCupo(x('08:00', '10:00'), [x('08:00', '09:30'), x('09:00', '10:00')], 2) === false)
  revisar('a las 11 p. m. en Colombia sigue siendo el mismo día', fechaCo(instante(lunes, '23:00')) === lunes)

  const u = (codigo: string, tipo: string, unidad: string, duracionMin: number | null) => ({ codigo, tipo, unidad, duracionMin, categoria: 'cir' })
  const lista = [u('A', 'SERVICIO', 'por equipo', 20), u('S', 'SERVICIO', 'por sesión', 45), u('P1', 'COMPONENTE', 'por cirugía', 40), u('P2', 'COMPONENTE', 'por cirugía', 90), u('N', 'SERVICIO', 'por visita', null)]
  const dur = (...s: [string, number][]) => duracionCita(c, lista, s.map(([id, cantidad]) => ({ id, cantidad })))
  revisar('la duración suma por cantidad', dur(['A', 2]) === 40)
  revisar('10 sesiones se agendan de a una', dur(['S', 10]) === 45)
  revisar('un paquete dura lo de su parte más larga', dur(['paquete:cir', 1]) === 90)
  revisar('sin duración usa la del negocio', dur(['N', 1]) === 30)
  revisar('nunca pasa de la franja más larga', dur(['A', 99]) === 120)
}

async function main() {
  horas()

  const a = express()
  a.get('/api/contracts/tenant/:id/limits', (req, res) => res.json({ contractId: `c-${req.params.id}`, packageName: 'KOTIZA BASE', isBillable: false, limits: [] }))
  a.use((_req, res) => res.json([]))
  const falso = a.listen(0)
  process.env.AUTHORIZA_API_URL = `http://localhost:${(falso.address() as AddressInfo).port}`

  const { prisma } = await import('../src/lib/prisma')
  const limpiar = () => Promise.all([
    prisma.cuenta.deleteMany({ where: { id: { startsWith: 'agenda-' } } }),
    prisma.precioObservado.deleteMany({ where: { cuentaId: { startsWith: 'agenda-' } } }),
  ])
  await limpiar()
  const { app } = await import('../src/app')
  const servidor = app.listen(0)
  const api = `http://localhost:${(servidor.address() as AddressInfo).port}/api`
  const firmar = (sub: string) => jwt.sign({ sub, email: `${sub}@prueba.co`, rol: 'userKotiza' }, CLAVE, { expiresIn: '1h' })
  const token = firmar('agenda-1')
  let ip = 1
  const pedir = async (ruta: string, metodo = 'GET', cuerpo?: unknown, t: string | null = token) => {
    const r = await fetch(api + ruta, {
      method: metodo, body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      // Cada cliente llega con su IP, como detrás de nginx
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': t ? '10.0.0.1' : `10.1.0.${ip++}`, ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    })
    const texto = await r.text()
    return { status: r.status, cuerpo: texto.startsWith('{') || texto.startsWith('[') ? JSON.parse(texto) : (texto as any) }
  }

  try {
    const id = randomUUID()
    const n = await pedir(`/negocios/${id}`, 'PUT', {
      nombre: 'Taller Agenda', sector: 'mantenimiento', ciudad: 'Cali', especialidades: ['climatizacion'], unidades: { 'MAN-AIR-001': 120000 },
      marca: { logo: null, principal: '#7C3AED', acento: '#08B4D6' }, whatsapp: '3001234567',
    })
    const slug = n.cuerpo.slug as string
    const inicial = await pedir(`/negocios/${id}/agenda`)
    revisar('la agenda viene apagada y disponible en la prueba', inicial.status === 200 && inicial.cuerpo.disponible === true && inicial.cuerpo.config.activa === false, inicial)
    revisar('sin encenderla el cliente no ve citas', (await pedir(`/publico/${slug}`, 'GET', undefined, null)).cuerpo.agenda === false)

    const todos = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [{ desde: '08:00', hasta: '12:00' }]]))
    const config = { ...inicial.cuerpo.config, activa: true, dias: todos, duraciones: { 'MAN-AIR-001': 60 } }
    revisar('no se enciende sin días de atención', (await pedir(`/negocios/${id}/agenda`, 'PUT', { ...config, dias: {} })).status === 400)
    revisar('rechaza una franja al revés', (await pedir(`/negocios/${id}/agenda`, 'PUT', { ...config, dias: { 1: [{ desde: '12:00', hasta: '08:00' }] } })).status === 400)
    const guardada = await pedir(`/negocios/${id}/agenda`, 'PUT', config)
    revisar('se guardan los horarios', guardada.status === 200 && guardada.cuerpo.activa, guardada)
    await pedir(`/negocios/${id}`, 'PUT', { nombre: 'Taller Agenda', sector: 'mantenimiento', unidades: { 'MAN-AIR-001': 120000 }, marca: { principal: '#7C3AED', acento: '#08B4D6' } })
    revisar('guardar el catálogo no borra la agenda', (await pedir(`/publico/${slug}`, 'GET', undefined, null)).cuerpo.agenda === true)

    const idFiesta = randomUUID()
    const fiesta = await pedir(`/negocios/${idFiesta}`, 'PUT', {
      nombre: 'Fiestas Agenda', sector: 'eventos', ciudad: 'Cali', especialidades: ['banquetes'], unidades: { 'EVE-COM-002': 70000, 'EVE-PER-001': 140000 },
      marca: { logo: null, principal: '#7C3AED', acento: '#08B4D6' }, whatsapp: '3001234567',
    })
    await pedir(`/negocios/${idFiesta}/agenda`, 'PUT', { ...config, duraciones: {}, duracionBase: 45 })
    const reunion = await pedir(`/publico/${fiesta.cuerpo.slug}/horarios?servicios=EVE-COM-002:150,EVE-PER-001:8`, 'GET', undefined, null)
    revisar('en eventos la cita es una reunión: no crece con 150 personas', reunion.status === 200 && reunion.cuerpo.duracion === 45, reunion.cuerpo?.duracion ?? reunion)

    const salon = await pedir(`/negocios/${randomUUID()}`, 'PUT', {
      nombre: 'Salón Agenda', sector: 'belleza', ciudad: 'Cali', especialidades: ['peluqueria', 'depilacion'], unidades: { 'BEL-CAB-001': 55000, 'BEL-COL-001': 90000, 'BEL-DEP-010': 80000 },
      marca: { logo: null, principal: '#7C3AED', acento: '#08B4D6' }, whatsapp: '3001234567',
    })
    await pedir(`/negocios/${salon.cuerpo.id}/agenda`, 'PUT', { ...config, duraciones: {}, duracionBase: 30 })
    const turno = await pedir(`/publico/${salon.cuerpo.slug}/horarios?servicios=BEL-CAB-001:1,BEL-COL-001:1,BEL-DEP-010:6`, 'GET', undefined, null)
    revisar('en belleza se suman los servicios y las sesiones van de a una', turno.status === 200 && turno.cuerpo.duracion === 60 + 90 + 20, turno.cuerpo?.duracion ?? turno)

    const viajes = await pedir(`/negocios/${randomUUID()}`, 'PUT', {
      nombre: 'Viajes Agenda', sector: 'turismo', ciudad: 'Cali', especialidades: ['tours'], unidades: { 'TUR-TOU-001': 75000 },
      marca: { logo: null, principal: '#7C3AED', acento: '#08B4D6' }, whatsapp: '3001234567',
    }, firmar('agenda-viajes'))
    await pedir(`/negocios/${viajes.cuerpo.id}/agenda`, 'PUT', { ...config, duraciones: {}, duracionBase: 30 }, firmar('agenda-viajes'))
    const asesoria = await pedir(`/publico/${viajes.cuerpo.slug}/horarios?servicios=TUR-TOU-001:12`, 'GET', undefined, null)
    revisar('en turismo la cita es para hablar del viaje: no crece con 12 personas', asesoria.status === 200 && asesoria.cuerpo.duracion === 30, asesoria.cuerpo?.duracion ?? asesoria)

    const libres = () => pedir(`/publico/${slug}/horarios?servicios=MAN-AIR-001:1`, 'GET', undefined, null)
    const h = await libres()
    const dia = h.cuerpo.dias[3].fecha as string
    revisar('el cliente ve las horas libres según el servicio', h.cuerpo.duracion === 60 && h.cuerpo.dias[3].horas.join(' ') === '08:00 08:30 09:00 09:30 10:00 10:30 11:00', h.cuerpo.dias[3])

    const envio = (hora: string, celular: string | null = '3005551234', nombre = 'Ana Pérez') => ({
      cliente: { nombre, celular }, items: [{ nombre: 'Mantenimiento de aire', cantidad: 1, precio: 120000 }], ajustes: [],
      total: 120000, rango: [114000, 132000], nota: null, acepta: true, cita: { fecha: dia, hora, servicios: [{ id: 'MAN-AIR-001', cantidad: 1 }] },
    })
    const pedirCita = (hora: string, celular?: string | null, nombre?: string) => pedir(`/publico/${slug}/cotizaciones`, 'POST', envio(hora, celular, nombre), null)
    revisar('la cita exige celular', (await pedirCita('09:00', null)).status === 400)
    revisar('no acepta una hora fuera del horario', (await pedirCita('13:00')).status === 409)

    const carrera = await Promise.all(['3001110001', '3001110002', '3001110003', '3001110004'].map((c) => pedirCita('09:00', c)))
    revisar('si cuatro clientes piden la misma hora a la vez, solo uno la toma', carrera.filter((r) => r.status === 201).length === 1
      && carrera.filter((r) => r.status === 409 && r.cuerpo.code === 'HORA_OCUPADA').length === 3, carrera.map((r) => [r.status, r.cuerpo]))
    const lista = await pedir(`/negocios/${id}/cotizaciones`)
    revisar('a quien no le alcanzó la hora no le queda una cotización a medias', lista.cuerpo.length === 1 && lista.cuerpo[0].cita?.estado === 'pendiente', lista.cuerpo)
    const clave = carrera.find((r) => r.status === 201)!.cuerpo.cita.clave as string
    revisar('la hora pedida deja de estar libre', (await libres()).cuerpo.dias[3].horas.join(' ') === '08:00 10:00 10:30 11:00')

    /* ----- el negocio ----- */
    const citas = () => pedir(`/negocios/${id}/citas?desde=${dia}&hasta=${dia}`)
    const cita = (await citas()).cuerpo[0]
    revisar('el negocio ve la cita por confirmar', cita?.estado === 'pendiente' && cita.inicio === instante(dia, '09:00').toISOString(), cita)
    revisar('otra cuenta no la ve', (await pedir(`/negocios/${id}/citas?desde=${dia}&hasta=${dia}`, 'GET', undefined, firmar('agenda-2'))).status === 404)
    revisar('antes de confirmar no hay evento de calendario', (await pedir(`/publico/citas/${clave}/calendario.ics`, 'GET', undefined, null)).status === 404)
    const conf = await pedir(`/negocios/${id}/citas/${cita.id}`, 'PATCH', { accion: 'confirmar' })
    revisar('el negocio la confirma y la cotización pasa a "en chat"', conf.cuerpo.estado === 'confirmada' && (await pedir(`/negocios/${id}/cotizaciones`)).cuerpo[0].estado === 'en-chat', conf)
    const mal = await pedir(`/negocios/${id}/citas`, 'POST', { fecha: dia, hora: '09:30', minutos: 30, cliente: { nombre: 'Luis' } })
    revisar('avisa si el negocio agenda encima de otra', mal.status === 409 && mal.cuerpo.code === 'CHOQUE', mal)
    const encima = await pedir(`/negocios/${id}/citas`, 'POST', { fecha: dia, hora: '09:30', minutos: 30, cliente: { nombre: 'Luis' }, forzar: true })
    revisar('y puede hacerlo si insiste', encima.status === 201 && encima.cuerpo.estado === 'confirmada', encima)
    await pedir(`/negocios/${id}/citas/${encima.cuerpo.id}`, 'PATCH', { accion: 'cancelar' })
    const bloqueo = await pedir(`/negocios/${id}/bloqueos`, 'POST', { desde: { fecha: dia, hora: '10:00' }, hasta: { fecha: dia, hora: '12:00' }, motivo: 'Reunión' })
    revisar('un bloqueo quita esas horas', bloqueo.status === 201 && (await libres()).cuerpo.dias[3].horas.join(' ') === '08:00', bloqueo)
    revisar('quitar el bloqueo las devuelve', (await pedir(`/negocios/${id}/bloqueos/${bloqueo.cuerpo.id}`, 'DELETE')).status === 204 && (await libres()).cuerpo.dias[3].horas.includes('10:00'))

    /* ----- el cliente con su enlace ----- */
    const suya = await pedir(`/publico/citas/${clave}`, 'GET', undefined, null)
    revisar('el cliente ve su cita sin cuenta y sin datos de más', suya.cuerpo.estado === 'confirmada' && suya.cuerpo.negocio.nombre === 'Taller Agenda' && !JSON.stringify(suya.cuerpo).includes('300111') && !('id' in suya.cuerpo), suya.cuerpo)
    const ics = await pedir(`/publico/citas/${clave}/calendario.ics`, 'GET', undefined, null)
    revisar('el evento lleva la hora y no los servicios', ics.status === 200 && String(ics.cuerpo).includes(`DTSTART:${dia.replace(/-/g, '')}T140000Z`) && !String(ics.cuerpo).includes('Mantenimiento'), ics.cuerpo)
    const movida = await pedir(`/publico/citas/${clave}/mover`, 'POST', { fecha: dia, hora: '09:30' }, null)
    revisar('puede pedir otra hora aunque se cruce con la suya, y vuelve a quedar por confirmar', movida.cuerpo.estado === 'pendiente' && movida.cuerpo.inicio === instante(dia, '09:30').toISOString(), movida)
    revisar('la hora anterior queda libre', (await libres()).cuerpo.dias[3].horas.includes('08:30'))

    await prisma.cita.update({ where: { clave }, data: { venceEn: new Date(Date.now() - 1000) } })
    revisar('sin respuesta en 24 horas la hora se libera', (await libres()).cuerpo.dias[3].horas.includes('09:30') && (await pedir(`/publico/citas/${clave}`, 'GET', undefined, null)).cuerpo.estado === 'vencida')
    const otra = await pedirCita('09:30', '3009990000')
    const tarde = await pedir(`/negocios/${id}/citas/${cita.id}`, 'PATCH', { accion: 'confirmar' })
    revisar('confirmar tarde avisa si la hora ya la tomó otro', otra.status === 201 && tarde.status === 409 && tarde.cuerpo.code === 'CHOQUE', tarde)
    const cancelada = await pedir(`/publico/citas/${otra.cuerpo.cita.clave}/cancelar`, 'POST', undefined, null)
    revisar('el cliente cancela y la hora vuelve', cancelada.cuerpo.estado === 'cancelada' && cancelada.cuerpo.canceloCliente && (await libres()).cuerpo.dias[3].horas.includes('09:30'), cancelada)
    revisar('una cita cancelada no se cancela dos veces', (await pedir(`/publico/citas/${otra.cuerpo.cita.clave}/cancelar`, 'POST', undefined, null)).status === 409)
    revisar('una clave inventada no abre nada', (await pedir('/publico/citas/no-existe', 'GET', undefined, null)).status === 404)

    const varias = []
    for (const hh of ['08:00', '09:00', '10:00', '11:00']) varias.push(await pedirCita(hh, '3007770000'))
    revisar('un mismo celular no aparta más de 3', varias.map((r) => r.status).join() === '201,201,201,409' && varias[3].cuerpo.code === 'MUCHAS_CITAS', varias.map((r) => r.status))

    /* ----- el plan baja ----- */
    await prisma.cuenta.update({ where: { id: 'agenda-1' }, data: { pruebaInicio: new Date(Date.now() - 31 * 86_400_000) } })
    revisar('sin plan con agenda el cliente ya no ve citas', (await pedir(`/publico/${slug}`, 'GET', undefined, null)).cuerpo.agenda === false && (await libres()).cuerpo.dias.length === 0)
    revisar('ni puede pedirlas', (await pedirCita('11:00', '3008880000')).cuerpo.code === 'SIN_AGENDA')
    const sigue = (await citas()).cuerpo.find((c: any) => c.estado === 'pendiente')
    revisar('pero el negocio sigue atendiendo las que ya tenía', (await pedir(`/negocios/${id}/citas/${sigue.id}`, 'PATCH', { accion: 'confirmar' })).cuerpo.estado === 'confirmada')
    revisar('y no crea nuevas', (await pedir(`/negocios/${id}/citas`, 'POST', { fecha: dia, hora: '11:00', minutos: 30, cliente: { nombre: 'Luis' } })).cuerpo.code === 'PLAN_SIN_AGENDA')
    revisar('puede apagarla, no volver a encenderla', (await pedir(`/negocios/${id}/agenda`, 'PUT', { ...config, activa: false })).status === 200 && (await pedir(`/negocios/${id}/agenda`, 'PUT', config)).status === 403)
    const sinCita = { ...envio('11:00'), cita: undefined }
    revisar('cotizar sin cita sigue igual', (await pedir(`/publico/${slug}/cotizaciones`, 'POST', sinCita, null)).status === 201)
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
