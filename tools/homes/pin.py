"""Put a home's pin exactly where it belongs, or undo that. The fix outlives every later market drop, and each change is logged.

  python pin.py real_estate.db LISTING_KEY 39.07677 -94.55227 --by "Howard"
  python pin.py real_estate.db LISTING_KEY --remove --by "Howard"

This runs on your computer only. The live site has no way to edit a pin, so there is no admin login there to steal.
"""
import argparse
import datetime
import json
import sys
from pathlib import Path

from ingest_bundle import KC, init_db

ap = argparse.ArgumentParser(description="Correct where a listing stands on the map.")
ap.add_argument("db", type=Path)
ap.add_argument("listing_key")
ap.add_argument("lat", type=float, nargs="?")
ap.add_argument("lng", type=float, nargs="?")
ap.add_argument("--by", required=True)
ap.add_argument("--remove", action="store_true")
a = ap.parse_args()
if not a.db.exists():
    sys.exit(f"[stop] No database at {a.db}")
if not a.by.strip():
    sys.exit("[stop] --by needs a name for the log")
if not a.remove and (a.lat is None or a.lng is None or not (KC["south"] <= a.lat < KC["north"] and KC["west"] <= a.lng < KC["east"])):
    sys.exit("[stop] Give a lat and lng inside the Kansas City map")
conn, now = init_db(a.db), datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
try:
    with conn:
        if not conn.execute("SELECT 1 FROM listings WHERE listing_key = ?", (a.listing_key,)).fetchone() and not a.remove:
            sys.exit(f"[stop] No listing {a.listing_key}")
        old = conn.execute("SELECT lat, lng FROM pins WHERE listing_key = ?", (a.listing_key,)).fetchone()
        if a.remove:
            if not old:
                sys.exit("[stop] That home has no corrected pin")
            conn.execute("DELETE FROM pins WHERE listing_key = ?", (a.listing_key,))
        else:
            conn.execute("INSERT OR REPLACE INTO pins VALUES (?, ?, ?, ?, ?)", (a.listing_key, a.lat, a.lng, a.by.strip(), now))
        action = "DELETE_PIN" if a.remove else "MOVE_PIN" if old else "CREATE_PIN"
        conn.execute("INSERT INTO audit_log (actor, action, target_id, before_json, after_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                     (a.by.strip(), action, a.listing_key, json.dumps(old) if old else None, None if a.remove else json.dumps([a.lat, a.lng]), now))
    (a.db.parent / "pins.json").write_text(json.dumps(conn.execute("SELECT * FROM pins").fetchall()), encoding="utf-8")  # for the worker: see README
    print(f"[ok] {action} {a.listing_key}. Run ingest_bundle.py again to update the map feed.")
finally:
    conn.close()
