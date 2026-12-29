import { randomBytes } from 'node:crypto'
import { Prisma, type EstadoCotizacion as EstadoDb, type Cuenta as CuentaDb } from '@prisma/client'
import { SECTOR_MAGENTA } from './magenta'
import { prisma } from './prisma'
import { contratoKotiza, type Cuenta as CuentaSesion } from './authoriza'
import { estadoPlan, inicioDeMes, type EstadoPlan } from './planes'
import { catalogo } from './catalogo'
import { registrarPrecios } from './precios'
import { agenda, configAgenda, estadoCita, type Cita, type EstadoCita, type Momento, type Servicio } from './agenda'

/**
 * Datos de cada cuenta en Kotiza (PostgreSQL, KotizaDB): sus negocios (cada
 * uno con su cotizador y su QR), las cotizaciones que les llegan, la prueba
 * gratuita y el último plan que confirmó Authoriza.
 */

export interface MarcaNegocio { logo: string | null; principal: string; acento: string }

/** Portada que ve el cliente antes de cotizar (la arma el negocio). */
export interface Presentacion {
  activa: boolean
  titulo: string
  texto: string
  /** Foto de portada (data URL reducido en el navegador) */
  portada: string | null
  destacados: string[]
  direccion: string
  horario: string
  boton: string
  /** Registro Nacional de Turismo: va siempre a la vista, aunque la portada esté apagada */
  rnt?: string
}

export interface Negocio {
  id: string
  cuentaId: string
  slug: string
  nombre: string
  sector: string
  ciudad: string | null
  especialidades: string[]
  unidades: Record<string, number>
  marca: MarcaNegocio
  whatsapp: string | null
  presentacion: Presentacion | null
  creado: string
  actualizado: string
}

export type DatosNegocio = Pick<Negocio, 'nombre' | 'sector' | 'ciudad' | 'especialidades' | 'unidades' | 'marca' | 'whatsapp'>
  & { presentacion?: Presentacion | null }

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
  /** Su última cita, si pidió una */
  cita: { id: string; inicio: string; estado: EstadoCita } | null
}

const A_DB: Record<EstadoCotizacion, EstadoDb> = { nueva: 'NUEVA', 'en-chat': 'EN_CHAT', cerrada: 'CERRADA', descartada: 'DESCARTADA' }
const DE_DB = Object.fromEntries(Object.entries(A_DB).map(([k, v]) => [v, k])) as Record<EstadoDb, EstadoCotizacion>

/** Por negocio se listan las últimas; las viejas ya se gestionaron por chat. */
const MAX_LISTA = 500
/** El plan guardado se vuelve a preguntar a Authoriza si tiene más de un día */
const REVISAR_PLAN_CADA = 24 * 3_600_000

type NegocioDb = Prisma.NegocioGetPayload<object>
const CON_CITA = { citas: { orderBy: { creadoEn: 'desc' as const }, take: 1, select: { id: true, inicio: true, estado: true, venceEn: true } } }
type CotizacionDb = Prisma.CotizacionGetPayload<object> & Partial<Prisma.CotizacionGetPayload<{ include: typeof CON_CITA }>>

const aNegocio = (n: NegocioDb): Negocio => ({
  id: n.id, cuentaId: n.cuentaId, slug: n.slug, nombre: n.nombre, sector: n.sector, ciudad: n.ciudad,
  especialidades: n.especialidades, unidades: n.unidades as Record<string, number>, marca: n.marca as unknown as MarcaNegocio,
  whatsapp: n.whatsapp, presentacion: (n.presentacion as unknown as Presentacion | null) ?? null, creado: n.creadoEn.toISOString(), actualizado: n.actualizadoEn.toISOString(),
})

const aCotizacion = (c: CotizacionDb): Cotizacion => ({
  id: c.id, negocioId: c.negocioId, creado: c.creadoEn.toISOString(),
  cliente: { nombre: c.clienteNombre, celular: c.clienteCelular },
  items: c.items as Cotizacion['items'], ajustes: c.ajustes as Cotizacion['ajustes'],
  total: c.total, rango: [c.rangoMin, c.rangoMax], nota: c.nota, estado: DE_DB[c.estado],
  cita: c.citas?.[0] ? { id: c.citas[0].id, inicio: c.citas[0].inicio.toISOString(), estado: estadoCita(c.citas[0]) } : null,
})

const base = (nombre: string) =>
  nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32).replace(/-+$/g, '') || 'negocio'

const nuevoSlug = (nombre: string) => `${base(nombre)}-${randomBytes(3).toString('hex').slice(0, 4)}`

const repetido = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002'

export type NuevaCotizacion = Omit<Cotizacion, 'id' | 'negocioId' | 'creado' | 'estado' | 'cita'>

