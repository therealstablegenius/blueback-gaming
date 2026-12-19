#!/usr/bin/env bash
# Blueback Gaming — Raspberry Pi 5 touchscreen kiosk.
#
# Turns a Pi 5 (4 or 8 GB, Raspberry Pi OS Bookworm with desktop) and a
# large HDMI + USB touchscreen into a full-screen Blueback cabinet that
# starts at boot and relaunches itself if the browser ever closes.
#
#   bash kiosk-pi5.sh                       # Grand Lobby (default)
#   bash kiosk-pi5.sh walk                  # 3D walkthrough
#   bash kiosk-pi5.sh cabinet               # AXIOM slot cabinet
#   bash kiosk-pi5.sh blackjack             # any table: blackjack, poker, craps, ...
#   bash kiosk-pi5.sh https://example/path  # any full URL
#   bash kiosk-pi5.sh --remove              # undo everything this script set up
#
# Run as the desktop user (not root); it uses sudo only for raspi-config.
# Play credits only. Nothing here touches money, wallets or the ledger.
# Not yet verified on physical Pi 5 hardware — check the 3D hall's frame
# rate on your monitor before putting a cabinet on the floor.
set -euo pipefail

SITE="${BLUEBACK_SITE:-https://bluebackgaming.com}"
TARGET="${1:-lobby}"
APP_DIR="$HOME/.local/share/blueback-kiosk"
LAUNCHER="$APP_DIR/launch.sh"
LABWC_AUTOSTART="$HOME/.config/labwc/autostart"
XDG_ENTRY="$HOME/.config/autostart/blueback-kiosk.desktop"
MARK="# blueback-kiosk"

if [[ "$(id -u)" -eq 0 ]]; then
  echo "Run this as your normal desktop user, not root." >&2; exit 1
fi

if [[ "$TARGET" == "--remove" ]]; then
  [[ -f "$LABWC_AUTOSTART" ]] && sed -i "/$MARK/d" "$LABWC_AUTOSTART"
  rm -f "$XDG_ENTRY"; rm -rf "$APP_DIR"
  pkill -f "blueback-kiosk/launch.sh" 2>/dev/null || true
  echo "Blueback kiosk removed. Screen blanking was left as it is (sudo raspi-config to change it)."
  exit 0
fi

case "$TARGET" in
  lobby)    URL="$SITE/" ;;
  walk)     URL="$SITE/casino-floor/#/walk" ;;
  floor)    URL="$SITE/casino-floor/" ;;
  cabinet)  URL="$SITE/cabinet?mode=classic" ;;
  http://*|https://*) URL="$TARGET" ;;
  blackjack|poker|baccarat|roulette|slots|solitaire|tunk|pitty-pat|craps|dominoes)
            URL="$SITE/room?game=$TARGET" ;;
  *) echo "Unknown target: $TARGET" >&2; exit 1 ;;
esac

if grep -q "Raspberry Pi 5" /proc/device-tree/model 2>/dev/null; then
  echo "Pi 5 detected: $(tr -d '\0' </proc/device-tree/model)"
else
  echo "Warning: this doesn't look like a Pi 5. The 3D walkthrough needs one." >&2
fi

# Chromium ships with Raspberry Pi OS desktop; install it if missing.
BROWSER="$(command -v chromium-browser || command -v chromium || true)"
if [[ -z "$BROWSER" ]]; then
  sudo apt-get update && sudo apt-get install -y chromium-browser || sudo apt-get install -y chromium
  BROWSER="$(command -v chromium-browser || command -v chromium)"
fi

# Keep the screen awake (raspi-config: 1 = disable blanking).
if command -v raspi-config >/dev/null; then sudo raspi-config nonint do_blanking 1 || true; fi

mkdir -p "$APP_DIR"
cat >"$LAUNCHER" <<EOF
#!/usr/bin/env bash
# Single instance; relaunch Chromium if it exits. Written by kiosk-pi5.sh.
exec 9>"$APP_DIR/lock"; flock -n 9 || exit 0
sleep 4  # let the desktop and network come up
PLATFORM=""; [[ -n "\${WAYLAND_DISPLAY:-}" ]] && PLATFORM="--ozone-platform=wayland"
while true; do
  "$BROWSER" --kiosk "$URL" \\
    --noerrdialogs --disable-infobars --no-first-run --disable-session-crashed-bubble \\
    --password-store=basic --touch-events=enabled --disable-pinch --overscroll-history-navigation=0 \\
    --autoplay-policy=no-user-gesture-required --check-for-update-interval=31536000 \\
    --user-data-dir="$APP_DIR/profile" \$PLATFORM
  sleep 3
done
EOF
chmod +x "$LAUNCHER"

# Autostart: labwc (Pi 5 default desktop) plus an XDG entry for X11/wayfire.
mkdir -p "$(dirname "$LABWC_AUTOSTART")" "$(dirname "$XDG_ENTRY")"
touch "$LABWC_AUTOSTART"; sed -i "/$MARK/d" "$LABWC_AUTOSTART"
echo "$LAUNCHER & $MARK" >>"$LABWC_AUTOSTART"
cat >"$XDG_ENTRY" <<EOF
[Desktop Entry]
Type=Application
Name=Blueback Gaming kiosk
Exec=$LAUNCHER
X-GNOME-Autostart-enabled=true
EOF

cat <<EOF

Blueback kiosk ready.
  Opens:   $URL
  Browser: $BROWSER
Reboot to start it (sudo reboot), or run: $LAUNCHER &
To leave kiosk mode: plug in a keyboard and press Alt+F4 (it relaunches after 3 s;
run "bash kiosk-pi5.sh --remove" to stop it for good).
First boot: tap the sound button once so Ezmerelda's voice can play.
EOF
