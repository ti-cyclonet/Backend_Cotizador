/**
 * Carga los sectores y el catálogo de unidades constructivas.
 * Es idempotente: se puede correr las veces que haga falta.
 */
import { PrismaClient } from '@prisma/client'
import {
  sectorSalud, especialidadesSalud, categoriasSalud, unidadesSalud, sectoresProximos, FUENTES,
} from './datos/salud'

const prisma = new PrismaClient()

async function main() {
  const salud = await prisma.sector.upsert({
    where: { slug: sectorSalud.slug },
    update: { nombre: sectorSalud.nombre, descripcion: sectorSalud.descripcion, icono: sectorSalud.icono, orden: sectorSalud.orden, referencia: sectorSalud.referencia, activo: true },
    create: { ...sectorSalud, activo: true },
  })

  for (const s of sectoresProximos) {
    await prisma.sector.upsert({
      where: { slug: s.slug },
      update: { nombre: s.nombre, descripcion: s.descripcion, icono: s.icono, orden: s.orden },
      create: { ...s, activo: false },
    })
  }

  const esp: Record<string, string> = {}
  for (const [i, e] of especialidadesSalud.entries()) {
    const r = await prisma.especialidad.upsert({
      where: { sectorId_slug: { sectorId: salud.id, slug: e.slug } },
      update: { ...e, orden: i },
      create: { ...e, orden: i, sectorId: salud.id },
    })
    esp[e.slug] = r.id
  }

  const cat: Record<string, string> = {}
  for (const [i, c] of categoriasSalud.entries()) {
    const r = await prisma.categoriaUnidad.upsert({
      where: { sectorId_slug: { sectorId: salud.id, slug: c.slug } },
      update: { ...c, orden: i },
      create: { ...c, orden: i, sectorId: salud.id },
    })
    cat[c.slug] = r.id
  }

  for (const [i, u] of unidadesSalud.entries()) {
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
      fuente: u.tipo === 'RECARGO' ? FUENTES.FUENTE_RECARGO : FUENTES.FUENTE_MERCADO,
      duracionMin: u.duracionMin ?? null,
      orden: i,
    } as const
    const r = await prisma.unidadConstructiva.upsert({
      where: { sectorId_codigo: { sectorId: salud.id, codigo: u.codigo } },
      update: datos,
      create: { ...datos, sectorId: salud.id, codigo: u.codigo },
    })
    await prisma.unidadEspecialidad.deleteMany({ where: { unidadId: r.id } })
    await prisma.unidadEspecialidad.createMany({
      data: u.especialidades.map((s) => {
        const opcional = s.endsWith('?')
        return { unidadId: r.id, especialidadId: esp[s.replace('?', '')], sugerida: !opcional }
      }),
    })
  }

  const total = await prisma.unidadConstructiva.count({ where: { sectorId: salud.id } })
  console.log(`Salud: ${especialidadesSalud.length} especialidades, ${categoriasSalud.length} categorías, ${total} unidades constructivas`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
