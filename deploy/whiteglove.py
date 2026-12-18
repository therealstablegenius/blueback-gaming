#!/usr/bin/env python3
"""Blueback demo deployment helper. No deploy or live money action by default."""
import argparse, json, os, pathlib, re, secrets, shutil, subprocess, sys
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import urlsplit
ROOT=pathlib.Path(__file__).resolve().parent.parent
DEFAULT=pathlib.Path.home()/".config"/"blueback"/"worker-secrets.json"
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
NET=build_opener(NoRedirect())
def run(args): subprocess.run(args,cwd=ROOT,check=True)
def private_json(path,data):
    path=path.expanduser().resolve();path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    with os.fdopen(fd,"w") as f:json.dump(data,f,indent=2);f.write("\n");f.flush();os.fsync(f.fileno())
    return path
def secret_file(path):
    path=path.expanduser().resolve()
    if os.name!="nt" and path.stat().st_mode&0o077:raise ValueError("Secret file must be owner-only (chmod 600)")
    d=json.loads(path.read_text())
    required={"ADMIN_API_KEY","ORACLE_READ_KEY","ORACLE_SIGNING_KEY"}
    if not required.issubset(d) or set(d)-required-{"ORACLE_PEER_WALLET_ADDRESS"}:raise ValueError("Invalid secret names")
    keys=[d[k] for k in required]
    if not all(isinstance(k,str) and 32<=len(k)<=512 and "\n" not in k and "\r" not in k for k in keys) or len(set(keys))!=3:raise ValueError("Distinct strong secrets required")
    if "ORACLE_PEER_WALLET_ADDRESS" in d and (not re.fullmatch(r"0x[0-9a-fA-F]{40}",d["ORACLE_PEER_WALLET_ADDRESS"]) or int(d["ORACLE_PEER_WALLET_ADDRESS"],16)==0):raise ValueError("Invalid Peer wallet reference")
    return path,d
def preflight():
    for tool in ("node","npm"):
        if not shutil.which(tool):raise RuntimeError("Missing "+tool)
    major=int(subprocess.check_output(["node","-p","process.versions.node.split('.')[0]"],text=True))
    if major<24:raise RuntimeError("Node.js 24 or newer required")
    run(["npm","test"])
    for p in (ROOT/"pi/agent.py",ROOT/"oracle/esmeralda.py",pathlib.Path(__file__)):
        compile(p.read_text(),str(p),"exec")
    for path in (ROOT/"public").glob("*.js"):run(["node","--check",str(path)])
    print("PASS: local backend, Peer mocks, Python and browser-script syntax. No external deployment.")
def trusted_origin(value):
    u=urlsplit(value)
    if not u.hostname or u.username or u.password or u.query or u.fragment or u.path not in ("","/") or (u.scheme!="https" and not(u.scheme=="http" and u.hostname in ("localhost","127.0.0.1"))):raise ValueError("Enter your exact HTTPS Worker origin")
    return value.rstrip("/")
def read(origin,path,key=None,expect_json=True):
    headers={"Cache-Control":"no-store"}
    if key:headers["X-Admin-Key"]=key
    with NET.open(Request(origin+path,headers=headers),timeout=20) as r:
        b=r.read(1_048_577)
        if len(b)>1_048_576:raise ValueError("Oversized response")
        return json.loads(b) if expect_json else b
def verify(origin,d):
    origin=trusted_origin(origin)
    health=read(origin,"/health")
    if health.get("mode")!="DEMO_ONLY" or health.get("ok") is not True:raise ValueError("Unexpected deployment mode")
    for route,text in [("/","BLUEBACK"),("/cabinet","AXIOM VLT"),("/room","Take a seat"),("/admin","Machine administration"),("/pair","Pair this cabinet"),("/display","ORACLE PROGRESSIVE")]:
        if text.encode() not in read(origin,route,expect_json=False):raise ValueError("Unexpected page "+route)
    status=read(origin,"/api/admin/status",d["ADMIN_API_KEY"])
    if status.get("mode")!="DEMO_ONLY" or status.get("auditPassed") is not True or not status["oracle"]["readFeedConfigured"]:raise ValueError("Ledger/Oracle configuration needs review")
    fleet=read(origin,"/api/admin/fleet",d["ADMIN_API_KEY"])
    print(json.dumps({"mode":"DEMO_ONLY","health":"PASS","audit":"PASS","release":fleet["release"],"nodes":fleet["totals"]["enrolled"],"oracleFeedConfigured":True,"walletReferenceConfigured":status["oracle"]["peerWalletConfigured"],"walletVerified":False},indent=2))
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--secrets",type=pathlib.Path,default=DEFAULT)
    sp=p.add_subparsers(dest="cmd",required=True)
    sp.add_parser("preflight")
    b=sp.add_parser("bootstrap");b.add_argument("--peer-wallet-reference",action="store_true",help="Prompt privately for optional public wallet reference")
    deploy=sp.add_parser("deploy");deploy.add_argument("--confirm-demo-deploy",action="store_true",required=True)
    v=sp.add_parser("verify");v.add_argument("origin")
    args=p.parse_args()
    if args.cmd=="preflight":preflight();return
    if args.cmd=="bootstrap":
        d={k:secrets.token_hex(32) for k in ("ADMIN_API_KEY","ORACLE_READ_KEY","ORACLE_SIGNING_KEY")}
        if args.peer_wallet_reference:
            import getpass
            wallet=getpass.getpass("Optional public Peer wallet reference (not a private key): ").strip()
            if not re.fullmatch(r"0x[0-9a-fA-F]{40}",wallet) or int(wallet,16)==0:raise ValueError("Invalid wallet address")
            d["ORACLE_PEER_WALLET_ADDRESS"]=wallet
        print("Created owner-only secret file:",private_json(args.secrets,d))
        print("Back it up securely; never place it in a public repository. Use existing secrets for upgrades.")
        return
    path,d=secret_file(args.secrets)
    if args.cmd=="verify":verify(args.origin,d);return
    preflight()
    if (ROOT/"package-lock.json").exists():run(["npm","ci"])
    else:run(["npm","install"])
    wrangler=str(ROOT/"node_modules/.bin/wrangler")
    if not pathlib.Path(wrangler).exists():raise RuntimeError("Wrangler unavailable; run npm install")
    run([wrangler,"whoami"])
    run([wrangler,"deploy","--dry-run","--secrets-file",str(path)])
    if input("Deploy this DEMO_ONLY Worker on the authenticated Cloudflare account? Type DEPLOY DEMO: ")!="DEPLOY DEMO":
        print("Dry run only. Nothing deployed.");return
    run([wrangler,"deploy","--secrets-file",str(path)])
    print("Deploy command finished. Run verify with the exact HTTPS URL printed by Wrangler.")
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("Deployment stopped:",type(e).__name__,str(e) if isinstance(e,(ValueError,RuntimeError,FileExistsError)) else "",file=sys.stderr);sys.exit(1)
