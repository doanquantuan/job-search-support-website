# ==========================================
# Multi-stage Dockerfile: API Gateway
# ==========================================
FROM node:22-alpine AS builder
WORKDIR /app

COPY gateway/package*.json ./gateway/
RUN npm ci --prefix gateway --omit=dev

COPY gateway/server.js ./gateway/
COPY gateway/src/ ./gateway/src/

# ==========================================
# Production Runtime Stage (Non-root user)
# ==========================================
FROM node:22-alpine AS runner
# Runtime and migrations invoke node directly.
RUN rm -rf /usr/local/lib/node_modules /usr/local/share/.cache/yarn \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && rm -rf /opt/yarn-v*
WORKDIR /app/gateway
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nodeapp

COPY --from=builder --chown=nodeapp:nodejs /app/gateway ./

USER nodeapp
EXPOSE 5000

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/health || exit 1

CMD ["node", "server.js"]
