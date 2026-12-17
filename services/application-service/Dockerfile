# ==========================================
# Multi-stage Dockerfile: Application Service
# ==========================================
FROM node:22-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app

COPY shared/package*.json ./shared/
RUN npm ci --prefix shared

COPY services/application-service/package*.json ./services/application-service/
RUN cd services/application-service && npm ci

COPY shared/ ./shared/
COPY services/application-service/server.js services/application-service/prisma.config.ts ./services/application-service/
COPY services/application-service/src/ ./services/application-service/src/
COPY services/application-service/prisma/ ./services/application-service/prisma/
RUN cd services/application-service && npm run db:generate && npm prune --omit=dev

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
COPY --from=builder --chown=nodeapp:nodejs /app/services/application-service ./services/application-service

USER nodeapp
WORKDIR /app/services/application-service
EXPOSE 5005

HEALTHCHECK --interval=20s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5005/health || exit 1

CMD ["node", "server.js"]
