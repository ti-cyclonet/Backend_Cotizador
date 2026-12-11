-- CreateEnum
CREATE TYPE "TipoUnidad" AS ENUM ('SERVICIO', 'COMPONENTE', 'RECARGO');

-- CreateEnum
CREATE TYPE "ModoPrecio" AS ENUM ('FIJO', 'PORCENTAJE');

-- CreateEnum
CREATE TYPE "EstadoCotizacion" AS ENUM ('NUEVA', 'EN_CHAT', 'CERRADA', 'DESCARTADA');

-- CreateTable
CREATE TABLE "Sector" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "icono" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "referencia" JSONB,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sector_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Especialidad" (
    "id" TEXT NOT NULL,
    "sectorId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "icono" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "equipoMagenta" TEXT,

    CONSTRAINT "Especialidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CategoriaUnidad" (
    "id" TEXT NOT NULL,
    "sectorId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "icono" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CategoriaUnidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnidadConstructiva" (
    "id" TEXT NOT NULL,
    "sectorId" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "cups" TEXT,
    "nombre" TEXT NOT NULL,
    "resumen" TEXT NOT NULL,
    "unidad" TEXT NOT NULL,
    "tipo" "TipoUnidad" NOT NULL DEFAULT 'SERVICIO',
    "modo" "ModoPrecio" NOT NULL DEFAULT 'FIJO',
    "precioMin" INTEGER NOT NULL,
    "precioMax" INTEGER NOT NULL,
    "precioSugerido" INTEGER NOT NULL,
    "fuente" TEXT NOT NULL,
    "duracionMin" INTEGER,
    "costo" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "UnidadConstructiva_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnidadEspecialidad" (
    "unidadId" TEXT NOT NULL,
    "especialidadId" TEXT NOT NULL,
    "sugerida" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "UnidadEspecialidad_pkey" PRIMARY KEY ("unidadId","especialidadId")
);

-- CreateTable
CREATE TABLE "Cuenta" (
    "id" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "tenantId" TEXT,
    "pruebaInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planPagado" TEXT,
    "planLimites" JSONB,
    "planContrato" TEXT,
    "planRevisado" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cuenta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Negocio" (
    "id" UUID NOT NULL,
    "cuentaId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "ciudad" TEXT,
    "especialidades" TEXT[],
    "unidades" JSONB NOT NULL,
    "marca" JSONB NOT NULL,
    "whatsapp" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Negocio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cotizacion" (
    "id" UUID NOT NULL,
    "negocioId" UUID NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clienteNombre" TEXT NOT NULL,
    "clienteCelular" TEXT,
    "items" JSONB NOT NULL,
    "ajustes" JSONB NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "rangoMin" DOUBLE PRECISION NOT NULL,
    "rangoMax" DOUBLE PRECISION NOT NULL,
    "nota" TEXT,
    "estado" "EstadoCotizacion" NOT NULL DEFAULT 'NUEVA',

    CONSTRAINT "Cotizacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrecioObservado" (
    "negocioId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "cuentaId" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "ciudad" TEXT,
    "modo" "ModoPrecio" NOT NULL,
    "precio" DOUBLE PRECISION NOT NULL,
    "ajustado" BOOLEAN NOT NULL DEFAULT false,
    "actualizadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrecioObservado_pkey" PRIMARY KEY ("negocioId","codigo")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sector_slug_key" ON "Sector"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Especialidad_sectorId_slug_key" ON "Especialidad"("sectorId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "CategoriaUnidad_sectorId_slug_key" ON "CategoriaUnidad"("sectorId", "slug");

-- CreateIndex
CREATE INDEX "UnidadConstructiva_categoriaId_idx" ON "UnidadConstructiva"("categoriaId");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadConstructiva_sectorId_codigo_key" ON "UnidadConstructiva"("sectorId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Negocio_slug_key" ON "Negocio"("slug");

-- CreateIndex
CREATE INDEX "Negocio_cuentaId_creadoEn_idx" ON "Negocio"("cuentaId", "creadoEn");

-- CreateIndex
CREATE INDEX "Cotizacion_negocioId_creadoEn_idx" ON "Cotizacion"("negocioId", "creadoEn");

-- CreateIndex
CREATE INDEX "PrecioObservado_sector_codigo_idx" ON "PrecioObservado"("sector", "codigo");

-- AddForeignKey
ALTER TABLE "Especialidad" ADD CONSTRAINT "Especialidad_sectorId_fkey" FOREIGN KEY ("sectorId") REFERENCES "Sector"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CategoriaUnidad" ADD CONSTRAINT "CategoriaUnidad_sectorId_fkey" FOREIGN KEY ("sectorId") REFERENCES "Sector"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadConstructiva" ADD CONSTRAINT "UnidadConstructiva_sectorId_fkey" FOREIGN KEY ("sectorId") REFERENCES "Sector"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadConstructiva" ADD CONSTRAINT "UnidadConstructiva_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "CategoriaUnidad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadEspecialidad" ADD CONSTRAINT "UnidadEspecialidad_unidadId_fkey" FOREIGN KEY ("unidadId") REFERENCES "UnidadConstructiva"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnidadEspecialidad" ADD CONSTRAINT "UnidadEspecialidad_especialidadId_fkey" FOREIGN KEY ("especialidadId") REFERENCES "Especialidad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Negocio" ADD CONSTRAINT "Negocio_cuentaId_fkey" FOREIGN KEY ("cuentaId") REFERENCES "Cuenta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cotizacion" ADD CONSTRAINT "Cotizacion_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
