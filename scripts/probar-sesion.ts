/**
 * Prueba local de la validación de sesiones de Authoriza (sin Authoriza):
 *   npx tsx scripts/probar-sesion.ts
 * Firma tokens con una clave de prueba y revisa qué responde /api/cuenta.
 */
import jwt from 'jsonwebtoken'

process.env.AUTHORIZA_JWT_SECRET = 'clave-de-prueba-local'
process.env.FACTONET_URL = 'http://localhost:4202'
process.env.KOTIZA_DATOS_DIR = require('node:path').join(require('node:os').tmpdir(), 'kotiza-prueba-sesion')

async function main() {
  const { app } = await import('../src/app')
  const servidor = app.listen(0)
  const { port } = servidor.address() as { port: number }
  const url = `http://localhost:${port}/api/cuenta`
  const firmar = (p: object, clave = 'clave-de-prueba-local', exp = '1h') => jwt.sign(p, clave, { expiresIn: exp as any })

  const casos: [string, string | null, number][] = [
    ['sin token', null, 401],
    ['token de Kotiza', firmar({ sub: 'u1', email: 'negocio@prueba.co', rol: 'userKotiza', contractId: 'c1' }), 200],
    ['token de otra app', firmar({ sub: 'u1', email: 'x@prueba.co', rol: 'userShotra' }), 403],
    ['firma de otra clave', firmar({ sub: 'u1', rol: 'userKotiza' }, 'otra'), 401],
    ['token vencido', firmar({ sub: 'u1', rol: 'userKotiza' }, undefined, '-1s'), 401],
  ]
  let fallas = 0
  for (const [nombre, token, esperado] of casos) {
    const r = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    const cuerpo = await r.json()
    const ok = r.status === esperado
    if (!ok) fallas++
    console.log(`${ok ? 'ok   ' : 'FALLA'} ${nombre}: ${r.status} ${JSON.stringify(cuerpo)}`)
  }
  servidor.closeAllConnections()
  await new Promise((r) => servidor.close(r))
  process.exitCode = fallas ? 1 : 0
}
main()
