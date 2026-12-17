# syntax=docker/dockerfile:1

# ------------------------------------------------------------------------------
# Stage 1: Install full workspace dependencies (including build tools for native addons)
# ------------------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci

# ------------------------------------------------------------------------------
# Stage 2: Generate Prisma Client and build NestJS API
# ------------------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY apps/api ./apps/api
COPY apps/web/package.json ./apps/web/package.json

RUN npm --workspace=apps/api run prisma:generate
RUN npm --workspace=apps/api run build

# ------------------------------------------------------------------------------
# Stage 3: Install production-only dependencies
# ------------------------------------------------------------------------------
FROM node:22-alpine AS prod-deps
WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci --omit=dev && npm cache clean --force

# ------------------------------------------------------------------------------
# Stage 4: Production runtime image (non-root node user)
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

# OpenSSL is required by Prisma Client on Alpine Linux; install pinned Prisma CLI
# globally so `npx prisma migrate deploy` works offline in production containers.
RUN apk add --no-cache openssl \
  && npm install -g prisma@6.19.3 \
  && npm cache clean --force

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma

RUN mkdir -p /app/apps/api/uploads && chown -R node:node /app

WORKDIR /app/apps/api
USER node

EXPOSE 4000
STOPSIGNAL SIGTERM

CMD ["node", "dist/main"]
