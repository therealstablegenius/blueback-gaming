#!/usr/bin/env bash
# Install on a Linux host that runs its own authorized AXIOM0 and Ollama services.
set -euo pipefail
if [[ ${EUID} -ne 0 ]]; then echo "Use sudo bash deploy/install-oracle.sh /secure/path/observer.env";exit 1;fi
if [[ $# -ne 1 || ! -f "$1" ]]; then echo "Provide a reviewed private observer environment file.";exit 1;fi
secretsfile="$1"
if [[ $(stat -c '%a' "$secretsfile") != "600" && $(stat -c '%a' "$secretsfile") != "400" ]]; then echo "Environment file must have mode 600 or 400.";exit 1;fi
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ -e /etc/blueback/observer.env ]]; then echo "Existing observer configuration found; refusing replacement.";exit 1;fi
command -v python3 >/dev/null;command -v systemctl >/dev/null
getent passwd blueback-oracle >/dev/null || useradd --system --user-group --home-dir /var/lib/blueback-oracle --shell /usr/sbin/nologin blueback-oracle
install -d -o root -g root -m 0755 /opt/blueback/oracle
install -d -o root -g root -m 0700 /etc/blueback
install -d -o blueback-oracle -g blueback-oracle -m 0700 /var/lib/blueback-oracle
install -o root -g root -m 0644 "$root/oracle/esmeralda.py" /opt/blueback/oracle/esmeralda.py
install -o root -g root -m 0600 "$secretsfile" /etc/blueback/observer.env
install -o root -g root -m 0644 "$root/deploy/blueback-oracle.service" /etc/systemd/system/blueback-oracle.service
systemctl daemon-reload
systemctl enable --now blueback-oracle.service
systemctl --no-pager status blueback-oracle.service
