"""Deploy AXIOM0 Casino floor to bluebackgaming.com (Worker static assets).
Targeted: creates/updates only the 'bluebackgaming' Worker + custom
domain. Email Routing MX/SPF/DKIM records are never touched.
"""
import sys, json, hashlib, base64, uuid, urllib.request, urllib.error, pathlib, mimetypes
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request
ACCT = "08a6539d9f96ae1c5bbf9873f716310b"
SCRIPT = "bluebackgaming"
ZONE = "18eec726fc09cde92b409f4ccb9121e0"
BASE = f"https://api.cloudflare.com/client/v4/accounts/{ACCT}/workers/scripts/{SCRIPT}"
FLOOR = pathlib.Path.home() / "workspace/axiom0-casino/floor"
FILES = ["index.html", "floor.css", "floor.js", "engine.js", "crypto-lite.js",
         "tv.js", "rooms.js", "rack.js", "walk.js", "dealer-portrait.js", "ezmerelda-portrait.js",
         "opening.js", "dominoes.js", "ezmerelda-voice.js", "ez-checkin.js", "ez-checkin.css", "hrm-opening.mp4", "hrm-seal-poster.jpg"]

def call(method, url, body=None, headers=None, auth=True):
    r = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    if auth:
        add_surrogate_to_request(r, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    try:
        with urllib.request.urlopen(r, timeout=120) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()

assets = {}
manifest = {}
for name in FILES:
    data = (FLOOR / name).read_bytes()
    ext = name.rsplit(".", 1)[-1]
    h = hashlib.sha256((base64.b64encode(data).decode() + ext).encode()).hexdigest()[:32]
    assets[h] = (name, data)
    manifest["/" + name] = {"hash": h, "size": len(data)}

s, body = call("POST", BASE + "/assets-upload-session",
               json.dumps({"manifest": manifest}).encode(),
               {"Content-Type": "application/json"})
resp = json.loads(body); assert resp.get("success"), body[:500]
jwt = resp["result"]["jwt"]
completion = jwt
for bucket in resp["result"].get("buckets") or []:
    boundary = uuid.uuid4().hex; chunks = []
    for hh in bucket:
        name, data = assets[hh]
        ctype = mimetypes.guess_type(name)[0] or "application/octet-stream"
        chunks.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{hh}"; filename="{hh}"\r\n'
            f'Content-Type: {ctype}\r\n\r\n'.encode()
            + base64.b64encode(data) + b"\r\n")
    chunks.append(f"--{boundary}--\r\n".encode())
    s, body = call("POST",
                   f"https://api.cloudflare.com/client/v4/accounts/{ACCT}/workers/assets/upload?base64=true",
                   b"".join(chunks),
                   {"Content-Type": f"multipart/form-data; boundary={boundary}",
                    "Authorization": f"Bearer {jwt}"}, auth=False)
    resp = json.loads(body); assert resp.get("success"), body[:500]
    if resp["result"].get("jwt"):
        completion = resp["result"]["jwt"]

# Worker wrapper (worker.js) runs first so HTML can ship no-store:
# Howard's iPhone showed "no changes" from stale cache despite live
# bytes being current. Versioned assets (?v=...) cache hard safely.
worker_code = (pathlib.Path.home() / "workspace/axiom0-casino/worker.js").read_bytes()
metadata = {"compatibility_date": "2025-09-01",
            "main_module": "worker.js",
            "bindings": [{"type": "assets", "name": "ASSETS"}],
            "assets": {"jwt": completion,
                       "config": {"html_handling": "auto-trailing-slash",
                                  "not_found_handling": "single-page-application",
                                  "run_worker_first": True}}}
boundary = uuid.uuid4().hex
body = (f'--{boundary}\r\nContent-Disposition: form-data; name="metadata"\r\n'
        f'Content-Type: application/json\r\n\r\n'.encode()
        + json.dumps(metadata).encode() + b"\r\n"
        + f'--{boundary}\r\nContent-Disposition: form-data; name="worker.js"; filename="worker.js"\r\n'
          f'Content-Type: application/javascript+module\r\n\r\n'.encode()
        + worker_code + b"\r\n"
        + f"--{boundary}--\r\n".encode())
s, body = call("PUT", BASE, body, {"Content-Type": f"multipart/form-data; boundary={boundary}"})
resp = json.loads(body); print("worker deploy", s, resp.get("success"))
assert resp.get("success"), body[:1000]

# Custom domain (managed DNS record; MX untouched)
s, body = call("PUT",
               f"https://api.cloudflare.com/client/v4/accounts/{ACCT}/workers/domains",
               json.dumps({"environment": "production", "hostname": "bluebackgaming.com",
                           "service": SCRIPT, "zone_id": ZONE}).encode(),
               {"Content-Type": "application/json"})
resp = json.loads(body); print("custom domain", s, resp.get("success"),
                               json.dumps(resp.get("errors"))[:300])
