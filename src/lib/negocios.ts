import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import { estadoPlan, inicioDeMes, type ClavePlan, type EstadoPlan } from './planes'

/**
 * Datos de cada cuenta en Kotiza: sus negocios (cada uno con su cotizador y
 * su QR), las cotizaciones que les llegan y la prueba gratuita.
 *
 * Mientras Kotiza no tenga base de datos se guardan en un archivo JSON
 * (KOTIZA_DATOS_DIR, por defecto ./datos-locales). En el servidor esa carpeta
 * tiene que ser un volumen de Docker para que sobreviva a cada despliegue
 * (ver docs/DESPLIEGUE.md). Cuando exista KotizaDB, este módulo se cambia por
 * Prisma sin tocar las rutas.
 */

export interface MarcaNegocio { logo: string | null; principal: string; acento: string }

export interface Negocio {
  /** Lo genera la app (uuid) para poder crear el negocio sin conexión */
  id: string
  cuentaId: string
  /** Enlace público fijo: no cambia aunque cambie el nombre (el QR impreso sigue sirviendo) */
  slug: string
  nombre: string
  sector: string
  especialidades: string[]
  /** código de la unidad constructiva → precio del negocio */
  unidades: Record<string, number>
  marca: MarcaNegocio
  whatsapp: string | null
  creado: string
  actualizado: string
}

export type DatosNegocio = Pick<Negocio, 'nombre' | 'sector' | 'especialidades' | 'unidades' | 'marca' | 'whatsapp'>

export type EstadoCotizacion = 'nueva' | 'en-chat' | 'cerrada' | 'descartada'

export interface Cotizacion {
  id: string
  negocioId: string
  creado: string
  cliente: { nombre: string; celular: string | null }
  items: { nombre: string; cantidad: number; precio: number }[]
  ajustes: { nombre: string; valor: string }[]
  total: number
  rango: [number, number]
  nota: string | null
  estado: EstadoCotizacion
}

interface CuentaKotiza { pruebaInicio: string; plan: ClavePlan | null }

interface Archivo {
  version: 2
  cuentas: Record<string, CuentaKotiza>
  negocios: Record<string, Negocio>
  cotizaciones: Record<string, Cotizacion[]>
}

const vacio = (): Archivo => ({ version: 2, cuentas: {}, negocios: {}, cotizaciones: {} })
const carpeta = () => path.resolve(process.env.KOTIZA_DATOS_DIR || 'datos-locales')
const ruta = () => path.join(carpeta(), 'kotiza.json')
/** Por negocio se guardan las últimas; las viejas ya se gestionaron por chat. */
const MAX_COTIZACIONES = 500

let cache: Archivo | null = null
let cola: Promise<unknown> = Promise.resolve()

async function cargar(): Promise<Archivo> {
  if (cache) return cache
  try {
    const a = JSON.parse(await fs.readFile(ruta(), 'utf8')) as Partial<Archivo>
    cache = { ...vacio(), ...a, version: 2 }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
    cache = vacio()
  }
  return cache
}

/** Escribe completo y luego renombra: un corte a mitad no deja el archivo dañado. */
async function guardarArchivo(a: Archivo) {
  await fs.mkdir(carpeta(), { recursive: true })
  const tmp = `${ruta()}.${process.pid}.tmp`
  await fs.writeFile(tmp, JSON.stringify(a))
  await fs.rename(tmp, ruta())
}

/** Los cambios van en fila: lee, cambia y guarda sin que otro cambio se cruce. */
function cambiar<T>(tarea: (a: Archivo) => T | Promise<T>): Promise<T> {
  const p = cola.then(async () => {
    const a = structuredClone(await cargar())
    const r = await tarea(a)
    await guardarArchivo(a)
    cache = a
    return r
  })
  cola = p.catch(() => undefined)
  return p
}

const base = (nombre: string) =>
  nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32).replace(/-+$/g, '') || 'negocio'

function nuevoSlug(nombre: string, usados: Set<string>) {
  for (;;) {
    const s = `${base(nombre)}-${randomBytes(3).toString('hex').slice(0, 4)}`
    if (!usados.has(s)) return s
  }
}

const deLaCuenta = (a: Archivo, cuentaId: string) =>
  Object.values(a.negocios).filter((n) => n.cuentaId === cuentaId).sort((x, y) => x.creado.localeCompare(y.creado))

const delMes = (a: Archivo, negocioIds: string[], desde = inicioDeMes()) =>
  negocioIds.reduce((t, id) => t + (a.cotizaciones[id] ?? []).filter((c) => c.creado >= desde).length, 0)

