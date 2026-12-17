# Imagen del backend: Node 22 en Alpine. Incluye la CLI de Prisma para correr `prisma migrate deploy` en el contenedor.
FROM node:22-alpine
# Prisma necesita OpenSSL en Alpine.
RUN apk add --no-cache openssl
WORKDIR /app

# El postinstall (scripts/generate.js) necesita el esquema y el script antes de `npm ci`.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
COPY scripts ./scripts
RUN npm ci --no-audit --no-fund && npm cache clean --force

COPY --chown=node:node . .
ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["node", "server.js"]
