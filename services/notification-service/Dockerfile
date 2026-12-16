# ==========================================
# Multi-stage Dockerfile: Notification Service
# ==========================================
FROM node:22-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app

COPY shared/package*.json ./shared/
RUN npm ci --prefix shared

COPY services/notification-service/package*.json ./services/notification-service/
RUN cd services/notification-service && npm ci

COPY shared/ ./shared/
COPY services/notification-service/server.js services/notification-service/prisma.config.ts ./services/notification-service/
COPY services/notification-service/src/ ./services/notification-service/src/
COPY services/notification-service/prisma/ ./services/notification-service/prisma/
RUN cd services/notification-service && npm run db:generate && npm prune --omit=dev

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
COPY --from=builder --chown=nodeapp:nodejs /app/services/notification-service ./services/notification-service

USER nodeapp
WORKDIR /app/services/notification-service
EXPOSE 5007

HEALTHCHECK --interval=20s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5007/health || exit 1

CMD ["node", "server.js"]
