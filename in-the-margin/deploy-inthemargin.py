"""Deploy In the Margin to its own Worker + custom domain.
Targeted: creates/updates only the 'in-the-margin' Worker and the
inthemargin.bluebackgaming.com custom domain. The live 'bluebackgaming'
casino Worker and all MX/DNS mail records are never touched.
"""
import sys, json, hashlib, base64, uuid, urllib.request, urllib.error, pathlib, mimetypes
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request
ACCT = "08a6539d9f96ae1c5bbf9873f716310b"
SCRIPT = "in-the-margin"
ZONE = "18eec726fc09cde92b409f4ccb9121e0"
HOSTNAME = "inthemargin.bluebackgaming.com"
BASE = f"https://api.cloudflare.com/client/v4/accounts/{ACCT}/workers/scripts/{SCRIPT}"
GAME = pathlib.Path.home() / "workspace/in-the-margin/game"

def call(method, url, body=None, headers=None, auth=True):
    r = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    if auth:
        add_surrogate_to_request(r, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    try:
        with urllib.request.urlopen(r, timeout=120) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()

files = sorted(p for p in GAME.rglob("*") if p.is_file())
assets = {}
manifest = {}
for p in files:
    rel = "/" + p.relative_to(GAME).as_posix()
    data = p.read_bytes()
    ext = p.name.rsplit(".", 1)[-1] if "." in p.name else ""
    h = hashlib.sha256((base64.b64encode(data).decode() + ext).encode()).hexdigest()[:32]
    assets[h] = (rel, data)
    manifest[rel] = {"hash": h, "size": len(data)}
print("files:", len(files), "total bytes:", sum(len(d) for _, d in assets.values()))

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

metadata = {"compatibility_date": "2025-09-01", "bindings": [],
            "assets": {"jwt": completion,
                       "config": {"html_handling": "auto-trailing-slash",
                                  "not_found_handling": "single-page-application"}}}
boundary = uuid.uuid4().hex
body = (f'--{boundary}\r\nContent-Disposition: form-data; name="metadata"\r\n'
        f'Content-Type: application/json\r\n\r\n'.encode()
        + json.dumps(metadata).encode() + b"\r\n"
        + f"--{boundary}--\r\n".encode())
s, body = call("PUT", BASE, body, {"Content-Type": f"multipart/form-data; boundary={boundary}"})
resp = json.loads(body); print("worker deploy", s, resp.get("success"))
assert resp.get("success"), body[:1000]

s, body = call("PUT",
               f"https://api.cloudflare.com/client/v4/accounts/{ACCT}/workers/domains",
               json.dumps({"environment": "production", "hostname": HOSTNAME,
                           "service": SCRIPT, "zone_id": ZONE}).encode(),
               {"Content-Type": "application/json"})
resp = json.loads(body); print("custom domain", s, resp.get("success"),
                               json.dumps(resp.get("errors"))[:300])
