# Despliegue de Kotiza (backend)

Kotiza corre en el mismo EC2 que el resto de CycloNet (`ec2-user@3.95.90.144`), como el contenedor `cyclonet-kotiza-api` en `127.0.0.1:4400`, detrás de nginx en `https://api.cyclonet.com.co/api/kotiza/`. El frontend está en Amplify, en `https://kotiza.cyclonet.com.co`.

Se sigue el mismo patrón que Magenta y Shotra. Hay que tener en cuenta dos cosas del servidor:

- `/opt/cyclonet/deploy/` **no** es una copia del `deploy/` local: su `docker-compose.prod.yml` y su `.env` se editan a mano en el servidor.
- nginx usa `/etc/nginx/conf.d/cyclonet.conf`. `deploy/nginx/cyclonet.conf` (carpeta CycloNet, no versionado) es una copia exacta: se cambia allí y después se lleva al servidor (`deploy/nginx/README.md`).

Hágalo en este orden. El paso 5 (merge a `master`) dispara el despliegue automático, así que el servidor tiene que estar listo antes.

## 1. Authoriza

Authoriza trae en sus seeds la app **Kotiza**, el rol `userKotiza`, el contrato de uso **KOTIZA BASE** (plan Gratis) y los planes pagos **KOTIZA BÁSICO**, **KOTIZA NEGOCIO** y **KOTIZA PRO** (`seeds/kotiza-planes.seed.ts`, con sus topes como variables de uso de Kotiza). Acepta `https://kotiza.cyclonet.com.co` en CORS y deja que el backend de Kotiza cambie el plan con la clave interna (`auth/internal/upgrade-plan`). Todo se crea al arrancar Authoriza con la versión de `master`: despliegue Authoriza **antes** que Kotiza.

Los correos de la agenda (citas pedidas, confirmadas, cambiadas, canceladas, por vencer y recordatorios) los envía Authoriza con la plantilla `KOTIZA_CITA`, que también se crea al arrancar. Kotiza la llama con `INTERNAL_API_KEY`: no necesita variables nuevas. `APP_URL` solo hace falta si la app no está en `https://kotiza.cyclonet.com.co`. La API revisa cada 5 minutos los avisos por vencer y los recordatorios.

La conexión con Magenta usa la red interna (`http://cyclonet-magenta-api:4300`) y la misma `INTERNAL_API_KEY`: tampoco necesita variables nuevas (`MAGENTA_API_URL` la cambia). Despliegue Magenta **antes** que Kotiza.

Los precios se cambian en Authoriza (panel de paquetes); el seed no los pisa. Si cambian los topes, cámbielos también en `src/lib/planes.ts`.

## 2. Base de datos (KotizaDB)

Kotiza guarda en PostgreSQL las cuentas, los negocios (cotizadores), las cotizaciones de los clientes y los precios de los que aprende para sugerir. Sin `DATABASE_URL` la API no arranca en producción. Cree las bases en el RDS del ecosistema:

```bash
PGPASSWORD='<DB_PASSWORD>' psql -h cyclonet-db.c29kws0qk0kv.us-east-1.rds.amazonaws.com -U cyclonet_admin -d postgres \
  -c 'CREATE DATABASE "KotizaDB";' -c 'CREATE DATABASE kotiza_staging;'
```

Agregue al `.env` del servidor (`/opt/cyclonet/deploy/.env`):

```bash
KOTIZA_DATABASE_URL=postgresql://cyclonet_admin:<DB_PASSWORD>@cyclonet-db.c29kws0qk0kv.us-east-1.rds.amazonaws.com:5432/KotizaDB?schema=public&sslmode=require
```

No hay que correr nada a mano: al arrancar, el contenedor aplica las migraciones (`prisma migrate deploy`) y carga el catálogo de sectores (`prisma/seed.ts`, idempotente). Antes de que hubiera base, los negocios se guardaban en un archivo (`datos-locales`); eso ya no existe y no hay nada que migrar (nunca llegó a producción).

