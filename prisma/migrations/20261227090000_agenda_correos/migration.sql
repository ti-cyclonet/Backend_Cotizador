-- Correos de la agenda: el del cliente (opcional) y qué avisos programados ya salieron
ALTER TABLE "Cita" ADD COLUMN "clienteCorreo" TEXT,
ADD COLUMN "avisoVenceEn" TIMESTAMP(3),
ADD COLUMN "recordatorioEn" TIMESTAMP(3);

CREATE INDEX "Cita_estado_inicio_idx" ON "Cita"("estado", "inicio");
