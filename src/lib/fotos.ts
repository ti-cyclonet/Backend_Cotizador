import { createHash } from 'node:crypto'
import { prisma } from './prisma'
import { catalogo } from './catalogo'
import type { Negocio } from './negocios'

/**
 * Fotos de los servicios de cada cotizador. Se guardan aparte del negocio
 * para que la página pública siga liviana: ahí solo va la versión de cada
 * foto y el navegador la pide cuando el cliente llega a ella.
 *
 * En salud no hay fotos: las de pacientes son datos sensibles.
 */
export const TOPE_FOTOS = 40
export const admiteFotos = (sector: string) => sector !== 'salud'

export class ErrorFoto extends Error {
  constructor(public codigo: 'SIN_FOTOS' | 'LIMITE_FOTOS' | 'SERVICIO' | 'IMAGEN', mensaje: string) { super(mensaje) }
}

const FIRMAS: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
}

/** El contenido debe ser de verdad la imagen que dice ser: se sirve desde nuestro dominio. */
function leer(dataUrl: string) {
  const [, tipo, base] = /^data:(image\/(?:jpeg|webp));base64,(.+)$/.exec(dataUrl) ?? []
  const datos = Buffer.from(base ?? '', 'base64')
  if (!tipo || !FIRMAS[tipo](datos)) throw new ErrorFoto('IMAGEN', 'No pudimos leer esa foto. Prueba con otra.')
  return { tipo, datos }
}

export const fotos = {
  /** código del servicio → versión de su foto */
  async de(n: Pick<Negocio, 'id' | 'sector'>): Promise<Record<string, string>> {
    if (!admiteFotos(n.sector)) return {}
    const lista = await prisma.fotoServicio.findMany({ where: { negocioId: n.id }, select: { codigo: true, version: true } })
    return Object.fromEntries(lista.map((f) => [f.codigo, f.version]))
  },

  async guardar(n: Negocio, codigo: string, d: { foto: string; mini: string }): Promise<string> {
    if (!admiteFotos(n.sector)) throw new ErrorFoto('SIN_FOTOS', 'En Salud los servicios no llevan foto.')
    const unidad = (await catalogo.unidades(n.sector, { especialidades: [] }))?.find((u) => u.codigo === codigo)
    if (unidad?.tipo !== 'SERVICIO') throw new ErrorFoto('SERVICIO', 'Ese servicio no lleva foto.')
    const foto = leer(d.foto), mini = leer(d.mini)
    if (foto.tipo !== mini.tipo) throw new ErrorFoto('IMAGEN', 'No pudimos leer esa foto. Prueba con otra.')

    const previas = await prisma.fotoServicio.findMany({
      where: { negocioId: n.id, NOT: { codigo } }, select: { codigo: true }, orderBy: { actualizadoEn: 'asc' },
    })
    if (previas.length >= TOPE_FOTOS) {
      // Las de servicios que ya no ofrece le dan campo a la nueva
      const sobra = previas.find((f) => !(f.codigo in n.unidades))
      if (!sobra) throw new ErrorFoto('LIMITE_FOTOS', `Llegaste a ${TOPE_FOTOS} fotos en este cotizador. Quita una para agregar otra.`)
      await prisma.fotoServicio.deleteMany({ where: { negocioId: n.id, codigo: sobra.codigo } })
    }
    const version = createHash('sha256').update(foto.datos).update(mini.datos).digest('hex').slice(0, 12)
    const campos = { version, tipo: foto.tipo, foto: foto.datos, mini: mini.datos }
    await prisma.fotoServicio.upsert({
      where: { negocioId_codigo: { negocioId: n.id, codigo } }, update: campos, create: { ...campos, negocioId: n.id, codigo },
    })
    return version
  },

  async quitar(negocioId: string, codigo: string) {
    await prisma.fotoServicio.deleteMany({ where: { negocioId, codigo } })
  },

  /** La imagen para la página pública */
  async ver(slug: string, codigo: string, mini: boolean) {
    const f = await prisma.fotoServicio.findFirst({
      where: { codigo, negocio: { slug, sector: { not: 'salud' } } },
      select: { version: true, tipo: true, foto: !mini, mini },
    })
    return f && { version: f.version, tipo: f.tipo, datos: (mini ? f.mini : f.foto) as Uint8Array }
  },
}
