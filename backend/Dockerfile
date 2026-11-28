# syntax=docker/dockerfile:1

# ---- Build : dépendances complètes, client Prisma, compilation TypeScript ----
FROM node:22-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# `postinstall` lance `prisma generate` (client dans src/generated/prisma).
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- Runtime : dépendances de production + code compilé uniquement ----
FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
# Pas de postinstall (prisma est une devDependency) : le client généré est déjà dans dist/.
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY --from=build /app/dist ./dist

USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
