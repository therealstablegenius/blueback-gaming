#!/usr/bin/env python3
"""AXIOM0 Oracle observer: independent demo ledger replication and advisory LLM.
No payment permission, wallet custody, admin key, game or RNG write routes.
"""
import argparse, hashlib, hmac, json, os, pathlib, secrets, sqlite3, time
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
NET=build_opener(NoRedirect())
def request(url,headers=None,body=None,timeout=12):
    h=dict(headers or {})
    if body is not None:h["Content-Type"]="application/json"
    req=Request(url,headers=h,data=json.dumps(body).encode() if body is not None else None)
    with NET.open(req,timeout=timeout) as r:
        raw=r.read(1048577)
        if len(raw)>1048576:raise ValueError("Oversized response")
        return json.loads(raw)
def local_origin(v):
    u=urlsplit(v)
    if u.scheme!="http" or u.hostname not in ("127.0.0.1","localhost","::1") or u.username or u.password or u.path not in ("","/") or u.query or u.fragment:raise ValueError("AXIOM0 and Ollama must be loopback services")
    return v.rstrip("/")
def worker_origin(v):
    u=urlsplit(v)
    if u.username or u.password or u.path not in ("","/") or u.query or u.fragment or not u.hostname or (u.scheme!="https" and not(u.scheme=="http" and u.hostname in ("localhost","127.0.0.1"))):raise ValueError("Trusted HTTPS Worker origin required")
    return v.rstrip("/")
def check(cond,message):
    if not cond:raise ValueError(message)
