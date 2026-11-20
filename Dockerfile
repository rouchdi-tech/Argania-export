# syntax=docker/dockerfile:1
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bunx vite build && bun scripts/postbuild.mjs

FROM node:20-bookworm-slim AS runtime
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/wrangler.jsonc ./wrangler.jsonc
COPY --from=build /app/package.json ./package.json
EXPOSE 8080
CMD ["node", "node_modules/wrangler/bin/wrangler.js", "dev", "dist/creative_agency/index.js", "--config", "wrangler.jsonc", "--assets", "dist/client", "--no-bundle", "--local", "--ip", "0.0.0.0", "--port", "8080", "--show-interactive-dev-session=false", "--log-level", "warn"]
