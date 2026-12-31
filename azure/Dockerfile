# Full casino + 3D games + multiplayer. Build from the repo root:
#   docker build -f azure/Dockerfile -t blueback-gaming .
FROM rust:1-slim-bookworm AS chess
WORKDIR /engine
COPY engines/sovereign ./
RUN rustup target add wasm32-unknown-unknown && cargo build --release --target wasm32-unknown-unknown --lib

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json ./
# wrangler (Cloudflare's tool) is left out; nothing here needs it.
RUN npm pkg delete devDependencies.wrangler && npm install --no-audit --no-fund
COPY . .
COPY --from=chess /engine/target/wasm32-unknown-unknown/release/sovereign.wasm engines/sovereign/target/wasm32-unknown-unknown/release/sovereign.wasm
RUN node deploy/build-casino.mjs && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production MODE=DEMO_ONLY PORT=3000 DATA_DIR=/data CASINO_ASSETS_DIR=/app/dist-casino
COPY --from=build /app/dist-casino ./dist-casino
COPY --from=build /app/node_modules ./node_modules
COPY package.json local.mjs ./
COPY src ./src
COPY aws/server.mjs ./aws/server.mjs
COPY azure/server.mjs azure/realtime.mjs azure/backup.mjs azure/institute.mjs azure/traffic.mjs ./azure/
COPY institute/src ./institute/src
COPY institute/coursework ./institute/coursework
COPY institute/migrations ./institute/migrations
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD ["node","-e","fetch('http://127.0.0.1:3000/_ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","azure/server.mjs"]
