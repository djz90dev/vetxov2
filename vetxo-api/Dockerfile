# syntax=docker/dockerfile:1

# ---------- Builder ----------
FROM node:22-alpine AS builder

# pnpm v10 (misma version que usa el proyecto)
RUN corepack enable && corepack prepare pnpm@10.18.1 --activate

WORKDIR /app

# Copiar solo los manifiestos primero para cachear la instalacion de deps
COPY package.json pnpm-lock.yaml ./

# --frozen-lockfile garantiza que la imagen use exactamente las versiones del lockfile
RUN pnpm install --frozen-lockfile

# El resto del codigo (node_modules queda excluido por .dockerignore)
COPY . .

RUN pnpm exec prisma generate
RUN pnpm run build

# Dependencias solo de produccion. OJO: debe ir DESPUES del build, porque
# `pnpm prune --prod` elimina typescript/nest-cli y el build los necesita.
# `prisma` (CLI) esta en "dependencies" a proposito: el arranque del
# contenedor ejecuta `prisma migrate deploy` y lo necesita en runtime.
RUN pnpm prune --prod

# ---------- Runner ----------
FROM node:22-alpine AS runner

RUN apk add --no-cache openssl \
    && corepack enable \
    && corepack prepare pnpm@10.18.1 --activate

WORKDIR /app

ENV NODE_ENV=production

# Los symlinks de pnpm son relativos y apuntan dentro de node_modules/.pnpm,
# por eso se copia el arbol completo.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=builder /app/prisma ./prisma

# El .env queda fuera de la imagen: se inyecta via docker-compose (env_file)
# o como variables de entorno en produccion.

EXPOSE 3001

# Aplicar migraciones y luego arrancar.
# Si la migracion falla se muestra el error pero la app sigue arrancando,
# para no dejar el contenedor en un estado que impide hacer diagnostico.
CMD ["sh", "-c", "pnpm exec prisma migrate deploy || echo '[WARN] prisma migrate deploy fallo'; exec node dist/main.js"]
