# syntax=docker/dockerfile:1.6
# Build with the repository root as context and the shared workspace lockfile.
FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
COPY frontend-next/package.json ./frontend-next/
COPY mobile/package.json ./mobile/
RUN --mount=type=cache,target=/root/.npm npm ci --legacy-peer-deps --no-audit --no-fund

FROM dependencies AS build
WORKDIR /app
COPY frontend-next ./frontend-next
# NEXT_PUBLIC_* values are embedded into browser bundles and are never secrets.
# INTERNAL_API_URL and other server secrets are runtime environment only.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_REALTIME_URL
ARG NEXT_PUBLIC_SOCKET_IO_PATH=/backend/socket.io
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_REALTIME_URL=${NEXT_PUBLIC_REALTIME_URL}
ENV NEXT_PUBLIC_SOCKET_IO_PATH=${NEXT_PUBLIC_SOCKET_IO_PATH}
ENV NEXT_TELEMETRY_DISABLED=1
RUN test -n "$NEXT_PUBLIC_SITE_URL" && npm run build -w frontend-next

# Future size investigation: compare a compatible Alpine or smaller slim base
# only after native dependencies, security updates and production smoke tests
# are validated; the measured Bookworm runner remains unchanged for now.
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /app/frontend-next/.next/standalone ./
COPY --from=build --chown=node:node /app/frontend-next/.next/static ./frontend-next/.next/static
COPY --from=build --chown=node:node /app/frontend-next/public ./frontend-next/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "frontend-next/server.js"]
