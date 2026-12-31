"""Local paired actual entry-point smoke; API data intentionally unavailable, existing fallback.
Test assistance: g.fast (existing test hook) and move eye to each objective marker;
then normal Use, dialogue and encounter controls. Not a real geographic route check.
"""
import os,sys,pathlib,shutil,json,threading,http.server,time
from playwright.sync_api import sync_playwright
top=pathlib.Path(sys.argv[1]); out=top/'evidence'; root=top/'served';root.mkdir(exist_ok=True)
for tag in ('before','after'):
 dest=root/tag
 if not dest.exists():shutil.copytree(top/tag/'axiom0-casino/floor',dest)
(root/'media').mkdir(exist_ok=True)
shutil.copy2(top/'dealer-howard.jpg',root/'media/dealer-howard.jpg')
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(root),**k)
 def do_GET(self):
  if self.path.startswith('/api/') or self.path.endswith('/campaign/pack.json'):
   self.send_response(503);self.end_headers();return
  super().do_GET()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
variants=os.environ.get('LZ_VARIANTS','before,after').split(',')
prior=out/'actual-route-initial-results.json'
rows=json.loads(prior.read_text()) if variants==['after'] and prior.exists() else []
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
 for tag in variants:
  for mode in ('desktop','touch'):
   mob=mode=='touch'; ctx=browser.new_context(viewport={'width':390,'height':844} if mob else {'width':1100,'height':800},has_touch=mob,is_mobile=mob,device_scale_factor=1,reduced_motion='reduce')
   page=ctx.new_page();page.set_default_timeout(30000)
   errors=[];foreign=[];console=[];missing=[]
   def guard(route):
    if route.request.url.startswith(base+'/'):route.continue_()
    else:foreign.append(route.request.url);route.abort()
   ctx.route('**/*',guard);page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:console.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
   page.on('response',lambda r:missing.append([r.status,r.url.removeprefix(base)]) if r.status>=400 and not (r.url.startswith(base+'/api/') or '/campaign/pack.json' in r.url) else None)
   page.goto(f'{base}/{tag}/level-zero.html?kit=off&quality='+('low' if mob else 'high'));page.wait_for_function('!!globalThis.misfits');page.wait_for_selector('#lz-preview canvas')
   page.evaluate('misfits.g.fast=4')
   def activate(loc):
    if mob:loc.tap()
    else:loc.focus();page.keyboard.press('Enter')
   activate(page.locator('#enter'));page.wait_for_selector('#hud:visible')
   # Normal game begins with sound enabled; test mutes game via its existing control.
   if page.locator('#sound').get_attribute('aria-pressed')=='true':activate(page.locator('#sound'))
   spots=0;dialogue=0; deadline=time.monotonic()+90
   while time.monotonic()<deadline and not page.locator('#lz-battle').is_visible():
    talk=page.locator('#picks button').first
    if talk.is_visible():
     activate(talk);dialogue+=1
    else:
     at=page.evaluate('''()=>{const m=misfits, s=m.g.spots?.[0];if(!s||m.W.held||!m.g.mode?.walk)return false;m.eye.x=s.x;m.eye.z=s.z;return true;}''')
     if at:
      page.wait_for_function('!!misfits.g.near',timeout=5000)
      if mob:page.locator('#use').tap()
      else:page.keyboard.press('KeyE')
      spots+=1
    page.wait_for_timeout(100)
   page.wait_for_selector('#lz-combat-stage canvas',timeout=5000)
   page.locator('#lz-combat-stage').screenshot(path=str(out/f'actual-{tag}-{mode}.jpg'),type='jpeg',quality=88,timeout=45000)
   opponent=page.locator('#lz-opponent').inner_text()
   for i in range(25):
    if page.locator('#lz-continue').is_visible():break
    intent=page.locator('#lz-intent').inner_text().lower()
    action='focus' if 'focus' in intent else 'guard' if 'guard' in intent else 'strike'
    activate(page.locator(f'[data-action={action}]'))
   page.wait_for_selector('#lz-continue:visible');activate(page.locator('#lz-continue'))
   page.wait_for_function('''()=>JSON.parse(localStorage.getItem('level-zero.record.v2') || '{}').victories?.includes(1) || Object.keys(localStorage).some(k=>{try{return JSON.parse(localStorage[k])?.victories?.includes(1)}catch{return false}})''')
   saved=page.evaluate('Object.keys(localStorage).map(k=>[k,localStorage[k]]).filter(([k,v])=>k.startsWith("level-zero"))')
   result={'variant':tag,'mode':mode,'dialogueAdvances':dialogue,'objectivesUsed':spots,'opponent':opponent,'victorySaved':True,'pageErrors':errors,'runtimeConsoleErrors':console,'unexpectedHTTPFailures':missing,'externalRequestsBlocked':foreign,'save':saved}
   print(json.dumps(result),flush=True); rows.append(result)
   (out/'actual-route-results.json').write_text(json.dumps(rows,indent=2))
   assert not errors and not console and not foreign and not missing,result
   ctx.close()
 browser.close()
server.shutdown()

