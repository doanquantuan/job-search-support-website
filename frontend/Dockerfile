# ==========================================
# Multi-stage Dockerfile: Frontend (Client SPA)
# ==========================================
FROM node:22-alpine AS builder
WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
ARG VITE_API_URL
ARG VITE_SOCKET_URL
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_API_URL=${VITE_API_URL:-/api/v1}
ENV VITE_SOCKET_URL=${VITE_SOCKET_URL:-/}
ENV VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}

RUN npm run build

# ==========================================
# Production Web Server (Nginx Alpine)
# ==========================================
FROM nginx:alpine AS runner
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client

COPY --from=builder /app/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=0755 frontend/docker-entrypoint.d/40-google-client-config.sh /docker-entrypoint.d/40-google-client-config.sh

EXPOSE 80

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
