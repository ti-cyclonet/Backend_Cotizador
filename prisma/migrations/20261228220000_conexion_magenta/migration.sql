-- AlterTable
ALTER TABLE "Negocio" ADD COLUMN     "magenta" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Cita" ADD COLUMN     "direccion" TEXT,
ADD COLUMN     "magentaOrden" TEXT,
ADD COLUMN     "magentaPendiente" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Cita_magentaPendiente_inicio_idx" ON "Cita"("magentaPendiente", "inicio");
