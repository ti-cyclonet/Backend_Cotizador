import { prisma } from './prisma'
import type { UnidadVista } from './catalogo'

/**
 * Precios que Kotiza aprende de todos los negocios.
 *
 * Cada vez que un negocio guarda su catálogo, lo que cobra por cada unidad
 * queda en PrecioObservado (uno por negocio y unidad, con su sector y su
 * ciudad). A quien empieza se le sugiere el precio típico de los negocios de
 * su ciudad o, si allí aún hay pocos, de todo el país. Mientras no haya
 * suficientes negocios se usa la referencia de mercado del catálogo.
 *
 * - Precio típico: mediana ponderada. Pesa más quien ajustó el precio a su
 *   medida (1) que quien dejó el de referencia (0,4): así una referencia mala
 *   no se refuerza sola.
 * - Se descartan valores absurdos (un tercio del mínimo o el triple del
 *   máximo de referencia) y lo que nadie actualiza hace más de 18 meses.
 * - Lo que enseñó un negocio se queda aunque lo borren.
 */

/** Negocios distintos que hacen falta para sugerir un precio aprendido */
export const MINIMO_NEGOCIOS = 3
const VIGENCIA_MESES = 18
const PESO_AJUSTADO = 1
const PESO_REFERENCIA = 0.4

export interface Comunidad {
  sugerido: number
  /** Entre qué valores cobra la mitad de los negocios (percentiles 25 y 75) */
  desde: number
  hasta: number
  negocios: number
  alcance: 'ciudad' | 'pais'
}

/** "Bogotá D.C." → "bogota"; "  Medellín " → "medellin". */
export function normalizarCiudad(c: string | null | undefined): string | null {
  if (!c) return null
  const n = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/\b(d\.?\s?c\.?|distrito capital)\b/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
  return n || null
}

interface Observacion { cuentaId: string; ciudad: string | null; precio: number; ajustado: boolean }

const cache = new Map<string, { vence: number; porCodigo: Map<string, Observacion[]> }>()
const TTL = 10 * 60_000

async function observaciones(sector: string) {
  const c = cache.get(sector)
  if (c && c.vence > Date.now()) return c.porCodigo
  const desde = new Date()
  desde.setMonth(desde.getMonth() - VIGENCIA_MESES)
  const filas = await prisma.precioObservado.findMany({
    where: { sector, actualizadoEn: { gte: desde } },
    select: { codigo: true, cuentaId: true, ciudad: true, precio: true, ajustado: true },
  })
  const porCodigo = new Map<string, Observacion[]>()
  for (const { codigo, ...o } of filas) {
    const l = porCodigo.get(codigo) ?? []
    l.push(o)
    porCodigo.set(codigo, l)
  }
  cache.set(sector, { vence: Date.now() + TTL, porCodigo })
  return porCodigo
}

/** Percentil ponderado (0..1) de una lista ya ordenada por valor. */
function percentil(lista: { v: number; w: number }[], q: number) {
  const total = lista.reduce((s, x) => s + x.w, 0)
  let acum = 0
  for (const x of lista) {
    acum += x.w
    if (acum >= total * q) return x.v
  }
  return lista[lista.length - 1].v
}

/** Redondeo como lo pondría una persona: 500 bajo 10.000, 1.000 hasta 200.000, luego 5.000. */
export function redondear(v: number, modo: string) {
  if (modo === 'PORCENTAJE') return Math.round(v)
  const paso = Math.abs(v) < 10_000 ? 500 : Math.abs(v) < 200_000 ? 1_000 : 5_000
  return Math.round(v / paso) * paso
}

function resumir(obs: Observacion[], modo: string, alcance: Comunidad['alcance']): Comunidad | null {
  // Un voto por cuenta: una cadena con 10 sedes no pesa por 10
  const porCuenta = new Map<string, Observacion>()
  for (const o of obs) if (!porCuenta.has(o.cuentaId) || o.ajustado) porCuenta.set(o.cuentaId, o)
  if (porCuenta.size < MINIMO_NEGOCIOS) return null
  const lista = [...porCuenta.values()].map((o) => ({ v: o.precio, w: o.ajustado ? PESO_AJUSTADO : PESO_REFERENCIA })).sort((a, b) => a.v - b.v)
  return {
    sugerido: redondear(percentil(lista, 0.5), modo),
    desde: redondear(percentil(lista, 0.25), modo),
    hasta: redondear(percentil(lista, 0.75), modo),
    negocios: porCuenta.size,
    alcance,
  }
}

const razonable = (precio: number, u: UnidadVista) =>
  u.modo === 'PORCENTAJE'
    ? precio >= -100 && precio <= 500
    : precio >= u.precio.min / 3 && precio <= Math.max(u.precio.max * 3, u.precio.sugerido * 3)

export interface UnidadConAprendizaje extends UnidadVista {
  /** Lo que cobran otros negocios (si ya hay suficientes) */
  comunidad: Comunidad | null
  /** Precio de referencia del catálogo, antes de aprender */
  referencia: number
}

/**
 * Aplica lo aprendido al catálogo: el precio sugerido pasa a ser el típico de
 * la ciudad (o del país) cuando hay suficientes negocios.
 */
export async function conPreciosAprendidos(sector: string, unidades: UnidadVista[], ciudad?: string | null): Promise<UnidadConAprendizaje[]> {
  let porCodigo: Map<string, Observacion[]>
  try {
    porCodigo = await observaciones(sector)
  } catch (e) {
    // Sin base de datos (o caída) el catálogo sigue con la referencia
    console.warn('[precios] Sin datos para aprender:', (e as Error).message)
    porCodigo = new Map()
  }
  const ciudadN = normalizarCiudad(ciudad)
  return unidades.map((u) => {
    const obs = (porCodigo.get(u.codigo) ?? []).filter((o) => razonable(o.precio, u))
    const comunidad = (ciudadN ? resumir(obs.filter((o) => o.ciudad === ciudadN), u.modo, 'ciudad') : null) ?? resumir(obs, u.modo, 'pais')
    const referencia = u.precio.sugerido
    if (!comunidad) return { ...u, comunidad: null, referencia }
    return {
      ...u,
      precio: {
        min: Math.min(u.precio.min, comunidad.desde),
        max: Math.max(u.precio.max, comunidad.hasta),
        sugerido: comunidad.sugerido,
      },
      comunidad,
      referencia,
    }
  })
}

/**
 * Guarda lo que cobra el negocio por cada unidad (reemplaza lo anterior de
 * ese negocio). `referencia` = precio sugerido del catálogo por código.
 */
export async function registrarPrecios(
  n: { id: string; cuentaId: string; sector: string; ciudad: string | null; unidades: Record<string, number> },
  referencia: Map<string, { sugerido: number; modo: 'FIJO' | 'PORCENTAJE' }>,
) {
  const ciudad = normalizarCiudad(n.ciudad)
  const filas = Object.entries(n.unidades)
    .filter(([codigo]) => referencia.has(codigo))
    .map(([codigo, precio]) => {
      const ref = referencia.get(codigo)!
      return { negocioId: n.id, codigo, cuentaId: n.cuentaId, sector: n.sector, ciudad, modo: ref.modo, precio, ajustado: precio !== ref.sugerido }
    })
  await prisma.$transaction([
    prisma.precioObservado.deleteMany({ where: { negocioId: n.id } }),
    prisma.precioObservado.createMany({ data: filas }),
  ])
  cache.delete(n.sector)
}

/** Para las pruebas: olvidar lo calculado. */
export const olvidarPrecios = () => cache.clear()
