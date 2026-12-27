"""The homes worker: runs every hour on GitHub (.github/workflows/homes-worker.yml) and keeps homes for sale right without anyone watching.

Each run
  1. refreshes schools, hospitals and groceries once a month (places.py)
  2. fetches the market drop, and stops there if it is the same file as last time
  3. runs ingest_bundle.py: checksums, skipped rows, flood zones, records, photos, tours, distances
  4. uploads new photos first, then the list, so a home never appears before its pictures
What keeps it safe
  - a broken, unlicensed or half-empty drop is refused, and yesterday's good list stays up
  - the list expires by itself three days after the last good drop, so if the source dies, homes that may have sold come down
  - this repository and its logs are public: no address, link or key is ever printed
  - it alerts once per problem, not every hour. GitHub emails the owner when a run fails.
"""
import collections
import datetime
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import places as places_source
from ingest_bundle import init_db

HERE = Path(__file__).parent
FEED_TTL, PHOTO_TTL, PHOTO_FRESH_DAYS, PLACES_DAYS, QUIET_HOURS, BIGGEST = 3 * 86400, 30 * 86400, 20, 30, 48, 2_000_000_000


class Store:
    """The HOMES key-value store at Cloudflare. The site can read only `feed` and `photo:` keys; everything else here is private to this worker."""

    def __init__(self, token, namespace, account=None):
        self.token, self.namespace = token, namespace
        self.account = account or self.only_account()

    def call(self, path, method="GET", data=None, kind="application/json"):
        req = urllib.request.Request("https://api.cloudflare.com/client/v4" + path, data=data, method=method, headers={"Authorization": "Bearer " + self.token, "Content-Type": kind})
        with urllib.request.urlopen(req, timeout=180) as r:
            return r.read()

    def only_account(self):
        found = json.loads(self.call("/accounts"))["result"]
        if len(found) != 1:
            raise Problem("Set the CLOUDFLARE_ACCOUNT_ID variable: this key can see more than one account")
        return found[0]["id"]

    def path(self, tail):
        return f"/accounts/{self.account}/storage/kv/namespaces/{self.namespace}/{tail}"

    def get(self, key):
        try:
            return self.call(self.path("values/" + urllib.parse.quote(key, safe=""))).decode()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            raise

    def put(self, key, value, ttl=None):
        self.call(self.path("values/" + urllib.parse.quote(key, safe="")) + (f"?expiration_ttl={ttl}" if ttl else ""), "PUT", value.encode(), "text/plain")

    def bulk(self, path):
        answer = json.loads(self.call(self.path("bulk"), "PUT", Path(path).read_bytes()))
        if not answer.get("success") or (answer.get("result") or {}).get("unsuccessful_keys"):
            raise Problem("Some photos did not upload, so the list was not changed")


class Problem(Exception):
    """Something a person should look at. The words must hold nothing private: they are printed in a public log."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """A key goes only to the address it was given for."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith("https://"):
            raise Problem("The market drop link leads somewhere that is not https")
        new = super().redirect_request(req, fp, code, msg, headers, newurl)
        if new and urllib.parse.urlsplit(newurl).hostname != urllib.parse.urlsplit(req.full_url).hostname:
            new.headers.pop("Authorization", None)
            new.unredirected_hdrs.pop("Authorization", None)
        return new


def download(url, token, path):
    if not url.startswith("https://"):
        raise Problem("MARKET_DROP_URL must start with https://")
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + token} if token else {})
    size, digest = 0, hashlib.sha256()
    try:
        with urllib.request.build_opener(NoRedirect).open(req, timeout=120) as r, open(path, "wb") as f:
            while block := r.read(1 << 20):
                size += len(block)
                if size > BIGGEST:
                    raise Problem("The market drop is over 2 GB")
                digest.update(block)
                f.write(block)
    except OSError as e:
        raise Problem(f"The market drop could not be fetched ({type(e).__name__} {getattr(e, 'code', '')})".replace(" )", ")")) from None
    return digest.hexdigest()


def ingest(zip_path, work, market="kc"):
    """Runs the importer and repeats only counts from what it said, never an address."""
    r = subprocess.run([sys.executable, "-B", str(HERE / "ingest_bundle.py"), str(zip_path), str(work / "real_estate.db"), str(work / "for_sale_3d.geojson"), "--feed", str(work / "homes.json"), "--market", market],
                       capture_output=True, text=True, timeout=3000)
    why = collections.Counter(re.sub(r"\s*\(.*$", "", m) for m in re.findall(r"^\[skip\] line \d+: (.*)$", r.stdout, re.M))
    for reason, n in why.most_common():
        print(f"[info] {n} rows skipped: {reason}")
    if r.returncode:
        known = [w for w in ("No feed written", "Checksum mismatch", "missing from zip", "listings.csv is required", "no usable rows", "Install Pillow") if w in r.stderr]
        raise Problem("The importer refused the market drop: " + (known[0] if known else "run it by hand to see why"))
    return json.loads((work / "homes.json").read_text(encoding="utf-8"))


