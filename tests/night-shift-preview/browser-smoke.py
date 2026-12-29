"""Isolated local browser gate. Usage: CHROMIUM=/path/to/chromium python tests/night-shift-preview/browser-smoke.py"""
import http.server, os, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
CSP="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT/'public'),**kw)
    def do_GET(self):
        if self.path.split('?')[0]=='/night-shift-on-the-river': self.path='/night-shift-on-the-river/index.html'
        super().do_GET()
    def end_headers(self):
        self.send_header('Content-Security-Policy',CSP);super().end_headers()
    def log_message(self,*a): pass
def snapshot(page):return page.evaluate('() => window.__NIGHT_SHIFT_AUDIT__?.() || null')
def until(page,predicate,timeout=60):
    deadline=time.monotonic()+timeout
    while time.monotonic()<deadline:
        result=snapshot(page)
        if result and predicate(result):return result
        time.sleep(.12)
    raise AssertionError('Timeout: '+str(snapshot(page))+' / '+page.locator('#title').inner_text())
def ready(page):
    until(page,lambda s:s["render"]["calls"]>0)
    assert page.locator('#title').inner_text()=='Night Shift on the River'
def errors_for(page):
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
    page.on('requestfailed',lambda req: errors.append(req.url+': '+str(req.failure)));return errors
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/night-shift-on-the-river/?audit=1'
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=b.new_page(viewport={'width':1100,'height':620});errors=errors_for(page)
        page.goto(url);ready(page);assert snapshot(page)['assets']=={'roads':1057,'footprints':600,'rigs':6}
        page.locator('#enter').click();page.locator('#enter').click();until(page,lambda s:s["status"]=="playing")
        initial=snapshot(page)['player']['z'];page.keyboard.down('w');until(page,lambda s:s["player"]["z"]>initial+1,30);page.keyboard.up('w')
        page.keyboard.press('Space');until(page,lambda s:s['player']['y']>0,30)
        page.keyboard.press('Escape');assert snapshot(page)['paused'];page.locator('#enter').click();assert not snapshot(page)['paused']
        page.locator('#audio').click();assert page.locator('#audio').get_attribute('aria-pressed')=='false'
        page.screenshot(path=os.environ.get('NS_SCREENSHOT','/tmp/ns-textured.png'))
        print('desktop',snapshot(page),flush=True);assert not errors,errors
        page.close()
        mobile=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,device_scale_factor=1);errors=errors_for(mobile)
        mobile.goto(url);ready(mobile);mobile.locator('#enter').tap();mobile.locator('#enter').tap()
        assert mobile.locator('#touch').is_visible()
        initial=snapshot(mobile)['player']['z']
        cdp=mobile.context.new_cdp_session(mobile)
        r=mobile.locator('[data-hold=forward]').bounding_box()
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
        until(mobile,lambda s:s["player"]["z"]>initial+.5,30)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        mobile.locator('[data-act=jump]').tap()
        until(mobile,lambda s:s['player']['y']>0,30)
        mobile.screenshot(path='/tmp/ns-touch.png')
        print('touch',snapshot(mobile),flush=True);assert not errors,errors
        mobile.goto(url.replace('/?audit=1','/classic.html'));assert mobile.locator('#c').is_visible()
        print('classic route passed',flush=True);b.close()
    server.shutdown()
