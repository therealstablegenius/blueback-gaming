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
    synthetic=0;hits=0;misses=0;blocked=[]
    # Complete all deterministic lifecycle-event cases before testing real history,
    # so a navigation/driver failure cannot erase their separate evidence.
    for real_history in (False,True):
        for mobile in (False,True):
            for master,host in product(("on","off"),repeat=2):
                oldmaster="off" if master=="on" else "on";oldhost="off" if host=="on" else "on"
                ctx=browser.new_context(viewport={"width":390 if mobile else 1280,"height":844 if mobile else 800},has_touch=mobile,is_mobile=mobile,service_workers="block")
                page=ctx.new_page();requests=[];errors=[]
                page.on("request",lambda r:requests.append(r.url) if r.url==origin+"/voice/welcome.mp3" else None)
                page.on("pageerror",lambda e:errors.append(str(e)))
                fixture=f"{origin}/fixture?master={oldmaster}&host={oldhost}"
                try:
                    page.goto(fixture,wait_until="load")
                    labels(page,oldmaster,oldhost)
                    if real_history:
                        # Explicitly navigate to an actual new document and select
                        # the previous Chromium history entry. Avoid Playwright's
                        # go_back(commit) race when the old renderer is restored.
                        page.goto(origin+"/prefs",wait_until="load")
                        assert page.url==origin+"/prefs" and page.title()=="Local preferences fixture"
                        prefs(page,master,host)
                        session=ctx.new_cdp_session(page)
                        nav=session.send("Page.getNavigationHistory")
                        previous=nav["entries"][nav["currentIndex"]-1]
                        assert nav["currentIndex"]>0 and previous["url"]==fixture,nav
                        session.send("Page.navigateToHistoryEntry",{"entryId":previous["id"]})
                        try:
                            page.wait_for_function("""() => location.pathname==='/fixture' &&
                                !!window.BBAudio && !!document.querySelector('#host') &&
                                !!document.querySelector('#host').textContent""",timeout=10000)
                        except Exception as exc:
                            # Keep this explicitly blocked; a later forced fresh load
                            # cannot be counted as history navigation or BFCache proof.
                            try:
                                snapshot=session.send("Runtime.evaluate",{"expression":"JSON.stringify({url:location.href,ready:document.readyState,host:!!document.querySelector('#host'),mixer:!!window.BBAudio})","returnByValue":True})
                            except Exception as diagnostic:
                                snapshot={"diagnostic_error":str(diagnostic)}
                            evidence={"mobile":mobile,"master":master,"host":host,"playwright_url":page.url,"snapshot":snapshot,"errors":errors,"error":str(exc)}
                            blocked.append(evidence);print("HISTORY_NAVIGATION_BLOCKED",evidence,flush=True)
                            continue
                        if page.evaluate("cacheHits")>0: hits+=1
                        else: misses+=1
                    else:
                        page.evaluate("()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
                        prefs(page,master,host)
                        page.evaluate("()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
                    labels(page,master,host)
                    recording(page,master,host,requests)
                    assert not errors,errors
                    if not real_history: synthetic+=1
                    print("MIXER_CASE_PASS",{"mode":"history" if real_history else "synthetic","mobile":mobile,"master":master,"host":host,"cache_hits":page.evaluate("cacheHits")},flush=True)
                finally:
                    ctx.close()
    print(f"Browser mixer: {synthetic} synthetic persisted event cases, {hits} actual BFCache hits, {misses} actual history cache misses, {len(blocked)} blocked history cases; real welcome decode/start where permitted; no speaker claim",flush=True)
    if misses: print("Cache miss means only fresh-document restoration was tested for that case; not a BFCache pass.")
    if blocked:raise AssertionError("History navigation verification blocked; see distinct case diagnostics")
    assert synthetic==8 and hits+misses==8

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
