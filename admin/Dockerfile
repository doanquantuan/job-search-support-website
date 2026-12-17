# ==========================================
# Multi-stage Dockerfile: Admin Portal (SPA)
# ==========================================
FROM node:22-alpine AS builder
WORKDIR /app

COPY admin/package*.json ./
RUN npm ci

COPY admin/ ./
ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL:-/api/v1}

RUN npm run build

# ==========================================
# Production Web Server (Nginx Alpine)
# ==========================================
FROM nginx:alpine AS runner
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client \
    && sed -i -e '/^[[:space:]]*user[[:space:]]/d' \
        -e 's|^[[:space:]]*pid[[:space:]].*;|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf \
    && chown -R nginx:nginx /var/cache/nginx

COPY --from=builder /app/dist /usr/share/nginx/html
COPY admin/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

USER nginx

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