## 3. Código y servicio en el servidor

```bash
sudo mkdir -p /opt/cyclonet/Cotizador && sudo chown ec2-user:ec2-user /opt/cyclonet/Cotizador
cd /opt/cyclonet/Cotizador && git clone -b master https://github.com/ti-cyclonet/Backend_Cotizador.git
```

`AUTHORIZA_JWT_SECRET` e `INTERNAL_API_KEY` ya existen en `/opt/cyclonet/deploy/.env` y se reutilizan.

En `/opt/cyclonet/deploy/docker-compose.prod.yml`, agregue el servicio junto a `magenta-api`:

```yaml
  kotiza-api:
    build:
      context: ../Cotizador/Backend_Cotizador
      dockerfile: Dockerfile
    container_name: cyclonet-kotiza-api
    environment:
      PORT: 4400
      NODE_ENV: production
      # CORS lo responde nginx; esto solo cubre llamadas directas
      CORS_ORIGINS: https://kotiza.cyclonet.com.co
      # JWT del ecosistema (misma clave que Authoriza; sin ella no valida sesiones)
      AUTHORIZA_JWT_SECRET: ${AUTHORIZA_JWT_SECRET}
      AUTHORIZA_API_URL: http://cyclonet-authoriza-api:3000
      INTERNAL_API_KEY: ${INTERNAL_API_KEY}
      FACTONET_URL: https://billing.cyclonet.com.co
      # KotizaDB: cuentas, negocios, cotizaciones y precios aprendidos
      DATABASE_URL: ${KOTIZA_DATABASE_URL}
    ports:
      - "127.0.0.1:4400:4400"
    depends_on:
      - authoriza-api
    restart: unless-stopped
```

Valide con `docker-compose -f docker-compose.prod.yml config --services | grep kotiza`.

## 4. nginx

El bloque `location /api/kotiza/` está en la copia local `deploy/nginx/cyclonet.conf`. Llévelo al servidor con los pasos de `deploy/nginx/README.md`: backup, copia, `nginx -t` y recarga.

## 5. Despliegue automático

1. Agregue el secreto `EC2_SSH_KEY` al repo, con la misma llave del EC2 que usan los otros backends:

   ```bash
   gh secret set EC2_SSH_KEY --repo ti-cyclonet/Backend_Cotizador < ~/cyclonet-ec2-key.pem
   ```

2. Haga merge de `develop` a `master`. Desde entonces, cada merge a `master` corre `.github/workflows/deploy.yml`: pull, build, migraciones (si hay base) y verificación de `/api/estado`.

## Comprobación final

- `https://api.cyclonet.com.co/api/kotiza/estado` responde `{"ok":true,"servicio":"kotiza",...}`.
- `https://api.cyclonet.com.co/api/kotiza/sectores` devuelve los sectores.
- `/api/kotiza/estado` dice `"catalogo":"base de datos","base":true`.
- `/api/kotiza/cuenta` sin token responde 401; con un token de otra app, 403.
- En la app, Planes muestra los precios de Authoriza (si Authoriza no responde, el botón Elegir queda deshabilitado).

## 6. Frontend (Amplify)

Variables de entorno de la app `kotiza.cyclonet.com.co`:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.cyclonet.com.co/api/kotiza` |
| `NEXT_PUBLIC_AUTHORIZA_URL` | `https://api.cyclonet.com.co/api/auth` (igual que Magenta: nginx lo lleva a Authoriza) |
| `NEXT_PUBLIC_FACTONET_URL` | `https://billing.cyclonet.com.co` |
| `NEXT_PUBLIC_SITE_URL` | `https://kotiza.cyclonet.com.co` (enlaces y QR de cada negocio) |
| `NEXT_PUBLIC_LANDING_URL` | `https://cyclonet.com.co/kotiza/` |
