# Debian slim (glibc + OpenSSL 3) evita el problema de libssl de Alpine con Prisma
FROM node:20-slim AS builder
WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build
# Se conservan las dependencias de desarrollo: el CLI de Prisma hace falta para
# `prisma migrate deploy` y el seed (tsx) dentro del contenedor

FROM node:20-slim
WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl curl && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/prisma ./prisma
ENV NODE_ENV=production
ENV PORT=4400
EXPOSE 4400
USER node
# Al arrancar: migraciones de KotizaDB y catálogo de sectores (idempotente), luego la API
CMD ["sh", "-c", "npx prisma migrate deploy && npx tsx prisma/seed.ts && node dist/src/server.js"]
