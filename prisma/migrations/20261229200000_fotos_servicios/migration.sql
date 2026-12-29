-- CreateTable
CREATE TABLE "FotoServicio" (
    "negocioId" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "foto" BYTEA NOT NULL,
    "mini" BYTEA NOT NULL,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FotoServicio_pkey" PRIMARY KEY ("negocioId","codigo")
);

-- AddForeignKey
ALTER TABLE "FotoServicio" ADD CONSTRAINT "FotoServicio_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
