"""Mirror the station's Azure Storage container into the AutoDJ's media folder.

Signs in as the VM itself, so there is no stored key. A failed listing changes
nothing, so the station keeps playing what it already has.
"""
import json, os, pathlib, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

FOLDERS = {"kc", "rotation", "shows", "ids"}
MEDIA = pathlib.Path(os.environ.get("BLUEBACK_MEDIA", "/media"))
IMDS = "http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fstorage.azure.com%2F"


def token():
    req = urllib.request.Request(IMDS, headers={"Metadata": "true"})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.load(r)["access_token"]


def blob_get(url, bearer):
    return urllib.request.urlopen(urllib.request.Request(url, headers={
        "Authorization": "Bearer " + bearer, "x-ms-version": "2021-12-02"}), timeout=60)


def safe(name):
    parts = name.split("/")
    return (len(parts) > 1 and parts[0] in FOLDERS and "\\" not in name and "\0" not in name
            and all(p not in ("", ".", "..") and not p.startswith(".") for p in parts))


def listing(base, bearer):
    found, marker = {}, ""
    while True:
        with blob_get(f"{base}?restype=container&comp=list&marker={urllib.parse.quote(marker)}", bearer) as r:
            root = ET.fromstring(r.read())
        for b in root.iter("Blob"):
            name = b.findtext("Name") or ""
            if safe(name):
                found[name] = (int(b.findtext("Properties/Content-Length") or 0), b.findtext("Properties/Etag") or "")
        marker = root.findtext("NextMarker") or ""
        if not marker:
            return found


def sync(base, bearer, media=MEDIA):
    remote, index = listing(base, bearer), media / ".index.json"
    try:
        known = json.loads(index.read_text())
    except (OSError, ValueError):
        known = {}
    done, changed = {}, 0
    for name, (size, etag) in remote.items():
        dest = media / name
        if known.get(name) != etag or not dest.is_file() or dest.stat().st_size != size:
            dest.parent.mkdir(parents=True, exist_ok=True)
            part = dest.with_name("." + dest.name + ".part")
            try:
                with blob_get(base + "/" + urllib.parse.quote(name), bearer) as r, open(part, "wb") as f:
                    while chunk := r.read(1 << 20):
                        f.write(chunk)
                if part.stat().st_size != size:
                    raise OSError("incomplete download")
                part.replace(dest)
                changed += 1
            except OSError as e:
                part.unlink(missing_ok=True)
                print("Skipped", name, e, file=sys.stderr)
                continue
        done[name] = etag
    for folder in FOLDERS:
        for p in (media / folder).rglob("*"):
            if p.is_file() and p.relative_to(media).as_posix() not in remote:
                p.unlink()
                changed += 1
    index.write_text(json.dumps(done))
    if changed:
        print(f"Music library updated: {len(done)} files")


if __name__ == "__main__":
    base = f"https://{os.environ['STORAGE_ACCOUNT']}.blob.core.windows.net/radio"
    while True:
        try:
            sync(base, token())
        except Exception as e:
            print("Sync failed, will retry:", e, file=sys.stderr)
        time.sleep(300)
