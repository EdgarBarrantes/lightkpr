# Static build served by nginx (poseidon, see olympus DEPLOY.md). Built on Edgar's machine by
# scripts/deploy.sh. Without VITE_SUPABASE_* the site runs in its free, browser-only mode.
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.20.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG VITE_SITE_URL=https://lightkpr.com
ENV VITE_SITE_URL=$VITE_SITE_URL VITE_APP_URL=$VITE_SITE_URL
RUN pnpm exec vite build

FROM nginx:1.29-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/api/health >/dev/null || exit 1