const aFila = (negocioId: string, c: NuevaCotizacion): Prisma.CotizacionUncheckedCreateInput => ({
  negocioId, clienteNombre: c.cliente.nombre, clienteCelular: c.cliente.celular,
  items: c.items, ajustes: c.ajustes, total: c.total, rangoMin: c.rango[0], rangoMax: c.rango[1], nota: c.nota,
})

export class LimitePlan extends Error {
  constructor(public codigo: 'LIMITE_NEGOCIOS', mensaje: string) { super(mensaje) }
}

export interface Resumen extends EstadoPlan {
  uso: { negocios: number; cotizacionesMes: number }
  /** Contrato de Kotiza en Authoriza: paquete y si se pudo consultar */
  contrato: { paquete: string | null; pagado: boolean; conexion: boolean }
}

const usoDelMes = (cuentaId: string) =>
  prisma.cotizacion.count({ where: { negocio: { cuentaId }, creadoEn: { gte: new Date(inicioDeMes()) } } })

/** Pregunta el plan a Authoriza y guarda lo que responda (si responde). */
async function revisarPlan(c: CuentaDb, fresco = false): Promise<{ cuenta: CuentaDb; conexion: boolean; paquete: string | null }> {
  const contrato = await contratoKotiza(c.id, fresco)
  if (!contrato) return { cuenta: c, conexion: false, paquete: null }
  const limites = contrato.plan ? contrato.limites : null
  const cambio = c.planPagado !== contrato.plan || c.planContrato !== contrato.contratoId
    || JSON.stringify(c.planLimites ?? null) !== JSON.stringify(limites ?? null)
  const viejo = !c.planRevisado || Date.now() - c.planRevisado.getTime() > REVISAR_PLAN_CADA / 2
  const cuenta = cambio || viejo
    ? await prisma.cuenta.update({
      where: { id: c.id },
      data: {
        planPagado: contrato.plan, planContrato: contrato.contratoId, planRevisado: new Date(),
        planLimites: limites ? (limites as Prisma.InputJsonValue) : Prisma.DbNull,
      },
    })
    : c
  return { cuenta, conexion: true, paquete: contrato.paquete }
}

