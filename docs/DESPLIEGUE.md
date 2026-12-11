# Despliegue de Kotiza (backend)

Kotiza corre en el mismo EC2 que el resto de CycloNet (`ec2-user@3.95.90.144`), como el contenedor `cyclonet-kotiza-api` en `127.0.0.1:4400`, detrás de nginx en `https://api.cyclonet.com.co/api/kotiza/`. El frontend está en Amplify, en `https://kotiza.cyclonet.com.co`.

Se sigue el mismo patrón que Magenta y Shotra. Hay que tener en cuenta dos cosas del servidor:

- `/opt/cyclonet/deploy/` **no** es una copia del `deploy/` local: su `docker-compose.prod.yml` y su `.env` se editan a mano en el servidor.
- nginx usa `/etc/nginx/conf.d/cyclonet.conf`. `deploy/nginx/cyclonet.conf` (carpeta CycloNet, no versionado) es una copia exacta: se cambia allí y después se lleva al servidor (`deploy/nginx/README.md`).

Hágalo en este orden. El paso 5 (merge a `master`) dispara el despliegue automático, así que el servidor tiene que estar listo antes.

## 1. Authoriza

Authoriza ya trae en sus seeds la app **Kotiza**, el rol `userKotiza` y el paquete **KOTIZA BASE**, y acepta `https://kotiza.cyclonet.com.co` en CORS. Se crean al arrancar Authoriza con la versión de `master`.

## 2. Base de datos (por ahora, ninguna)

Sin `DATABASE_URL`, la API sirve el catálogo desde `prisma/datos` (`/api/estado` responde `"catalogo":"datos locales"`). Cuando haga falta guardar datos:

```bash
PGPASSWORD='<DB_PASSWORD>' psql -h cyclonet-db.c29kws0qk0kv.us-east-1.rds.amazonaws.com -U cyclonet_admin -d postgres \
  -c 'CREATE DATABASE "KotizaDB";' -c 'CREATE DATABASE kotiza_staging;'
```

Agregue `KOTIZA_DATABASE_URL` al `.env` del servidor y `DATABASE_URL: ${KOTIZA_DATABASE_URL}` al servicio; el workflow corre `prisma migrate deploy` solo si hay `DATABASE_URL` y carpeta `prisma/migrations`. El seed: `docker exec cyclonet-kotiza-api npx tsx prisma/seed.ts`.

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
    volumes:
      # Negocios publicados (QR) mientras no haya base: sin el volumen se pierden en cada despliegue
      - kotiza-datos:/app/datos-locales
    ports:
      - "127.0.0.1:4400:4400"
    depends_on:
      - authoriza-api
    restart: unless-stopped
```

Y declare el volumen al final del archivo, en `volumes:` (créelo si no existe):

```yaml
volumes:
  kotiza-datos:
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
- `/api/kotiza/cuenta` sin token responde 401; con un token de otra app, 403.
