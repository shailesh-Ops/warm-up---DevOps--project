FROM node:22-alpine AS runtime

WORKDIR /workspace

# Install only the API workspace's production dependencies from the monorepo lockfile.
COPY package.json package-lock.json ./
COPY package.json apps/api/package.json
COPY package.json apps/web/package.json
RUN npm ci --omit=dev 

COPY . ./apps/api
WORKDIR /workspace/apps/api

ENV NODE_ENV=production
ENV PORT=4000

USER node
EXPOSE 4000

HEALTHCHECK --interval=10s --timeout=4s --start-period=20s --retries=5 \
  CMD node scripts/healthcheck.js

CMD ["node", "src/server.js"]
