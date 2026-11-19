# syntax=docker/dockerfile:1.7

# ── deps: install once, reuse for both stages ──────────────────────────────
FROM node:26-bookworm-slim AS deps
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# ── frontend build (VITE_API_URL is baked in at build time) ────────────────
FROM deps AS frontend-build
ARG VITE_API_URL=http://localhost:3001
ENV VITE_API_URL=${VITE_API_URL}
COPY frontend ./frontend
RUN npm run build

# ── frontend: static files behind unprivileged nginx (port 8080) ───────────
FROM nginxinc/nginx-unprivileged:1.27-alpine AS frontend
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

# ── backend: API + scanner (port 3001) ─────────────────────────────────────
FROM node:26-bookworm-slim AS backend
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001 \
    LOG_FORMAT=json

# git: required to clone repositories for scanning. tini: correct signal handling / zombie reaping. curl: Bearer CLI setup.
RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates tini curl tar \
 && curl -sfL https://raw.githubusercontent.com/Bearer/bearer/main/contrib/install.sh | sh -s -- -b /usr/local/bin \
 && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY backend ./backend
# The API imports the AI router from devops/ai-services
COPY devops/ai-services ./devops/ai-services

# Writable runtime dirs for the non-root user
RUN mkdir -p /app/scans /app/backups /app/logs && chown -R node:node /app/scans /app/backups /app/logs
VOLUME ["/app/backups"]

USER node
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "--import", "tsx", "backend/index.ts"]
