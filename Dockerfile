# syntax=docker/dockerfile:1

# ---- base ----------------------------------------------------------------
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

# ---- dependencies --------------------------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ---- builder -------------------------------------------------------------
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# DATABASE_URL is only needed at runtime; provide a placeholder so the build
# (which never connects) does not fail on a missing env var.
ENV DATABASE_URL=postgres://placeholder
RUN pnpm build
# Bundle the migration runner into a single self-contained file so the slim
# runtime image can apply migrations without dev dependencies.
RUN pnpm exec esbuild src/db/migrate.ts \
    --bundle --platform=node --target=node22 --format=cjs \
    --outfile=migrate.cjs

# ---- runner --------------------------------------------------------------
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV STORAGE_DIR=/data/uploads

RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -G nodejs -S nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/migrate.cjs ./migrate.cjs
COPY --from=builder /app/docker-entrypoint.sh ./docker-entrypoint.sh

RUN mkdir -p /data/uploads && chown -R nextjs:nodejs /data

USER nextjs
EXPOSE 3000
VOLUME ["/data/uploads"]

ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
