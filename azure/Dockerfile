# Pin both base images by digest in the release pipeline.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY graphics ./graphics
COPY public ./public
COPY axiom0-casino/floor ./axiom0-casino/floor
COPY blueback-casino/index.html ./blueback-casino/index.html
COPY orbital-slots/index.html ./orbital-slots/index.html
COPY deploy ./deploy
RUN node deploy/build-casino.mjs && npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production MODE=DEMO_ONLY PORT=3000 DATA_DIR=/var/lib/blueback CASINO_ASSETS_DIR=/app/dist-casino
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist-casino ./dist-casino
COPY package.json local.mjs ./
COPY src ./src
COPY aws/server.mjs ./aws/server.mjs
COPY azure/server.mjs azure/sockets.mjs ./azure/
RUN mkdir -p /var/lib/blueback && chown node:node /var/lib/blueback
USER node
EXPOSE 3000
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD ["node","-e","fetch('http://localhost:3000/_ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","azure/server.mjs"]
