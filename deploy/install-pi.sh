#!/usr/bin/env bash
# Run deliberately on Raspberry Pi OS Lite, not on the cloud monitoring host.
set -euo pipefail
if [[ ${EUID} -ne 0 ]]; then echo "Use sudo bash deploy/install-pi.sh https://YOUR-WORKER";exit 1;fi
if [[ $# -ne 1 || ! "$1" =~ ^https:// ]]; then echo "Usage: sudo bash deploy/install-pi.sh https://YOUR-WORKER";exit 1;fi
origin="$1"
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
command -v python3 >/dev/null
command -v systemctl >/dev/null
if [[ -e /var/lib/blueback/node.json ]]; then echo "Existing node config found. Preserve its identity; upgrade agent manually after review.";exit 1;fi
getent passwd blueback >/dev/null || useradd --system --user-group --home-dir /var/lib/blueback --shell /usr/sbin/nologin blueback
install -d -o root -g root -m 0755 /opt/blueback/pi
install -d -o blueback -g blueback -m 0700 /var/lib/blueback
install -o root -g root -m 0644 "$root/pi/agent.py" /opt/blueback/pi/agent.py
runuser -u blueback -- python3 /opt/blueback/pi/agent.py --config /var/lib/blueback/node.json --pair "$origin"
runuser -u blueback -- python3 /opt/blueback/pi/agent.py --config /var/lib/blueback/node.json --once
install -o root -g root -m 0644 "$root/pi/blueback-node.service" /etc/systemd/system/blueback-node.service
systemctl daemon-reload
systemctl enable --now blueback-node.service
systemctl --no-pager status blueback-node.service
