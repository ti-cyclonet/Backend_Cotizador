-- Agenda: horarios del negocio, ratos bloqueados y citas
CREATE TYPE "EstadoCita" AS ENUM ('PENDIENTE', 'CONFIRMADA', 'CANCELADA', 'ATENDIDA', 'NO_ASISTIO');

ALTER TABLE "Negocio" ADD COLUMN "agenda" JSONB;

CREATE TABLE "Cita" (
    "id" UUID NOT NULL,
    "negocioId" UUID NOT NULL,
    "cotizacionId" UUID,
    "clave" TEXT NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fin" TIMESTAMP(3) NOT NULL,
    "clienteNombre" TEXT NOT NULL,
    "clienteCelular" TEXT,
    "servicios" TEXT NOT NULL,
    "nota" TEXT,
    "estado" "EstadoCita" NOT NULL DEFAULT 'PENDIENTE',
    "venceEn" TIMESTAMP(3),
    "canceloCliente" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cita_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BloqueoAgenda" (
    "id" UUID NOT NULL,
    "negocioId" UUID NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fin" TIMESTAMP(3) NOT NULL,
    "motivo" TEXT,

    CONSTRAINT "BloqueoAgenda_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Cita_clave_key" ON "Cita"("clave");
CREATE INDEX "Cita_negocioId_inicio_idx" ON "Cita"("negocioId", "inicio");
CREATE INDEX "Cita_cotizacionId_idx" ON "Cita"("cotizacionId");
CREATE INDEX "BloqueoAgenda_negocioId_fin_idx" ON "BloqueoAgenda"("negocioId", "fin");

ALTER TABLE "Cita" ADD CONSTRAINT "Cita_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_cotizacionId_fkey" FOREIGN KEY ("cotizacionId") REFERENCES "Cotizacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "BloqueoAgenda" ADD CONSTRAINT "BloqueoAgenda_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
