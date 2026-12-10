/**
 * Catálogo de sectores y unidades constructivas.
 * Con DATABASE_URL lee de PostgreSQL; sin ella sirve los mismos datos desde
 * prisma/datos (útil para trabajar el frontend sin base de datos).
 */
import { prisma } from './prisma'
import {
  sectorSalud, especialidadesSalud, categoriasSalud, unidadesSalud, sectoresProximos, FUENTES,
} from '../../prisma/datos/salud'

export interface FiltrosUnidades { especialidades: string[]; categoria?: string; q?: string }

export interface SectorResumen { slug: string; nombre: string; descripcion: string; icono: string; activo: boolean; totalUnidades: number }
export interface SectorDetalle extends Omit<SectorResumen, 'totalUnidades'> {
  referencia: unknown
  especialidades: { slug: string; nombre: string; descripcion: string; icono: string; totalUnidades: number }[]
  categorias: { slug: string; nombre: string; descripcion: string; icono: string }[]
}
export interface UnidadVista {
  codigo: string; cups: string | null; nombre: string; resumen: string; unidad: string
  tipo: string; modo: string; precio: { min: number; max: number; sugerido: number }
  fuente: string; duracionMin: number | null; categoria: string
  especialidades: { slug: string; sugerida: boolean }[]; sugerida: boolean
}

const conBase = () => Boolean(process.env.DATABASE_URL)
export const origenCatalogo = () => (conBase() ? 'base de datos' : 'datos locales')

const sugeridaPara = (esp: { slug: string; sugerida: boolean }[], filtro: string[]) =>
  (filtro.length ? esp.filter((e) => filtro.includes(e.slug)) : esp).some((e) => e.sugerida)

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/* ---------------- datos locales ---------------- */

const espDe = (lista: string[]) => lista.map((s) => ({ slug: s.replace('?', ''), sugerida: !s.endsWith('?') }))

const local = {
  sectores(): SectorResumen[] {
    return [
      { ...sectorSalud, activo: true, totalUnidades: unidadesSalud.length },
      ...sectoresProximos.map((s) => ({ ...s, activo: false, totalUnidades: 0 })),
    ].sort((a, b) => a.orden - b.orden).map(({ orden: _o, referencia: _r, ...s }: any) => s)
  },
  sector(slug: string): SectorDetalle | null {
    if (slug === sectorSalud.slug) {
      return {
        slug: sectorSalud.slug, nombre: sectorSalud.nombre, descripcion: sectorSalud.descripcion, icono: sectorSalud.icono,
        activo: true, referencia: sectorSalud.referencia,
        especialidades: especialidadesSalud.map((e) => ({
          ...e, totalUnidades: unidadesSalud.filter((u) => u.especialidades.some((s) => s.replace('?', '') === e.slug)).length,
        })),
        categorias: categoriasSalud,
      }
    }
    const p = sectoresProximos.find((s) => s.slug === slug)
    return p ? { slug: p.slug, nombre: p.nombre, descripcion: p.descripcion, icono: p.icono, activo: false, referencia: null, especialidades: [], categorias: [] } : null
  },
  unidades(slug: string, f: FiltrosUnidades): UnidadVista[] | null {
    if (slug !== sectorSalud.slug) return sectoresProximos.some((s) => s.slug === slug) ? [] : null
    const q = f.q ? normal(f.q) : ''
    const ordenCat = (c: string) => categoriasSalud.findIndex((x) => x.slug === c)
    return unidadesSalud
      .map((u, i) => ({ u, i, esp: espDe(u.especialidades) }))
      .filter(({ u, esp }) =>
        (!f.categoria || u.categoria === f.categoria) &&
        (!f.especialidades.length || esp.some((e) => f.especialidades.includes(e.slug))) &&
        (!q || normal(u.nombre).includes(q) || normal(u.resumen).includes(q) || (u.cups ?? '').includes(q)))
      .sort((a, b) => ordenCat(a.u.categoria) - ordenCat(b.u.categoria) || a.i - b.i)
      .map(({ u, esp }) => ({
        codigo: u.codigo, cups: u.cups, nombre: u.nombre, resumen: u.resumen, unidad: u.unidad,
        tipo: u.tipo ?? 'SERVICIO', modo: u.modo ?? 'FIJO',
        precio: { min: u.precio[0], max: u.precio[1], sugerido: u.precio[2] },
        fuente: u.tipo === 'RECARGO' ? FUENTES.FUENTE_RECARGO : FUENTES.FUENTE_MERCADO,
        duracionMin: u.duracionMin ?? null, categoria: u.categoria,
        especialidades: esp, sugerida: sugeridaPara(esp, f.especialidades),
      }))
  },
}