def integer(v):return type(v) is int and 0<=v<=2**53-1
def verify_page(envelope,key,nonce,seq,pool,account=None,fingerprint=None):
    raw=envelope["payload"];sig=envelope["signature"]
    check(envelope["algorithm"]=="HMAC-SHA256" and hmac.compare_digest(hmac.new(key.encode(),raw.encode(),hashlib.sha256).hexdigest(),sig),"Invalid Oracle MAC")
    d=json.loads(raw)
    check(d["version"]=="oracle-feed-v1" and d["mode"]=="DEMO_ONLY" and d["nonce"]==nonce and abs(time.time()-d["issuedAt"])<=90,"Invalid/stale Oracle envelope")
    check(d["after"]==seq and integer(d["head"]) and d["head"]>=seq and len(d["rows"])<=100 and d["auditPassed"] is True,"Ledger review required")
    check(d["policy"]["ratePercent"]==1 and d["policy"]["trigger"]=="THREE_TENX7","Unexpected policy")
    if account is not None:
        check(d["account"]==account and d["peerWalletFingerprint"]==fingerprint,"Oracle account binding changed; human review required")
    for r in d["rows"]:
        check(all(integer(r[k]) for k in ("seq","wager_hundredths","contribution_hundredths","pool_before","award_hundredths","pool_after","triggered")),"Invalid ledger integers")
        check(r["seq"]==seq+1 and r["mode"] in ("classic","single","five") and r["pool_before"]==pool and r["wager_hundredths"]>0 and r["wager_hundredths"]==r["contribution_hundredths"]*100 and r["triggered"] in (0,1),"Sequence/allocation mismatch")
        available=pool+r["contribution_hundredths"]
        check(not r["triggered"] or r["mode"]=="classic","Ineligible jackpot")
        award=(available//100)*100 if r["triggered"] else 0
        check(r["award_hundredths"]==award and r["pool_after"]==available-award,"Progressive liability mismatch")
        seq,pool=r["seq"],r["pool_after"]
    check(seq<=d["head"] and (seq==d["head"] or len(d["rows"])>0),"Invalid Oracle pagination")
    if seq==d["head"]:check(pool==d["poolHundredths"],"Pool reconciliation mismatch")
    return d,seq,pool
def observe():
    p=argparse.ArgumentParser();p.add_argument("--db",default="oracle-data/observer.sqlite");p.add_argument("--once",action="store_true");p.add_argument("--advisory",action="store_true");a=p.parse_args()
    os.umask(0o077);path=pathlib.Path(a.db);path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    base=worker_origin(os.environ["BLUEBACK_ORIGIN"]);read=os.environ["ORACLE_READ_KEY"];sign=os.environ["ORACLE_SIGNING_KEY"]
    check(len(read)>=32 and len(sign)>=32 and read!=sign,"Distinct strong Oracle keys required")
    db=sqlite3.connect(path);db.executescript("CREATE TABLE IF NOT EXISTS checkpoint(id INTEGER PRIMARY KEY CHECK(id=1),seq INTEGER,pool INTEGER,account TEXT,fingerprint TEXT); CREATE TABLE IF NOT EXISTS pages(id INTEGER PRIMARY KEY,payload TEXT NOT NULL,signature TEXT NOT NULL); CREATE TRIGGER IF NOT EXISTS page_update BEFORE UPDATE ON pages BEGIN SELECT RAISE(ABORT,'append only'); END; CREATE TRIGGER IF NOT EXISTS page_delete BEFORE DELETE ON pages BEGIN SELECT RAISE(ABORT,'append only'); END;")
    headers={"X-Oracle-Key":read,"Origin":base};axiom=local_origin(os.environ.get("AXIOM0_URL","http://127.0.0.1:8765"));ollama=local_origin(os.environ.get("OLLAMA_URL","http://127.0.0.1:11434"))
    while True:
        state=db.execute("SELECT seq,pool,account,fingerprint FROM checkpoint WHERE id=1").fetchone() or (0,0,None,None);seq,pool,account,fingerprint=state;status="REVIEW";ax_status=ol_status="UNKNOWN";draft=None
        try:
            for _ in range(20):
                nonce=secrets.token_hex(32);e=request(base+"/api/oracle/events?"+urlencode({"after":seq,"nonce":nonce}),headers)
                d,new_seq,new_pool=verify_page(e,sign,nonce,seq,pool,account,fingerprint)
                with db:
                    if new_seq>seq or account is None: db.execute("INSERT INTO pages(payload,signature) VALUES(?,?)",(e["payload"],e["signature"]))
                    db.execute("INSERT INTO checkpoint VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET seq=excluded.seq,pool=excluded.pool,account=excluded.account,fingerprint=excluded.fingerprint",(new_seq,new_pool,d["account"],d["peerWalletFingerprint"]))
                seq,pool,account,fingerprint=new_seq,new_pool,d["account"],d["peerWalletFingerprint"]
                if seq==d["head"]:status="VERIFIED";break
            else:status="CATCHING_UP"
        except Exception as e:print("Oracle review:",type(e).__name__,flush=True)
        try:
            request(axiom+"/v1/verify",{"X-AXIOM0-Key":os.environ["AXIOM0_API_KEY"]});ax_status="REACHABLE"
        except Exception:pass
        try:
            request(ollama+"/api/tags");ol_status="REACHABLE"
            if a.advisory and status=="VERIFIED":
                prompt="Write a short human-review advisory about these verified demo-accounting totals. Do not propose betting, manipulate odds, infer solvency or authorize a transaction. Facts: "+json.dumps({"eventSequence":seq,"poolHundredths":pool,"ledgerStatus":status})
                r=request(ollama+"/api/generate",body={"model":os.environ.get("OLLAMA_MODEL","llama3.2:3b"),"prompt":prompt,"stream":False,"options":{"temperature":0,"num_predict":180}},timeout=90);draft=str(r.get("response",""))[:2000]
        except Exception:pass
        try:request(base+"/api/oracle/heartbeat",headers,{"seq":seq,"status":status,"axiom0":ax_status,"ollama":ol_status})
        except Exception:print("Observer report unavailable",flush=True)
        print(json.dumps({"observer":"Esmeralda","seq":seq,"poolHundredths":pool,"status":status,"axiom0":ax_status,"ollama":ol_status,"advisoryDraft":draft}),flush=True)
        if a.once:return
        time.sleep(30)
if __name__=="__main__":observe()
