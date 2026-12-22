#!/bin/bash
# Runs on the VM as root. IMAGE, REGISTRY and PUBLIC_HOST are set above this
# line by the deploy workflow. Prints BLUEBACK_DEPLOY_OK only on full success.
set -euo pipefail
: "${IMAGE:?}" "${REGISTRY:?}" "${PUBLIC_HOST:?}"
cloud-init status --wait >/dev/null || true
root=/srv/blueback
mountpoint -q "$root" || { echo "Ledger disk is not mounted; stopping so nothing is written to the wrong disk"; exit 1; }
install -d -m 700 "$root/config"; install -d -m 700 -o 1000 -g 1000 "$root/data"
cd "$root/config"

# Admin keys are created here once and never leave this machine.
if [ ! -s app.env ]; then
  umask 077
  printf 'TENANT_SECRETS={"blueback":{"adminKey":"%s","oracleReadKey":"%s","oracleSigningKey":"%s"}}\n' \
    "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > app.env.new
  mv app.env.new app.env
fi
cat > Caddyfile <<'CADDY'
{$PUBLIC_HOST} {
	encode zstd gzip
	reverse_proxy app:3000
}
CADDY
cat > compose.yaml <<'COMPOSE'
name: blueback
services:
  app:
    image: ${IMAGE}
    env_file: [app.env]
    environment:
      TENANT_HOSTS: '{"${PUBLIC_HOST}":"blueback"}'
    volumes: ["../data:/data"]
    restart: unless-stopped
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    stop_grace_period: 20s
    logging: &log {driver: json-file, options: {max-size: 10m, max-file: "3"}}
  web:
    image: caddy:2
    environment: {PUBLIC_HOST: "${PUBLIC_HOST}"}
    ports: ["80:80", "443:443", "443:443/udp"]
    volumes: ["./Caddyfile:/etc/caddy/Caddyfile:ro", "caddy_data:/data", "caddy_config:/config"]
    restart: unless-stopped
    depends_on: [app]
    logging: *log
volumes: {caddy_data: {}, caddy_config: {}}
COMPOSE

# Sign in to the private registry as this VM; no stored password.
token=$(curl -fsS -H Metadata:true 'http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fmanagement.azure.com%2F' | jq -r .access_token)
printf 'grant_type=access_token&service=%s&access_token=%s' "$REGISTRY" "$token" \
  | curl -fsS --data @- "https://$REGISTRY/oauth2/exchange" | jq -r .refresh_token \
  | docker login "$REGISTRY" -u 00000000-0000-0000-0000-000000000000 --password-stdin >/dev/null 2>&1

previous=$(sed -n 's/^IMAGE=//p' .env 2>/dev/null || true)
start() { printf 'IMAGE=%s\nPUBLIC_HOST=%s\n' "$1" "$PUBLIC_HOST" > .env; docker compose up -d --quiet-pull --wait --wait-timeout 180; }
docker pull -q "$IMAGE" >/dev/null
# Back up before the new version touches the ledger, then every night.
if docker compose ps --status running --services 2>/dev/null | grep -qx app; then docker compose exec -T app node azure/backup.mjs; fi
if ! start "$IMAGE"; then
  docker compose logs --tail 20 app || true
  if [ -n "$previous" ] && [ "$previous" != "$IMAGE" ]; then echo "New version is unhealthy; returning to the last one"; start "$previous"; fi
  exit 1
fi
printf '17 9 * * * root cd %s/config && docker compose exec -T app node azure/backup.mjs >/var/log/blueback-backup.log 2>&1\n' "$root" > /etc/cron.d/blueback-backup
docker image prune -af >/dev/null
echo BLUEBACK_DEPLOY_OK
