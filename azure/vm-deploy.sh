#!/bin/bash
# Runs on the VM as root. The five settings are set above this line by the deploy
# workflow. Prints BLUEBACK_DEPLOY_OK for the casino and BLUEBACK_RADIO_OK for the
# station, so a radio problem never takes the casino down.
set -euo pipefail
: "${IMAGE:?}" "${RADIO_IMAGE:?}" "${STORAGE:?}" "${REGISTRY:?}" "${PUBLIC_HOST:?}"
cloud-init status --wait >/dev/null || true
root=/srv/blueback
mountpoint -q "$root" || { echo "Ledger disk is not mounted; stopping so nothing is written to the wrong disk"; exit 1; }
install -d -m 700 "$root/config"; install -d -m 700 -o 1000 -g 1000 "$root/data" "$root/radio-media" "$root/radio-state"
cd "$root/config"

# Admin keys are created here once and never leave this machine.
if [ ! -s app.env ]; then
  umask 077
  printf 'TENANT_SECRETS={"blueback":{"adminKey":"%s","oracleReadKey":"%s","oracleSigningKey":"%s"}}\n' \
    "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > app.env.new
  mv app.env.new app.env
fi
# Registrar sign-in for Blueback Institute, created once. Only its hash goes
# to the app; the token itself stays in registrar-token.txt (root only).
if [ ! -s institute.env ]; then
  umask 077; tok=$(openssl rand -hex 32)
  printf '%s\n' "$tok" > registrar-token.txt
  printf 'REGISTRAR_TOKEN_SHA256=%s\nLOANS_ENABLED=false\n' "$(printf '%s' "$tok" | sha256sum | cut -d' ' -f1)" > institute.env.new
  mv institute.env.new institute.env
fi
if [ ! -s radio.env ]; then
  umask 077; pw=$(openssl rand -hex 24)
  printf 'SOURCE_PASSWORD=%s\nADMIN_PASSWORD=%s\nBLUEBACK_ICECAST_URL=icecast://source:%s@icecast:8000/live.mp3\n' "$pw" "$(openssl rand -hex 24)" "$pw" > radio.env.new
  mv radio.env.new radio.env
fi
cat > Caddyfile <<'CADDY'
{$PUBLIC_HOST} {
	encode zstd gzip
	handle /radio/live.mp3 {
		uri strip_prefix /radio
		reverse_proxy icecast:8000 {
			flush_interval -1
		}
	}
	handle {
		reverse_proxy app:3000
	}
}
CADDY
cat > compose.yaml <<'COMPOSE'
name: blueback
services:
  app:
    image: ${IMAGE}
    env_file: [app.env, institute.env]
    environment:
      TENANT_HOSTS: '{"${PUBLIC_HOST}":"blueback"}'
      STORAGE_ACCOUNT: ${STORAGE}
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
  icecast: &radio
    image: ${RADIO_IMAGE}
    profiles: [radio]
    command: [sh, /opt/radio/icecast.sh]
    env_file: [radio.env]
    environment: {PUBLIC_HOST: "${PUBLIC_HOST}", MAX_LISTENERS: "100"}
    restart: unless-stopped
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    logging: *log
  autodj:
    <<: *radio
    command: [python, /opt/axiom0/integrations/blueback_radio/streamer.py]
    volumes: ["../radio-media:/media:ro", "../radio-state:/state"]
    depends_on: [icecast]
  music-sync:
    <<: *radio
    command: [python, /opt/radio/sync.py]
    env_file: []
    environment: {STORAGE_ACCOUNT: "${STORAGE}"}
    volumes: ["../radio-media:/media"]
volumes: {caddy_data: {}, caddy_config: {}}
COMPOSE

# Sign in to the private registry as this VM; no stored password.
token=$(curl -fsS -H Metadata:true 'http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fmanagement.azure.com%2F' | jq -r .access_token)
printf 'grant_type=access_token&service=%s&access_token=%s' "$REGISTRY" "$token" \
  | curl -fsS --data @- "https://$REGISTRY/oauth2/exchange" | jq -r .refresh_token \
  | docker login "$REGISTRY" -u 00000000-0000-0000-0000-000000000000 --password-stdin >/dev/null 2>&1

previous=$(sed -n 's/^IMAGE=//p' .env 2>/dev/null || true)
start() { printf 'IMAGE=%s\nPUBLIC_HOST=%s\nRADIO_IMAGE=%s\nSTORAGE=%s\n' "$1" "$PUBLIC_HOST" "$RADIO_IMAGE" "$STORAGE" > .env; docker compose up -d --quiet-pull --wait --wait-timeout 180; }
docker pull -q "$IMAGE" >/dev/null
# Back up before the new version touches the ledger, then every night.
if docker compose ps --status running --services 2>/dev/null | grep -qx app; then docker compose exec -T app node azure/backup.mjs; fi
if ! start "$IMAGE"; then
  docker compose logs --tail 20 app || true
  if [ -n "$previous" ] && [ "$previous" != "$IMAGE" ]; then echo "New version is unhealthy; returning to the last one"; start "$previous"; fi
  exit 1
fi
printf '17 9 * * * root cd %s/config && docker compose exec -T app node azure/backup.mjs >/var/log/blueback-backup.log 2>&1\n' "$root" > /etc/cron.d/blueback-backup
docker compose exec -T web caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || docker compose restart web
echo BLUEBACK_DEPLOY_OK

# The station is on the air only when real audio bytes arrive.
if docker compose --profile radio up -d --quiet-pull icecast autodj music-sync; then
  for _ in $(seq 20); do
    n=$(docker compose exec -T icecast sh -c 'timeout 5 python -c "import urllib.request as u;print(len(u.urlopen(\"http://127.0.0.1:8000/live.mp3\",timeout=4).read(20000)))"' 2>/dev/null || echo 0)
    if [ "${n:-0}" -ge 20000 ]; then echo BLUEBACK_RADIO_OK; break; fi; sleep 3
  done
fi
docker image prune -af >/dev/null