/* ---------------- base de datos ---------------- */

const base = {
  async sectores(): Promise<SectorResumen[]> {
    const lista = await prisma.sector.findMany({
      orderBy: { orden: 'asc' },
      select: { slug: true, nombre: true, descripcion: true, icono: true, activo: true, _count: { select: { unidades: true } } },
    })
    return lista.map(({ _count, ...s }) => ({ ...s, totalUnidades: _count.unidades }))
  },
  async sector(slug: string): Promise<SectorDetalle | null> {
    const s = await prisma.sector.findUnique({
      where: { slug },
      include: {
        especialidades: { orderBy: { orden: 'asc' }, include: { _count: { select: { unidades: true } } } },
        categorias: { orderBy: { orden: 'asc' } },
      },
    })
    if (!s) return null
    return {
      slug: s.slug, nombre: s.nombre, descripcion: s.descripcion, icono: s.icono, activo: s.activo, referencia: s.referencia,
      especialidades: s.especialidades.map((e) => ({ slug: e.slug, nombre: e.nombre, descripcion: e.descripcion, icono: e.icono, totalUnidades: e._count.unidades })),
      categorias: s.categorias.map((c) => ({ slug: c.slug, nombre: c.nombre, descripcion: c.descripcion, icono: c.icono })),
    }
  },
  async unidades(slug: string, f: FiltrosUnidades): Promise<UnidadVista[] | null> {
    const sector = await prisma.sector.findUnique({ where: { slug }, select: { id: true } })
    if (!sector) return null
    const lista = await prisma.unidadConstructiva.findMany({
      where: {
        sectorId: sector.id,
        activo: true,
        ...(f.categoria ? { categoria: { slug: f.categoria } } : {}),
        ...(f.especialidades.length ? { especialidades: { some: { especialidad: { slug: { in: f.especialidades } } } } } : {}),
        ...(f.q ? { OR: [{ nombre: { contains: f.q, mode: 'insensitive' as const } }, { resumen: { contains: f.q, mode: 'insensitive' as const } }, { cups: { contains: f.q } }] } : {}),
      },
      orderBy: [{ categoria: { orden: 'asc' } }, { orden: 'asc' }],
      include: { categoria: { select: { slug: true } }, especialidades: { include: { especialidad: { select: { slug: true } } } } },
    })
    return lista.map((u) => {
      const esp = u.especialidades.map((e) => ({ slug: e.especialidad.slug, sugerida: e.sugerida }))
      return {
        codigo: u.codigo, cups: u.cups, nombre: u.nombre, resumen: u.resumen, unidad: u.unidad, tipo: u.tipo, modo: u.modo,
        precio: { min: u.precioMin, max: u.precioMax, sugerido: u.precioSugerido },
        fuente: u.fuente, duracionMin: u.duracionMin, categoria: u.categoria.slug,
        especialidades: esp, sugerida: sugeridaPara(esp, f.especialidades),
      }
    })
  },
}

export const catalogo = {
  sectores: async () => (conBase() ? base.sectores() : local.sectores()),
  sector: async (slug: string) => (conBase() ? base.sector(slug) : local.sector(slug)),
  unidades: async (slug: string, f: FiltrosUnidades) => (conBase() ? base.unidades(slug, f) : local.unidades(slug, f)),
}
