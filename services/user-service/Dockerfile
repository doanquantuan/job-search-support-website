# ==========================================
# Multi-stage Dockerfile: User Service
# ==========================================
FROM node:22-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app

COPY shared/package*.json ./shared/
RUN npm ci --prefix shared

COPY services/user-service/package*.json ./services/user-service/
RUN cd services/user-service && npm ci

COPY shared/ ./shared/
COPY services/user-service/server.js services/user-service/prisma.config.ts ./services/user-service/
COPY services/user-service/src/ ./services/user-service/src/
COPY services/user-service/prisma/ ./services/user-service/prisma/
RUN cd services/user-service && npm run db:generate && npm prune --omit=dev

FROM node:22-alpine AS runner
# Runtime and migrations invoke node directly.
RUN rm -rf /usr/local/lib/node_modules /usr/local/share/.cache/yarn \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && rm -rf /opt/yarn-v*
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nodeapp

COPY --from=builder --chown=nodeapp:nodejs /app/shared ./shared
COPY --from=builder --chown=nodeapp:nodejs /app/services/user-service ./services/user-service

USER nodeapp
WORKDIR /app/services/user-service
EXPOSE 5002

HEALTHCHECK --interval=20s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5002/health || exit 1

CMD ["node", "server.js"]
