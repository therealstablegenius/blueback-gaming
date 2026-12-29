"""Read-only loopback Chromium fixture of the assembled mixer and welcome recording.
No game, account, production service, or external media provider is accessed.
Synthetic pageshow is an explicit negative-control scenario, not a claim of a real BFCache hit.
"""
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from itertools import product
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]/"dist-casino"
KEYS=["blueback-sound-v1","blueback-host-v1"]
PAGE=b"""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<button id=master></button><button id=host></button><button id=unlock>Unlock mixer</button>
<button id=speak>Request welcome</button><a href=/prefs>Preferences</a>
<script>
if (!sessionStorage.getItem('initialized')) {
 const p=new URLSearchParams(location.search);
 localStorage.setItem('blueback-sound-v1',p.get('master'));
 localStorage.setItem('blueback-host-v1',p.get('host'));
 sessionStorage.setItem('initialized','1');
}
window.starts=0;window.cacheHits=0;
const start=AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start=function(...args){starts++;return start.apply(this,args)};
window.addEventListener('pageshow',e=>{if(e.persisted)cacheHits++});
</script><script src=/casino-audio.js></script>
<script>
BBAudio.bind(master);BBAudio.bindVoice(host);
unlock.onclick=()=>BBAudio.unlock();
speak.onclick=()=>BBAudio.speak('Welcome fixture','welcome');
</script>"""
PREFS=b"""<!doctype html><meta charset=utf-8><title>Local preferences fixture</title>
<p>Test preferences only.</p>"""
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path=self.path.split('?')[0]
        if path == "/fixture": body,typ=PAGE,"text/html; charset=utf-8"
        elif path == "/prefs": body,typ=PREFS,"text/html; charset=utf-8"
        elif path in ("/casino-audio.js","/voice/welcome.mp3"):
            body=(ROOT/path[1:]).read_bytes()
            typ="text/javascript" if path.endswith(".js") else "audio/mpeg"
        else: self.send_error(404);return
        self.send_response(200);self.send_header("Content-Type",typ);self.send_header("Content-Length",str(len(body)))
        self.end_headers();self.wfile.write(body)
    def log_message(self,*args): pass

def prefs(page,master,host):
    page.evaluate("([m,h])=>{localStorage.setItem('blueback-sound-v1',m);localStorage.setItem('blueback-host-v1',h)}",[master,host])
def labels(page,master,host):
    assert page.evaluate("BBAudio.enabled")== (master=="on")
    expect(page.locator("#host")).to_have_text("Voice off" if host=="off" else "Voice muted" if master=="off" else "Voice on")
    expect(page.locator("#host")).to_have_attribute("aria-pressed",str(master=="on" and host=="on").lower())
def recording(page,master,host,requests):
    page.locator("#unlock").click()
    if master=="on": expect(page.locator("#master")).to_have_attribute("aria-pressed","true")
    labels(page,master,host)
    page.locator("#speak").click()
    if master=="on" and host=="on":
        page.wait_for_function("starts===1",timeout=10000)
        assert len(requests)==1,requests
    else:
        page.wait_for_timeout(500)
        assert page.evaluate("starts")==0 and not requests,requests

def verify(browser,origin):
    synthetic=0;hits=0;misses=0
    for mobile in (False,True):
        for master,host in product(("on","off"),repeat=2):
            # Invert the initial host preference, with both initial master states represented.
            oldmaster="off" if master=="on" else "on";oldhost="off" if host=="on" else "on"
            for real_history in (False,True):
                ctx=browser.new_context(viewport={"width":390 if mobile else 1280,"height":844 if mobile else 800},has_touch=mobile,is_mobile=mobile,service_workers="block")
                page=ctx.new_page();requests=[]
                page.on("request",lambda r:requests.append(r.url) if r.url==origin+"/voice/welcome.mp3" else None)
                page.goto(f"{origin}/fixture?master={oldmaster}&host={oldhost}")
                labels(page,oldmaster,oldhost)
                if real_history:
                    page.get_by_role("link",name="Preferences").click()
                    prefs(page,master,host)
                    page.go_back(wait_until="commit")
                    page.locator("#host").wait_for()
                    # The returned page may be a fresh document; do not infer a cached hit from navigation alone.
                    page.wait_for_timeout(100)
                    if page.evaluate("cacheHits")>0: hits+=1
                    else: misses+=1
                else:
                    page.evaluate("()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
                    prefs(page,master,host)
                    page.evaluate("()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
                    synthetic+=1
                labels(page,master,host)
                recording(page,master,host,requests)
                ctx.close()
    print(f"Browser mixer: {synthetic} synthetic persisted event cases, {hits} actual BFCache hits, {misses} actual history cache misses; real welcome decode/start where permitted; no speaker claim")
    if misses: print("Cache miss means only fresh-document restoration was tested for that case; not a BFCache pass.")

if __name__=="__main__":
    if not (ROOT/"voice/welcome.mp3").is_file():raise SystemExit("Build disposable casino first")
    server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(ignore_default_args=["--disable-back-forward-cache"],args=["--mute-audio"])
            try:verify(browser,f"http://127.0.0.1:{server.server_port}")
            finally:browser.close()
    finally:server.shutdown();server.server_close()
