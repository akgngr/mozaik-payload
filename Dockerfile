# syntax=docker/dockerfile:1

# =========================================================================
# Multi-stage Dockerfile for Next.js 16 + Payload CMS 3 (Coolify-ready)
# =========================================================================

# --- Stage 1: Base Environment ---
FROM node:22-bookworm-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Install required system packages for sharp and crypto
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    openssl \
    && rm -rf /var/lib/apt/lists/*

# Enable and pin pnpm version
RUN corepack enable && corepack prepare pnpm@10.34.7 --activate

# --- Stage 2: Dependencies Installation ---
FROM base AS deps
WORKDIR /app

ENV NODE_ENV=development

COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

# --- Stage 3: Build Application ---
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Coolify supports build arguments. Prefer BuildKit secrets where available.
ARG DATABASE_URI
ARG PAYLOAD_SECRET
ARG NEXT_PUBLIC_SERVER_URL="https://mosaik-russelsheim.de"
ENV NEXT_PUBLIC_SERVER_URL=${NEXT_PUBLIC_SERVER_URL}

# Fail before Next.js starts if the database is unavailable or migration fails.
RUN --mount=type=secret,id=DATABASE_URI --mount=type=secret,id=PAYLOAD_SECRET <<'BUILD'
set -eu
if [ -f /run/secrets/DATABASE_URI ]; then export DATABASE_URI="$(cat /run/secrets/DATABASE_URI)"; fi
if [ -f /run/secrets/PAYLOAD_SECRET ]; then export PAYLOAD_SECRET="$(cat /run/secrets/PAYLOAD_SECRET)"; fi
: "${DATABASE_URI:?DATABASE_URI is required during build}"
: "${PAYLOAD_SECRET:?PAYLOAD_SECRET is required during build}"
pnpm payload generate:importmap
pnpm run build
BUILD

# --- Stage 4: Production Runner ---
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Copy built application and runtime dependencies
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/src ./src
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/tsconfig.json ./tsconfig.json

# Ensure public/media exists and is writable by node user for local uploads
RUN mkdir -p /app/public/media && chown -R node:node /app/public/media

# Use non-root node user
USER node

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:3000/ || exit 1

CMD ["pnpm", "start"]
