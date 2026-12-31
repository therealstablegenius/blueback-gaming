#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
cd "$HERE"
MODE="${1:-}"
if [[ "$MODE" != "" && "$MODE" != "--court-only" ]]; then echo "Usage: bash capstone.sh [--court-only]" >&2; exit 2; fi
mkdir -p logs/archive
if [[ -s logs/court_audit.ndjson ]]; then
  STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
  mv -- logs/court_audit.ndjson "logs/archive/court_audit_${STAMP}_$$.ndjson"
fi
: > logs/court_audit.ndjson
WORK="$(mktemp -d)"
COURT_PID=""
HAPTIC_PID=""
cleanup(){
  local status=$?
  trap - EXIT INT TERM
  for pid in "$COURT_PID" "$HAPTIC_PID"; do
    if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  done
  if [[ "$status" != 0 ]]; then
    for log in "$WORK"/*.log; do [[ -f "$log" ]] && tail -30 "$log" >&2 || true; done
  fi
  rm -rf -- "$WORK"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
echo '[1/5] Court audit log isolated; prior logs retained.'
echo '[2/5] Tests'
if [[ "$MODE" != "--court-only" ]]; then (cd "$ROOT" && npm test); fi
npm test
echo '[3/5] Seeded, fictional court demo'
COURT_AUDIT_FILE="$HERE/logs/court_audit.ndjson" npm run demo:court
echo '[4/5] NDJSON audit gate'
npm run audit:gate
echo '[5/5] Loopback JSON smoke test'
node --input-type=module - "$MODE" <<'NODE'
import net from 'node:net';
for (const port of process.argv[2]==='--court-only'?[8766]:[8766,8765]) {
 const s=net.createServer();
 await new Promise((ok,bad)=>{s.once('error',bad);s.listen(port,'127.0.0.1',ok);});
 await new Promise(ok=>s.close(ok));
}
NODE
if [[ "$MODE" != "--court-only" ]]; then
  HAPTIC="${HAPTIC_BRIDGE_PATH:-$ROOT/haptic_bridge.py}"
  if [[ ! -f "$HAPTIC" ]]; then
    echo "Haptic bridge source not available. Supply a local simulation-only HAPTIC_BRIDGE_PATH or run --court-only." >&2; exit 1
  fi
  "${PYTHON_BIN:-python3}" "$HAPTIC" >"$WORK/haptic.log" 2>&1 &
  HAPTIC_PID=$!
fi
COURT_AUDIT_FILE="$WORK/smoke.ndjson" node run_court_demo.mjs --serve >"$WORK/court.log" 2>&1 &
COURT_PID=$!
for attempt in 1 2 3 4 5; do
  kill -0 "$COURT_PID" 2>/dev/null || { echo 'Court server exited' >&2; exit 1; }
  if [[ -n "$HAPTIC_PID" ]]; then kill -0 "$HAPTIC_PID" 2>/dev/null || { echo 'Haptic server exited' >&2; exit 1; }; fi
  # Probe only loopback routes; the court ping does not mutate cases.
  if [[ "$MODE" == "--court-only" ]]; then
    if COURT_WS_URL=ws://127.0.0.1:8766/court node smoke_ws.mjs --court-only; then echo 'Court-only capstone passed. Haptics not verified.'; exit 0; fi
  elif COURT_WS_URL=ws://127.0.0.1:8766/court HAPTIC_WS_URL=ws://127.0.0.1:8765/haptics node smoke_ws.mjs; then
    echo 'Capstone transport and audit checks passed; no physical haptic device tested.'; exit 0
  fi
  sleep 1
done
exit 1
