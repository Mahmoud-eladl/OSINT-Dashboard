FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/database/package.json ./packages/database/
COPY packages/collector-sdk/package.json ./packages/collector-sdk/
COPY apps/api/package.json ./apps/api/

RUN pnpm install --frozen-lockfile=false

COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm --filter @osint/database db:generate
RUN pnpm --filter @osint/api build

EXPOSE 4000
CMD ["node", "apps/api/dist/main.js"]
