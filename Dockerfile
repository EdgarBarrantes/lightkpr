# Static build served by nginx (poseidon, see olympus DEPLOY.md). Built on Edgar's machine by
# scripts/deploy.sh. A static page: everything happens in the visitor's browser.
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.20.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# The commit is shown in the downloadable copy; its build is reproducible from the same commit.
ARG COMMIT=dev
RUN VITE_COMMIT=$COMMIT pnpm build

FROM nginx:1.29-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/api/health >/dev/null || exit 1
