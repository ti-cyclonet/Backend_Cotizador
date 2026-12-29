# Backend_Cotizador · Kotiza

API de **Kotiza, cotizador inteligente** (ecosistema CycloNet). Express + Prisma + PostgreSQL.

El negocio (tenant) configura su cotizador, recibe las cotizaciones de sus clientes, las aprueba y las lleva a una agenda interna o externa. Hoy el cotizador vive en la landing de CycloNet con sus parámetros en Authoriza; esta app lo saca de Authoriza.

El catálogo de cada negocio se arma con **unidades constructivas** (UC): las piezas mínimas con precio de su sector (una consulta, un examen, el honorario del cirujano, un recargo por domicilio). La cotización del cliente es la suma de las UC que aplican según sus respuestas. Primer sector: **salud** (`prisma/datos/salud.ts`).

- **Authoriza:** identidad (JWT), roles y facturación del ecosistema (pendiente de integrar).
- **FactoNet:** el tenant paga ahí las facturas de Authoriza.

## Arrancar en local

```bash
npm install
cp .env.example .env      # puerto 4400; DATABASE_URL es opcional al principio
npm run dev               # http://localhost:4400/api
```

Sin `DATABASE_URL` la API sirve el catálogo desde `prisma/datos` (sirve para trabajar el frontend). Con base de datos:

```bash
npm run prisma:migrate -- --name inicial
npm run prisma:seed
```

## Endpoints

| Método | Ruta | Qué devuelve |
| --- | --- | --- |
| GET | `/api/estado` | Estado y origen del catálogo |
| GET | `/api/sectores` | Sectores (los inactivos salen como "pronto") |
| GET | `/api/sectores/:slug` | Sector con especialidades, categorías y referencia de precios |
| GET | `/api/sectores/:slug/unidades?especialidades=a,b&categoria=&q=` | Unidades constructivas; `sugerida` indica si vienen marcadas para esas especialidades |

## Conexión con Magenta

Un negocio de `mantenimiento` puede encender **Conectar con Magenta** en Agenda, Horarios (`GET|PUT /api/negocios/:id/magenta`), si su misma cuenta ya usa Magenta. Desde ahí cada cita confirmada crea una orden de trabajo, y moverla o cancelarla cambia esa orden (`src/lib/magenta.ts`). La cita guarda el código de la orden; lo que no se pudo enviar queda en `magentaPendiente` y se reintenta cada 5 minutos. De vuelta, mover, cancelar o terminar esa orden cambia la cita (`PUT /api/internal/magenta/citas/:id`, con `x-internal-key`), y las horas con órdenes abiertas en Magenta no se ofrecen: cada una ocupa un cupo. Si Magenta no responde, se usa lo último que dijo (hasta 6 horas) o se sigue sin ella. Prueba: `npm run probar:magenta`.

## Precios de referencia

Rangos estimados del mercado particular en Colombia 2026 (marcados así en `fuente`). Falta cargar la tarifa oficial SOAT en UVB (Circular Externa 047 de 2025; UVB 2026 = $12.110, Resolución 3488 de 2025) y validar los CUPS que hoy están en `null`.

## Despliegue

Contenedor `cyclonet-kotiza-api` en el EC2, detrás de nginx en `https://api.cyclonet.com.co/api/kotiza/`. Pasos en [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md); cada merge a `master` despliega solo.
