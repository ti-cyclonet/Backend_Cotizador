/**
 * Prueba local de negocios, planes, página pública y cotizaciones (sin
 * Authoriza ni base de datos):  npm run probar:negocios
 * Firma tokens con una clave de prueba y guarda en una carpeta temporal.
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'

const carpeta = mkdtempSync(path.join(tmpdir(), 'kotiza-prueba-'))
process.env.AUTHORIZA_JWT_SECRET = 'clave-de-prueba-local'
process.env.KOTIZA_DATOS_DIR = carpeta

let fallas = 0
function revisar(nombre: string, ok: boolean, detalle?: unknown) {
  if (!ok) fallas++
  console.log(`${ok ? 'ok   ' : 'FALLA'} ${nombre}${ok ? '' : ` → ${JSON.stringify(detalle)}`}`)
}

async function main() {
  const { app } = await import('../src/app')
  const servidor = app.listen(0)
  const { port } = servidor.address() as { port: number }
  const api = `http://localhost:${port}/api`
  const token = jwt.sign({ sub: 'cuenta-1', email: 'negocio@prueba.co', rol: 'userKotiza' }, 'clave-de-prueba-local', { expiresIn: '1h' })
  const pedir = async (ruta: string, init: RequestInit = {}, conToken = true) => {
    const r = await fetch(api + ruta, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(conToken ? { Authorization: `Bearer ${token}` } : {}) },
    })
    return { status: r.status, cuerpo: r.status === 204 ? null : await r.json() }
  }

  const negocio = (nombre: string, whatsapp: string | null = '3001234567') => ({
    nombre, sector: 'mantenimiento', especialidades: ['climatizacion'],
    unidades: { 'MAN-AIR-001': 120000, 'MAN-REC-001': 25000, 'MAN-REC-005': -10 },
    marca: { logo: null, principal: '#7C3AED', acento: '#08B4D6' }, whatsapp,
  })

  const cuenta = await pedir('/cuenta')
  revisar('la cuenta arranca la prueba del plan Negocio', cuenta.status === 200 && cuenta.cuerpo.prueba.activa && cuenta.cuerpo.plan.clave === 'negocio', cuenta.cuerpo)

  const ids = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
  const creados = []
  for (const [i, id] of ids.entries()) creados.push(await pedir(`/negocios/${id}`, { method: 'PUT', body: JSON.stringify(negocio(`Frío Total ${i + 1}`)) }))
  revisar('la prueba permite 3 cotizadores', creados.slice(0, 3).every((r) => r.status === 200), creados.map((r) => r.status))
  revisar('el cuarto pide un plan mayor', creados[3].status === 403 && creados[3].cuerpo.code === 'LIMITE_NEGOCIOS', creados[3])

  const slug = creados[0].cuerpo.slug as string
  revisar('el enlace sale del nombre', /^frio-total-1-[0-9a-f]{4}$/.test(slug), slug)
  const otraVez = await pedir(`/negocios/${ids[0]}`, { method: 'PUT', body: JSON.stringify(negocio('Otro nombre')) })
  revisar('cambiar el nombre no cambia el enlace (el QR sigue sirviendo)', otraVez.cuerpo.slug === slug, otraVez.cuerpo)

  const malo = await pedir(`/negocios/${randomUUID()}`, { method: 'PUT', body: JSON.stringify({ ...negocio('X'), whatsapp: '12' }) })
  revisar('valida el WhatsApp', malo.status === 400, malo)

  const pub = await pedir(`/publico/${slug}`, {}, false)
  revisar('la página pública no pide cuenta y trae los precios del negocio',
    pub.status === 200 && pub.cuerpo.unidades.length === 3 && pub.cuerpo.unidades.find((u: any) => u.codigo === 'MAN-AIR-001')?.precio === 120000 && !('cuentaId' in pub.cuerpo), pub.cuerpo)
  revisar('en la prueba no lleva la marca Kotiza', pub.cuerpo.marcaKotiza === false && pub.cuerpo.recibe === true, pub.cuerpo)
  revisar('enlace que no existe → 404', (await pedir('/publico/no-existe-0000', {}, false)).status === 404)

  const cot = {
    cliente: { nombre: 'Ana Pérez', celular: '300 555 1234' },
    items: [{ nombre: 'Mantenimiento de aire', cantidad: 2, precio: 120000 }],
    ajustes: [{ nombre: 'Visita a domicilio', valor: '$25.000' }],
    total: 265000, rango: [250000, 290000], nota: null, acepta: true,
  }
  const sinPermiso = await pedir(`/publico/${slug}/cotizaciones`, { method: 'POST', body: JSON.stringify({ ...cot, acepta: false }) }, false)
  revisar('sin aceptar el tratamiento de datos no se guarda', sinPermiso.status === 400, sinPermiso)
  const enviada = await pedir(`/publico/${slug}/cotizaciones`, { method: 'POST', body: JSON.stringify(cot) }, false)
  revisar('el cliente envía su cotización', enviada.status === 201 && enviada.cuerpo.guardada, enviada)

  const lista = await pedir(`/negocios/${ids[0]}/cotizaciones`)
  revisar('al negocio le llega', lista.status === 200 && lista.cuerpo.length === 1 && lista.cuerpo[0].cliente.celular === '3005551234', lista.cuerpo)
  const estado = await pedir(`/negocios/${ids[0]}/cotizaciones/${lista.cuerpo[0].id}`, { method: 'PATCH', body: JSON.stringify({ estado: 'cerrada' }) })
  revisar('se puede marcar como cerrada', estado.status === 200 && estado.cuerpo.estado === 'cerrada', estado)

  const uso = await pedir('/cuenta')
  revisar('el uso cuenta negocios y cotizaciones del mes', uso.cuerpo.uso.negocios === 3 && uso.cuerpo.uso.cotizacionesMes === 1, uso.cuerpo.uso)

  const borrado = await pedir(`/negocios/${ids[2]}`, { method: 'DELETE' })
  revisar('borrar un negocio libera el cupo', borrado.status === 204 && (await pedir(`/negocios/${ids[3]}`, { method: 'PUT', body: JSON.stringify(negocio('Cuarto')) })).status === 200)

  const ajeno = jwt.sign({ sub: 'cuenta-2', email: 'otro@prueba.co', rol: 'userKotiza' }, 'clave-de-prueba-local', { expiresIn: '1h' })
  const r = await fetch(`${api}/negocios/${ids[0]}/cotizaciones`, { headers: { Authorization: `Bearer ${ajeno}` } })
  revisar('otra cuenta no ve las cotizaciones ajenas', r.status === 404)

  const { estadoPlan } = await import('../src/lib/planes')
  const vencida = estadoPlan({ pruebaInicio: new Date(Date.now() - 31 * 86_400_000).toISOString(), plan: null })
  revisar('al terminar la prueba queda en Gratis', !vencida.prueba.activa && vencida.plan.clave === 'gratis', vencida)

  const sectores = await pedir('/sectores', {}, false)
  const mant = sectores.cuerpo.find((s: any) => s.slug === 'mantenimiento')
  revisar('el sector mantenimiento está activo', mant?.activo === true && mant.totalUnidades > 50, mant)

  servidor.closeAllConnections()
  await new Promise((r) => servidor.close(r))
  rmSync(carpeta, { recursive: true, force: true })
  process.exitCode = fallas ? 1 : 0
}
main()
