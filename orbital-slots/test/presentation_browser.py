"""Scoped Playwright test of the self-contained Orbital artifact with the exact screen-fit helper.
Usage: CHROMIUM_EXECUTABLE=/path/to/chrome python orbital-slots/test/presentation_browser.py . /tmp/orbital-evidence
Set ORBITAL_CANDIDATE=1 to assert the new material and label-clearance contracts.
"""
import json, sys, os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(exist_ok=True,parents=True)
html=(root/'orbital-slots/index.html').read_text()
fit=(root/'public/screen-fit.js').read_text()
# Exact source artifact plus real screen-fit helper from pinned main; no other production injection.
testpage=out/'orbital-fixture.html'
testpage.write_text(html.replace('</head>', '<script>'+fit+'</script></head>'))
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(out.resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for name,w,h,touch,reduced in [('desktop',1280,800,False,'no-preference'),('touch',390,844,True,'reduce'),('narrow',320,700,True,'reduce')]:
  context=browser.new_context(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch,device_scale_factor=1,reduced_motion=reduced,accept_downloads=True)
  # One normal paid spin with all nine symbols, only one scatter, fixed no network RNG.
  context.add_init_script("""(() => { const values=[0,20,39,56,69,80,88,92,95,39,20,56,69,80,0]; let i=0;
  Object.defineProperty(crypto,'getRandomValues',{value(a){for(let j=0;j<a.length;j++)a[j]=values[(i++)%values.length];return a;}}); })()""")
  context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(f'http://127.0.0.1:{server.server_port}/') else route.abort())
  page=context.new_page(); errors=[]; requests=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('request',lambda r: requests.append(r.url))
  page.goto(f'http://127.0.0.1:{server.server_port}/orbital-fixture.html')
  page.wait_for_timeout(250)
  def activate(sel):
   el=page.locator(sel);el.tap() if touch else el.click()
  activate('#soundBtn'); activate('#startBtn')
  assert page.locator('#startBalance').is_disabled()
  if touch: activate('#spinBtn')
  else:
   page.locator('#banner').click();page.keyboard.press('Space')
  page.wait_for_function("document.getElementById('spins').textContent==='1' && !document.querySelector('.spinning')")
  page.locator('.grid').scroll_into_view_if_needed(); page.wait_for_timeout(300)
  info=page.evaluate("""() => {
   const rect=e=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
   const labels=[...document.querySelectorAll('.cell')].map(c=>{let n=c.querySelector('.n'),g=c.querySelector('.g'), a=rect(c),b=rect(n),d=rect(g),s=getComputedStyle(c);return {symbol:n.textContent,cell:a,label:b,glyph:d,labelClips:b.x<a.x+.1||b.right>a.right-.1||b.bottom>a.bottom-.1, glyphClips:d.x<a.x+.1||d.right>a.right-.1||d.bottom>a.bottom-.1,material:s.backgroundImage, border:s.borderTopColor};});
   const values=Object.fromEntries(['balance','net','spins','receipt-kind','receipt-cost','receipt-return','receipt-net','banner'].map(id=>[id,document.getElementById(id).textContent]));
   return {viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,labels,grid:rect(document.querySelector('.grid')),machine:rect(document.querySelector('.machine')),wide:document.documentElement.classList.contains('bb-wide'),values,privacy:!!document.querySelector('a[href="/privacy/orbital-slots"]'),sound:document.getElementById('soundBtn').getAttribute('aria-pressed'),motion:matchMedia('(prefers-reduced-motion: reduce)').matches};
  }""")
  page.locator('.grid').screenshot(path=str(out/(name+'-grid.png')),animations='disabled')
  page.screenshot(path=str(out/(name+'-page.png')),animations='disabled')
  with page.expect_download() as event: activate('#exportBtn') if page.locator('#exportBtn').is_visible() else (page.locator('details').nth(1).locator('summary').click(),activate('#exportBtn'))
  download=event.value; download.save_as(str(out/(name+'-session.json')))
  session=json.loads((out/(name+'-session.json')).read_text())
  assert len(session['records'])==1
  assert info['values']['receipt-cost']=='10'
  activate('#endBtn'); assert page.locator('#summary').is_visible()
  activate('#summaryClose'); assert page.locator('#startBalance').is_enabled()
  info.update({'case':name,'errors':errors,'externalRequests':[u for u in requests if not u.startswith('http://127.0.0.1:')],'export':session['records'],'endSession':True})
  assert not errors and not info['externalRequests']
  assert info['scrollWidth']==w and info['privacy'] and info['sound']=='false'
  assert len(info['labels'])==15 and len(set(x['symbol'] for x in info['labels']))==9
  assert not any(x['labelClips'] or x['glyphClips'] for x in info['labels'])
  if os.environ.get('ORBITAL_CANDIDATE')=='1':
   assert min((x['cell']['w']-x['label']['w'])/2 for x in info['labels']) >= 4
   assert all(x['material']!='none' for x in info['labels'])
  print(json.dumps(info))
  context.close()
 browser.close()
server.shutdown()
