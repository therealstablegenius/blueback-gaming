#!/usr/bin/env python3
"""Read-only Blueback Zero WH telemetry; no remote shell, wagering or wallet access."""
import argparse, getpass, json, math, os, pathlib, shutil, subprocess, time
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import urlsplit
RELEASE = "3.0.0"
SENSOR_KEYS = ("cpuTempC", "cabinetTempC", "humidityPct", "doorOpen", "underVoltage", "vibrationRms")
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs): return None
OPENER = build_opener(NoRedirect())
def base_url(value):
    u=urlsplit(value)
    if u.username or u.password or u.query or u.fragment or u.path not in ("","/") or not u.hostname or (u.scheme!="https" and not (u.scheme=="http" and u.hostname in ("localhost","127.0.0.1"))):
        raise ValueError("Use a trusted HTTPS Worker origin (HTTP only on loopback)")
    return value.rstrip("/")
def post(base, path, body, token=None):
    headers={"Content-Type":"application/json","Origin":base}
    if token: headers["Authorization"]="Bearer "+token
    req=Request(base+path, data=json.dumps(body,allow_nan=False).encode(),headers=headers,method="POST")
    with OPENER.open(req,timeout=15) as r:
        raw=r.read(65537)
        if len(raw)>65536: raise ValueError("Response too large")
        return json.loads(raw)
def read_number(path,divisor=1):
    try:
        v=float(pathlib.Path(path).read_text().strip())/divisor
        return v if math.isfinite(v) else None
    except (OSError,ValueError): return None
def valid(v,lo,hi): return v if type(v) in (int,float) and math.isfinite(v) and lo<=v<=hi else None
def measure(sensor_file):
    sensors=dict.fromkeys(SENSOR_KEYS)
    sensors["cpuTempC"]=valid(read_number("/sys/class/thermal/thermal_zone0/temp",1000),-40,150)
    try:
        get=subprocess.run(["vcgencmd","get_throttled"],capture_output=True,text=True,timeout=2,check=True)
        sensors["underVoltage"]=bool(int(get.stdout.strip().split("=")[1],16)&1)
    except (OSError,ValueError,IndexError,subprocess.SubprocessError): pass
    if sensor_file:
        try:
            p=pathlib.Path(sensor_file)
            if p.stat().st_size>4096: raise ValueError("Sensor report too large")
            d=json.loads(p.read_text())
            if type(d.get("observedAt")) in (int,float) and 0<=time.time()-d["observedAt"]<=60:
                for k,lo,hi in (("cabinetTempC",-40,100),("humidityPct",0,100),("vibrationRms",0,100000)):
                    sensors[k]=valid(d.get(k),lo,hi)
                sensors["doorOpen"]=d.get("doorOpen") if type(d.get("doorOpen")) is bool else None
        except (OSError,ValueError,AttributeError): pass
    ram=None
    try:
        for line in pathlib.Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemAvailable:"): ram=int(line.split()[1])//1024
    except (OSError,ValueError): pass
    try: disk=shutil.disk_usage("/").free//(1024*1024)
    except OSError: disk=None
    try: uptime=min(2147483647,max(0,int(float(pathlib.Path("/proc/uptime").read_text().split()[0]))))
    except (OSError,ValueError,IndexError): uptime=0
    return {"release":RELEASE,"uptimeSec":uptime,"memAvailableMiB":ram,"diskFreeMiB":disk,"sensors":sensors}
def write_private(path,data):
    path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    tmp=path.with_name(path.name+".tmp")
    fd=os.open(tmp,os.O_WRONLY|os.O_CREAT|os.O_TRUNC|os.O_NOFOLLOW,0o600)
    with os.fdopen(fd,"w") as f:
        os.fchmod(f.fileno(),0o600);json.dump(data,f);f.flush();os.fsync(f.fileno())
    os.replace(tmp,path)
def main():
    p=argparse.ArgumentParser();p.add_argument("--config",default=str(pathlib.Path.home()/".blueback-node.json"));p.add_argument("--pair");p.add_argument("--sensor-file",default="/run/blueback/sensors.json");p.add_argument("--once",action="store_true");args=p.parse_args();path=pathlib.Path(args.config)
    if args.pair:
        base=base_url(args.pair);code=getpass.getpass("One-time Pi agent pairing code: ").strip()
        reply=post(base,"/fleet/pair",{"code":code,"kind":"agent"})
        write_private(path,{"origin":base,"nodeId":reply["nodeId"],"token":reply["token"]})
        print("Paired "+reply["nodeId"]);return
    cfg=json.loads(path.read_text());base=base_url(cfg["origin"]);delay=30
    while True:
        try:
            state=post(base,"/fleet/heartbeat",measure(args.sensor_file),cfg["token"])
            print(json.dumps({"nodeId":state["nodeId"],"release":RELEASE,"webRelease":state["release"],"otaEpoch":state["otaEpoch"],"reportedAt":int(time.time())}),flush=True);delay=30
        except Exception as e:
            print("Telemetry failed: "+type(e).__name__,flush=True);delay=min(300,delay*2)
            if args.once: raise
        if args.once:return
        time.sleep(delay)
if __name__=="__main__": main()
