/**
 * Todos los sectores activos de Kotiza. Para agregar uno: un archivo con su
 * sector, especialidades, categorías y unidades, y sumarlo aquí.
 */
import type { UCDato } from './salud'
import { sectorSalud, especialidadesSalud, categoriasSalud, unidadesSalud, sectoresProximos, FUENTES } from './salud'
import { sectorMantenimiento, especialidadesMantenimiento, categoriasMantenimiento, unidadesMantenimiento, FUENTES_MANTENIMIENTO } from './mantenimiento'
import { sectorEventos, especialidadesEventos, categoriasEventos, unidadesEventos, FUENTES_EVENTOS } from './eventos'
import { sectorBelleza, especialidadesBelleza, categoriasBelleza, unidadesBelleza, FUENTES_BELLEZA } from './belleza'
import { sectorTurismo, especialidadesTurismo, categoriasTurismo, unidadesTurismo, FUENTES_TURISMO } from './turismo'

export interface DatosSector {
  sector: { slug: string; nombre: string; descripcion: string; icono: string; orden: number; referencia: Record<string, unknown> }
  /** equipoMagenta: tipo de equipo de Magenta al que corresponde (solo mantenimiento) */
  especialidades: { slug: string; nombre: string; descripcion: string; icono: string; equipoMagenta?: string }[]
  categorias: { slug: string; nombre: string; descripcion: string; icono: string }[]
  unidades: UCDato[]
  fuentes: { FUENTE_MERCADO: string; FUENTE_RECARGO: string }
}

export const SECTORES: DatosSector[] = [
  { sector: sectorSalud, especialidades: especialidadesSalud, categorias: categoriasSalud, unidades: unidadesSalud, fuentes: FUENTES },
  { sector: sectorMantenimiento, especialidades: especialidadesMantenimiento, categorias: categoriasMantenimiento, unidades: unidadesMantenimiento, fuentes: FUENTES_MANTENIMIENTO },
  { sector: sectorEventos, especialidades: especialidadesEventos, categorias: categoriasEventos, unidades: unidadesEventos, fuentes: FUENTES_EVENTOS },
  { sector: sectorBelleza, especialidades: especialidadesBelleza, categorias: categoriasBelleza, unidades: unidadesBelleza, fuentes: FUENTES_BELLEZA },
  { sector: sectorTurismo, especialidades: especialidadesTurismo, categorias: categoriasTurismo, unidades: unidadesTurismo, fuentes: FUENTES_TURISMO },
]

export { sectoresProximos }
export type { UCDato }
