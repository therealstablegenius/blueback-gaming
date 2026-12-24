"""Local browser DOM smoke of actual CivicMap and DistrictPanel modules.
No WebGL world is started. Travel callback is a simulated coordinate fixture.
This does not replace the full desktop/mobile game-rendering gate.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os, math
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist-casino'
HTML=b"""<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="bb-store"><title>Civic isolated menu</title>
<link rel="stylesheet" href="/casino-floor/kc-3d.css"><link rel="stylesheet" href="/casino-floor/kc-civic.css">
<dialog id="civic-map" aria-labelledby="civic-title"></dialog><section id="third" hidden aria-label="The 3rd District"></section>
<script type="module">
import {CivicMap} from '/casino-floor/kc-civic.js';
import {DistrictPanel} from '/casino-floor/kc-third.js';
import {makeGeodesic} from '/casino-floor/truth-ave-core.js';
import {Scene} from '/casino-floor/three.module.js';
let point={lat:39.077,lon:-94.5522};
const where=()=>point;
window.civic=new CivicMap(document.querySelector('#civic-map'),{where,toggleTerrain:()=>false});
window.district=new DistrictPanel(document.querySelector('#third'),{scene:new Scene(),geo:makeGeodesic(),ground:()=>0,base:()=>0,where,go:async(lat,lon,name)=>{point={lat,lon,name};}});
window.point=where;window.civic.show();
</script></html>"""
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if self.path=='/fixture':
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(HTML)
  else:super().do_GET()
 def log_message(self,*a):pass
with ThreadingHTTPServer(('127.0.0.1',0),Handler) as s:
 Thread(target=s.serve_forever,daemon=True).start()
 origin=f'http://127.0.0.1:{s.server_port}'
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-dev-shm-usage','--disable-gpu','--mute-audio'])
  try:
   for mobile in [False,True]:
    ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1100,'height':720},has_touch=mobile,is_mobile=mobile,service_workers='block')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/fixture');page.wait_for_function('window.civic&&window.district')
    dialog=page.locator('#civic-map')
    assert dialog.is_visible() and dialog.locator('.civic-links li').count()==68
    for query,url in [('Lykins Square','https://kcparks.org/places/lykins-dr-johnstone-square/'),('Spring Valley Park','https://kcparks.org/places/spring-valley-park/'),('RideKC service alerts','https://ridekc.org/getting-around/service-alerts/'),('Missouri broadband mapping','https://ded.mo.gov/office-broadband-development/mapping'),('USGS National Map data download','https://apps.nationalmap.gov/downloader/'),('Missouri Department of Conservation maps','https://mdc.mo.gov/discover-nature/places')]:
     dialog.get_by_role('searchbox').fill(query);links=dialog.locator('.civic-links li a');assert links.count()==1 and links.first.get_attribute('href')==url and 'noopener' in links.first.get_attribute('rel')
     assert links.first.get_attribute('target')=='_blank'
    dialog.get_by_role('searchbox').fill('zzzz-no-match');assert dialog.get_by_text('No matching resources.').is_visible()
    dialog.get_by_role('button',name='Close',exact=True).click()
    page.evaluate('district.show(true)')
    panel=page.locator('#third');panel.get_by_role('button',name='Start district tour').click()
    nxt=panel.get_by_role('button',name='Next stop')
    for i in range(2,19):
     nxt.click();panel.get_by_text(f'Stop {i} of 18',exact=False).wait_for()
     if i in (17,18):
      w=page.evaluate('point()')
      expected=(39.103860143981,-94.53395957949,'Lykins Square') if i==17 else (39.073696579751,-94.557849946879,'Spring Valley Park')
      assert math.isclose(w['lat'],expected[0]) and math.isclose(w['lon'],expected[1]) and w['name'].startswith(expected[2])
      assert 'approximate map stop' in w['name']
      assert panel.get_by_role('link',name='Official stop information').is_visible()
    assert nxt.is_disabled() and not errors,errors
    print(('Mobile touch viewport' if mobile else 'Desktop')+' isolated actual civic menu, 68 links, 18 stop controls, two simulated position callbacks PASS',flush=True);ctx.close()
  finally:browser.close();s.shutdown()
