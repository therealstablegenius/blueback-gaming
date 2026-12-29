"""Native Chromium check of the two real source scripts on a minimal disposable DOM.
No API routes, player data, external requests or physical-device playback claims.
"""
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FILES = {
    '/mixer.js': ('public/casino-audio.js', 'text/javascript'),
    '/router.js': ('axiom0-casino/floor/opening.js', 'text/javascript'),
    '/voice/welcome.mp3': ('public/voice/welcome.mp3', 'audio/mpeg'),
}
HTML = b'''<!doctype html><meta name="viewport" content="width=device-width">
<main id="opening"><video id="openingVideo" muted></video>
<button id="openingSound">Sound</button><button id="openingSkip">Skip</button><button id="openingEnter">Enter</button></main>
<main id="hallway"><div id="corridor"></div><p id="hallwayProgress"></p><button id="hallwayAdvance">Forward</button></main>
<main id="casinoMain"></main><script src="/mixer.js"></script><script src="/router.js"></script>'''
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/':
            data, kind = HTML, 'text/html'
        elif self.path in FILES:
            path, kind = FILES[self.path]
            data = (ROOT / path).read_bytes()
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

INIT = """
window.__starts=0;window.__pending=0;window.__hold=false;window.__releases=[];
const decode=AudioContext.prototype.decodeAudioData, start=AudioBufferSourceNode.prototype.start;
const decoded=new WeakSet();
AudioContext.prototype.decodeAudioData=function(data){
 return decode.call(this,data).then(buffer=>{
  decoded.add(buffer);
  if(!window.__hold)return buffer;
  window.__pending++;
  return new Promise(resolve=>window.__releases.push(()=>resolve(buffer)));
 });
};
AudioBufferSourceNode.prototype.start=function(...args){
 if(this.buffer&&decoded.has(this.buffer))window.__starts++;
 return start.apply(this,args);
};
"""
def check(browser, origin, mobile):
    context = browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},
                                  has_touch=mobile, is_mobile=mobile, reduced_motion='reduce', service_workers='block')
    context.add_init_script(INIT)
    context.route('**/*', lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    def page():
        p=context.new_page()
        p.goto(origin+'/#/hallway')
        p.wait_for_function("document.body.dataset.view==='hallway'")
        return p
    def opening(p):
        p.evaluate("location.hash=''")
        p.wait_for_function("document.body.dataset.view==='opening'")
    def tap(p, selector):
        p.locator(selector).tap() if mobile else p.locator(selector).click()

    # Deferred first user gesture.
    p=page()
    opening(p);tap(p,'#openingSound');p.wait_for_timeout(750)
    assert p.evaluate('BBAudio.running'), 'native context failed to unlock'
    assert p.evaluate('window.__starts') == 0, 'old entrance narration started on the opening'
    tap(p,'#openingSkip')
    p.wait_for_function('window.__starts===1')
    p.close()
    # Native decode that resolves only after back navigation.
    p=page()
    p.evaluate('window.__hold=true')
    tap(p,'#hallwayAdvance')
    p.wait_for_function('window.__pending===1')
    opening(p)
    p.evaluate('window.__releases.splice(0).forEach(f=>f())')
    p.wait_for_timeout(400)
    assert p.evaluate('window.__starts') == 0, 'cancelled decode started after route change'
    p.close()
    # Existing narration stops and cannot replay after the master preference toggles.
    p=page()
    tap(p,'#hallwayAdvance')
    p.wait_for_function('window.__starts===1')
    opening(p)
    p.evaluate('BBAudio.set(false);BBAudio.set(true)')
    p.wait_for_timeout(750)
    assert p.evaluate('window.__starts') == 1, 'old narration replayed after toggling master'
    p.close()
    context.close()
    print(f"{'touch 390×844' if mobile else 'desktop 1280×800'}: all three route races prevented; fresh greeting starts (native browser source events only)")

if __name__ == '__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            for mobile in (False,True):
                check(browser, f'http://127.0.0.1:{server.server_port}', mobile)
            browser.close()
    finally:
        server.shutdown()