def run(store, url, token="", force=False, now=None, fetch=download, ask=None, say=print, market="kc"):
    if market not in ("kc", "stl"):
        raise Problem("Unknown market")
    if market == "stl" and not url:
        say("[wait] No approved St. Louis source configured.")
        return "no source"
    ask = ask or (lambda kind: places_source.fetch(kind, market=market))
    def key(name):
        return name if market == "kc" else ("feed:stl" if name == "feed" else name.replace("private:", "private:stl:", 1))
    now = now or datetime.datetime.now(datetime.timezone.utc)
    day = now.date().toordinal()
    state = json.loads(store.get(key("private:state")) or "{}")

    def save(**more):
        state.update(more)
        store.put(key("private:state"), json.dumps(state))

    def alert(key, words):
        """The first time, a failed run. After that the same problem is only noted."""
        if state.get("alerted") == key:
            say("[wait] Still the same: " + words)
            return "waiting"
        save(alerted=key)
        raise Problem(words)

    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        saved = store.get(key("private:places"))
        if not saved or day - state.get("places_day", 0) >= PLACES_DAYS:
            try:
                got = {k: ask(k) for k in places_source.SOURCES}
                if min(map(len, got.values())) < 5:
                    raise ValueError("too few")
                saved = json.dumps({"made": now.date().isoformat(), "places": [p for v in got.values() for p in v]})
                store.put(key("private:places"), saved)
                save(places_day=day)
                say("[ok] Refreshed " + ", ".join(f"{len(v)} {k}" for k, v in got.items()))
            except Exception as e:  # the last good copy still works; try again next hour
                say(f"[info] Schools, hospitals and groceries did not refresh ({type(e).__name__}).")
        if saved:
            (work / "places.json").write_text(saved, encoding="utf-8")
        if not url:
            say("[wait] No MARKET_DROP_URL secret yet, so there are no homes to load.")
            return "no source"

        sha = fetch(url, token, work / "market_drop.zip")
        if sha == state.get("sha") and not force:
            hours = (now.timestamp() - state["at"]) / 3600
            if hours > QUIET_HOURS:
                return alert("stale " + sha, f"The market drop has not changed in {int(hours)} hours. Homes come off the map 72 hours after the last new one.")
            say(f"[ok] Nothing new. {state['homes']} homes are up.")
            return "same"
        if sha == state.get("refused") and not force:
            say("[wait] This drop was already refused. Waiting for a new one.")
            return "waiting"
        try:
            pins = json.loads(store.get(key("private:pins")) or "[]")
            conn = init_db(work / "real_estate.db")
            with conn:
                conn.executemany("INSERT OR REPLACE INTO pins VALUES (?, ?, ?, ?, ?)", pins)
            conn.close()
            feed = ingest(work / "market_drop.zip", work, market)
            if market == "stl" and feed.get("sample") is True:
                raise Problem("A sample feed cannot be published to the St. Louis market")
            homes = len(feed["homes"])
            if homes < state.get("homes", 0) / 2 and not force:
                raise Problem(f"The new drop has {homes} homes and the last had {state['homes']}. It was refused in case it is incomplete. If it is right, run this worker by hand with force on.")
        except Problem:
            save(refused=sha)
            raise
        sent = {k: v for k, v in json.loads(store.get(key("private:photos")) or "{}").items() if day - v < PHOTO_FRESH_DAYS}
        fresh = 0
        for f in sorted(work.glob("homes-photos-*.json")):
            new = [p for p in json.loads(f.read_text(encoding="utf-8")) if p["key"] not in sent]
            if new:
                f.write_text(json.dumps(new), encoding="utf-8")
                store.bulk(f)
                sent.update((p["key"], day) for p in new)
                fresh += len(new)
        if fresh:
            store.put(key("private:photos"), json.dumps(sent))
        store.put(key("feed"), json.dumps(feed, separators=(",", ":")), FEED_TTL)
        save(sha=sha, homes=homes, at=now.timestamp(), alerted=None, refused=None)
        say(f"[done] {homes} homes are up, {fresh} new photos.")
        return "updated"


def main():
    env = os.environ.get
    if not env("HOMES_KV_ID"):
        print("[wait] No HOMES_KV_ID variable yet. The homes worker is standing by.")
        return
    try:
        store = Store(env("CLOUDFLARE_API_TOKEN", ""), env("HOMES_KV_ID"), env("CLOUDFLARE_ACCOUNT_ID"))
        errors = []
        for market, prefix in (("kc", ""), ("stl", "STL_")):
            if market == "stl" and env("STL_MARKET_DISPLAY_APPROVED") != "true":
                print("[wait] St. Louis MLS is disabled until the broker approves display on this 3D map.")
                continue
            try:
                run(store, env(prefix + "MARKET_DROP_URL", ""), env(prefix + "MARKET_DROP_TOKEN", ""), env("FORCE") == "true" and market == "kc", market=market)
            except Problem as e:
                errors.append(market + ": " + str(e))
            except Exception as e:
                errors.append(market + ": worker failed (" + type(e).__name__ + ")")
        if errors:
            raise Problem("; ".join(errors))
    except Problem as e:
        sys.exit(f"::error::{e}")
    except urllib.error.HTTPError as e:
        sys.exit(f"::error::Cloudflare answered {e.code}. Check that the API token can edit Workers KV Storage.")
    except Exception as e:
        sys.exit(f"::error::The homes worker stopped ({type(e).__name__}). The last good list is still up.")


if __name__ == "__main__":
    main()
