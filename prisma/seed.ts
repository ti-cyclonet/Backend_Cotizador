/**
 * Carga los sectores y el catálogo de unidades constructivas.
 * Es idempotente: se puede correr las veces que haga falta.
 */
import { PrismaClient } from '@prisma/client'
import { SECTORES, sectoresProximos } from './datos'

const prisma = new PrismaClient()

async function main() {
  for (const s of sectoresProximos) {
    await prisma.sector.upsert({
      where: { slug: s.slug },
      update: { nombre: s.nombre, descripcion: s.descripcion, icono: s.icono, orden: s.orden },
      create: { ...s, activo: false },
    })
  }

  for (const d of SECTORES) {
    const { sector: s } = d
    const sector = await prisma.sector.upsert({
      where: { slug: s.slug },
      update: { nombre: s.nombre, descripcion: s.descripcion, icono: s.icono, orden: s.orden, referencia: s.referencia as object, activo: true },
      create: { ...s, referencia: s.referencia as object, activo: true },
    })

    const esp: Record<string, string> = {}
    // equipoMagenta: tipo de equipo en Magenta (puente para las órdenes de trabajo)
    for (const [i, e] of d.especialidades.entries()) {
      const r = await prisma.especialidad.upsert({
        where: { sectorId_slug: { sectorId: sector.id, slug: e.slug } },
        update: { ...e, orden: i },
        create: { ...e, orden: i, sectorId: sector.id },
      })
      esp[e.slug] = r.id
    }

    const cat: Record<string, string> = {}
    for (const [i, c] of d.categorias.entries()) {
      const r = await prisma.categoriaUnidad.upsert({
        where: { sectorId_slug: { sectorId: sector.id, slug: c.slug } },
        update: { ...c, orden: i },
        create: { ...c, orden: i, sectorId: sector.id },
      })
      cat[c.slug] = r.id
    }

    for (const [i, u] of d.unidades.entries()) {
      const [precioMin, precioMax, precioSugerido] = u.precio
      const datos = {
        categoriaId: cat[u.categoria],
        cups: u.cups,
        nombre: u.nombre,
        resumen: u.resumen,
        unidad: u.unidad,
        tipo: u.tipo ?? 'SERVICIO',
        modo: u.modo ?? 'FIJO',
        precioMin, precioMax, precioSugerido,
        fuente: u.fuente ?? (u.tipo === 'RECARGO' ? d.fuentes.FUENTE_RECARGO : d.fuentes.FUENTE_MERCADO),
        duracionMin: u.duracionMin ?? null,
        // Tipo de costo en Magenta (solo mantenimiento)
        costo: s.slug === 'mantenimiento' ? (u.costo ?? 'LABOR') : null,
        orden: i,
      } as const
      const r = await prisma.unidadConstructiva.upsert({
        where: { sectorId_codigo: { sectorId: sector.id, codigo: u.codigo } },
        update: datos,
        create: { ...datos, sectorId: sector.id, codigo: u.codigo },
      })
      await prisma.unidadEspecialidad.deleteMany({ where: { unidadId: r.id } })
      await prisma.unidadEspecialidad.createMany({
        data: u.especialidades.map((x) => ({ unidadId: r.id, especialidadId: esp[x.replace('?', '')], sugerida: !x.endsWith('?') })),
      })
    }

    const total = await prisma.unidadConstructiva.count({ where: { sectorId: sector.id } })
    console.log(`${s.nombre}: ${d.especialidades.length} especialidades, ${d.categorias.length} categorías, ${total} unidades constructivas`)
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