export const datos = {
  /** La cuenta en Kotiza (la primera vez arranca su prueba) con el plan que rige hoy. */
  async cuenta(s: CuentaSesion, opciones: { fresco?: boolean } = {}): Promise<Resumen> {
    const fila = await prisma.cuenta.upsert({
      where: { id: s.id },
      update: { correo: s.correo, tenantId: s.tenantId },
      create: { id: s.id, correo: s.correo, tenantId: s.tenantId },
    })
    const { cuenta, conexion, paquete } = await revisarPlan(fila, opciones.fresco)
    const [negocios, cotizacionesMes] = await Promise.all([prisma.negocio.count({ where: { cuentaId: s.id } }), usoDelMes(s.id)])
    return {
      ...estadoPlan(cuenta),
      uso: { negocios, cotizacionesMes },
      contrato: { paquete, pagado: !!cuenta.planPagado, conexion },
    }
  },

  /** Plan que rige hoy con lo último que se sabe de la cuenta (sin preguntar a Authoriza). */
  async planDe(cuentaId: string) {
    const c = await prisma.cuenta.findUnique({ where: { id: cuentaId } })
    return c ? estadoPlan(c).plan : null
  },

  async negocios(cuentaId: string): Promise<Negocio[]> {
    const lista = await prisma.negocio.findMany({ where: { cuentaId }, orderBy: { creadoEn: 'asc' } })
    return lista.map(aNegocio)
  },

  async negocio(cuentaId: string, id: string): Promise<Negocio | null> {
    const n = await prisma.negocio.findFirst({ where: { id, cuentaId } })
    return n ? aNegocio(n) : null
  },

  /** Crea o actualiza; al crear revisa cuántos negocios permite el plan. */
  async guardar(s: CuentaSesion, id: string, d: DatosNegocio): Promise<Negocio> {
    const { plan } = await datos.cuenta(s)
    const previo = await prisma.negocio.findUnique({ where: { id } })
    if (previo && previo.cuentaId !== s.id) throw new LimitePlan('LIMITE_NEGOCIOS', 'Ese negocio no es de tu cuenta')

    const campos = {
      nombre: d.nombre, sector: d.sector, ciudad: d.ciudad, especialidades: d.especialidades,
      unidades: d.unidades, marca: d.marca as unknown as Prisma.InputJsonValue, whatsapp: d.whatsapp,
      ...(d.presentacion === undefined ? {} : { presentacion: d.presentacion ? (d.presentacion as unknown as Prisma.InputJsonValue) : Prisma.DbNull }),
    }
    let n: NegocioDb | null = null
    if (previo) {
      n = await prisma.negocio.update({ where: { id }, data: campos })
    } else {
      if (await prisma.negocio.count({ where: { cuentaId: s.id } }) >= plan.negocios) {
        throw new LimitePlan('LIMITE_NEGOCIOS', `Tu plan ${plan.nombre} permite ${plan.negocios} cotizador${plan.negocios === 1 ? '' : 'es'}.`)
      }
      // Enlace repetido (muy raro): se prueba con otro
      for (let intento = 0; !n; intento++) {
        try {
          n = await prisma.negocio.create({ data: { ...campos, id, cuentaId: s.id, slug: nuevoSlug(d.nombre) } })
        } catch (e) {
          if (!repetido(e) || intento >= 4) throw e
          // Dos guardados seguidos del mismo negocio nuevo: el segundo actualiza
          const ya = await prisma.negocio.findUnique({ where: { id } })
          if (ya) n = await prisma.negocio.update({ where: { id }, data: campos })
        }
      }
    }

    // Kotiza aprende de lo que cobra cada negocio (si falla, el negocio igual queda guardado)
    try {
      const ref = await catalogo.unidades(n.sector, { especialidades: [] })
      if (ref) {
        await registrarPrecios(
          { id: n.id, cuentaId: s.id, sector: n.sector, ciudad: n.ciudad, unidades: d.unidades },
          new Map(ref.map((u) => [u.codigo, { sugerido: u.precio.sugerido, modo: u.modo as 'FIJO' | 'PORCENTAJE' }])),
        )
      }
    } catch (e) {
      console.warn('[precios] No se guardaron los precios del negocio:', (e as Error).message)
    }
    return aNegocio(n)
  },

  async borrar(cuentaId: string, id: string): Promise<boolean> {
    const r = await prisma.negocio.deleteMany({ where: { id, cuentaId } })
    return r.count > 0
  },

  /** Para la página pública: el negocio, su plan y si puede recibir cotizaciones. */
  async porSlug(slug: string) {
    const fila = await prisma.negocio.findUnique({ where: { slug }, include: { cuenta: true } })
    if (!fila) return null
    const { cuenta, ...negocio } = fila
    // La página pública no espera a Authoriza: usa lo guardado y, si es viejo, lo revisa en segundo plano
    if (!cuenta.planRevisado || Date.now() - cuenta.planRevisado.getTime() > REVISAR_PLAN_CADA) {
      revisarPlan(cuenta).catch(() => undefined)
    }
    const { plan } = estadoPlan(cuenta)
    const propios = await prisma.negocio.findMany({ where: { cuentaId: cuenta.id }, orderBy: { creadoEn: 'asc' }, select: { id: true } })
    // Si el plan bajó (fin de la prueba), siguen activos los más antiguos
    const activo = propios.findIndex((x) => x.id === negocio.id) < plan.negocios
    const usadas = await usoDelMes(cuenta.id)
    const recibe = activo && (plan.cotizacionesMes === null || usadas < plan.cotizacionesMes)
    // La cita se guarda con su cotización: sin cupo del mes no hay cita
    // Conectado con Magenta, el técnico va hasta donde el cliente: la cita lleva la dirección
    const pideDireccion = negocio.magenta && negocio.sector === SECTOR_MAGENTA
    return { negocio: aNegocio(negocio), plan, activo, recibe, pideDireccion, agenda: recibe && plan.agenda && configAgenda(negocio.agenda).activa }
  },

  async cotizaciones(negocioId: string): Promise<Cotizacion[]> {
    const lista = await prisma.cotizacion.findMany({ where: { negocioId }, orderBy: { creadoEn: 'desc' }, take: MAX_LISTA, include: CON_CITA })
    return lista.map(aCotizacion)
  },

  async nuevaCotizacion(negocioId: string, c: NuevaCotizacion): Promise<Cotizacion> {
    return aCotizacion(await prisma.cotizacion.create({ data: aFila(negocioId, c) }))
  },

  /** La cotización con la cita que pidió el cliente. */
  async nuevaConCita(n: Negocio, c: NuevaCotizacion, m: Momento & { servicios: Servicio[]; correo: string | null; direccion: string | null }): Promise<{ cotizacionId: string; cita: Cita }> {
    const resumen = c.items.map((i) => (i.cantidad > 1 ? `${i.cantidad} × ${i.nombre}` : i.nombre)).join(', ').slice(0, 500)
    return agenda.pedir(n, m, { nombre: c.cliente.nombre, celular: c.cliente.celular!, correo: m.correo, direccion: m.direccion, resumen, nota: c.nota }, aFila(n.id, c))
  },

  async estadoCotizacion(negocioId: string, id: string, estado: EstadoCotizacion): Promise<Cotizacion | null> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null
    const r = await prisma.cotizacion.updateMany({ where: { id, negocioId }, data: { estado: A_DB[estado] } })
    if (!r.count) return null
    const c = await prisma.cotizacion.findUnique({ where: { id }, include: CON_CITA })
    return c ? aCotizacion(c) : null
  },
}
