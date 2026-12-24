# Pilot build. Pin the approved Node base by digest in your release pipeline.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY graphics ./graphics
RUN npm install --no-save three@0.170.0 esbuild@0.25.12
COPY public ./public
COPY axiom0-casino/floor ./axiom0-casino/floor
COPY axiom0-digital-twin ./axiom0-digital-twin
COPY blueback-casino/index.html ./blueback-casino/index.html
COPY orbital-slots/index.html ./orbital-slots/index.html
COPY deploy/build-casino.mjs ./deploy/build-casino.mjs
RUN node deploy/build-casino.mjs

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production MODE=DEMO_ONLY PORT=3000 DATA_DIR=/var/lib/blueback CASINO_ASSETS_DIR=/app/dist-casino
COPY --from=build /app/dist-casino ./dist-casino
COPY --chown=node:node package.json local.mjs ./
COPY --chown=node:node src ./src
COPY --chown=node:node aws/server.mjs ./aws/server.mjs
RUN mkdir -p /var/lib/blueback && chown node:node /var/lib/blueback
USER node
EXPOSE 3000
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD ["node","-e","fetch('http://localhost:3000/_ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","aws/server.mjs"]