export class LimitePlan extends Error {
  constructor(public codigo: 'LIMITE_NEGOCIOS', mensaje: string) { super(mensaje) }
}

export interface Resumen extends EstadoPlan {
  uso: { negocios: number; cotizacionesMes: number }
}

export const datos = {
  /** La cuenta en Kotiza; la primera vez arranca su prueba gratuita. */
  async cuenta(cuentaId: string): Promise<Resumen> {
    let a = await cargar()
    if (!a.cuentas[cuentaId]) {
      await cambiar((x) => { x.cuentas[cuentaId] ??= { pruebaInicio: new Date().toISOString(), plan: null } })
      a = await cargar()
    }
    const propios = deLaCuenta(a, cuentaId)
    return {
      ...estadoPlan(a.cuentas[cuentaId]),
      uso: { negocios: propios.length, cotizacionesMes: delMes(a, propios.map((n) => n.id)) },
    }
  },

  async negocios(cuentaId: string): Promise<Negocio[]> {
    return deLaCuenta(await cargar(), cuentaId)
  },

  async negocio(cuentaId: string, id: string): Promise<Negocio | null> {
    const n = (await cargar()).negocios[id]
    return n && n.cuentaId === cuentaId ? n : null
  },

  /** Crea o actualiza; al crear revisa cuántos negocios permite el plan. */
  async guardar(cuentaId: string, id: string, d: DatosNegocio): Promise<Negocio> {
    const { plan } = await datos.cuenta(cuentaId)
    return cambiar((a) => {
      const previo = a.negocios[id]
      if (previo && previo.cuentaId !== cuentaId) throw new LimitePlan('LIMITE_NEGOCIOS', 'Ese negocio no es de tu cuenta')
      if (!previo && deLaCuenta(a, cuentaId).length >= plan.negocios) {
        throw new LimitePlan('LIMITE_NEGOCIOS', `Tu plan ${plan.nombre} permite ${plan.negocios} cotizador${plan.negocios === 1 ? '' : 'es'}.`)
      }
      const ahora = new Date().toISOString()
      const slug = previo?.slug ?? nuevoSlug(d.nombre, new Set(Object.values(a.negocios).map((n) => n.slug)))
      const n: Negocio = { ...d, id, cuentaId, slug, creado: previo?.creado ?? ahora, actualizado: ahora }
      a.negocios[id] = n
      return n
    })
  },

  async borrar(cuentaId: string, id: string): Promise<boolean> {
    return cambiar((a) => {
      const n = a.negocios[id]
      if (!n || n.cuentaId !== cuentaId) return false
      delete a.negocios[id]
      delete a.cotizaciones[id]
      return true
    })
  },

  async porSlug(slug: string) {
    const a = await cargar()
    const n = Object.values(a.negocios).find((x) => x.slug === slug)
    if (!n) return null
    const cuenta = a.cuentas[n.cuentaId] ?? { pruebaInicio: n.creado, plan: null }
    const { plan } = estadoPlan(cuenta)
    const propios = deLaCuenta(a, n.cuentaId)
    // Si el plan bajó (fin de la prueba), siguen activos los más antiguos
    const activo = propios.findIndex((x) => x.id === n.id) < plan.negocios
    const usadas = delMes(a, propios.map((x) => x.id))
    return { negocio: n, plan, activo, recibe: activo && (plan.cotizacionesMes === null || usadas < plan.cotizacionesMes) }
  },

  async cotizaciones(negocioId: string): Promise<Cotizacion[]> {
    return [...((await cargar()).cotizaciones[negocioId] ?? [])].reverse()
  },

  async nuevaCotizacion(negocioId: string, c: Omit<Cotizacion, 'id' | 'negocioId' | 'creado' | 'estado'>): Promise<Cotizacion> {
    return cambiar((a) => {
      const nueva: Cotizacion = { ...c, id: randomUUID(), negocioId, creado: new Date().toISOString(), estado: 'nueva' }
      a.cotizaciones[negocioId] = [...(a.cotizaciones[negocioId] ?? []), nueva].slice(-MAX_COTIZACIONES)
      return nueva
    })
  },

  async estadoCotizacion(negocioId: string, id: string, estado: EstadoCotizacion): Promise<Cotizacion | null> {
    return cambiar((a) => {
      const c = (a.cotizaciones[negocioId] ?? []).find((x) => x.id === id)
      if (c) c.estado = estado
      return c ?? null
    })
  },
}
