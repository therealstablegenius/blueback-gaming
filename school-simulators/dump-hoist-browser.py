"""Paired local-only browser regression (no live site, no player data)."""
import argparse, json, time, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('--baseline', required=True); parser.add_argument('--candidate', required=True)
parser.add_argument('--chromium',required=True); parser.add_argument('--output',required=True)
args=parser.parse_args(); out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  if self.path.startswith('/simulation-lab/'): self.path=self.path.replace('/simulation-lab/','/',1)
  return super().do_GET()
def percentile(a,p):
 s=sorted(a);return s[max(0,min(len(s)-1,int(p*len(s)+.999999)-1))] if s else None
def smoke(browser,variant,root,profile):
 mobile=profile=='mobile';server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(root).resolve())))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 origin=f'http://127.0.0.1:{server.server_port}'
 ctx=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 900},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
 p=ctx.new_page();errors=[];http=[];external=[];failed=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
 p.on('requestfailed',lambda r:failed.append([r.url,r.failure]))
 def guard(route):
  if route.request.url.startswith(origin+'/'): route.continue_()
  else: external.append(route.request.url);route.abort()
 ctx.route('**/*',guard)
 def q():return p.evaluate('window.__dumpStabilityQA()')
 def settle(k,x):p.wait_for_function('([key,v])=>window.__dumpStabilityQA().state[key]===v',arg=[k,x],timeout=30000)
 def act(id): 
  l=p.locator(id);l.tap() if mobile else l.click()
 def key(id,key):p.locator(id).focus();p.keyboard.press(key)
 def save(name):p.locator('#stage').screenshot(path=str(out/f'{variant}-{profile}-{name}.jpg'),type='jpeg',quality=88)
 def endpoint(z):
  if variant=='candidate':assert z['hoist']['endpointError']<1e-9 and z['hoist']['overlap']>0,z['hoist']
 def details(z):return {k:z[k] for k in ('state','drawCalls','triangles','three','ticks','draws') }|{'hoist':z.get('hoist')}
 try:
  start=time.monotonic();p.goto(origin+'/simulation-lab/dump-stability.html?qa=1',wait_until='load')
  p.wait_for_function('window.__dumpStabilityQA?.().draws>0',timeout=30000)
  boot=(time.monotonic()-start)*1000;flat=q();endpoint(flat);assert flat['drawCalls']>0 and flat['triangles']>0
  save('flat')
  # short extension via normal keyboard on desktop; touch on mobile.
  if mobile:
   loc=p.locator('#bed');b=loc.bounding_box();loc.tap(position={'x':15,'y':b['height']/2})
   short=q();assert 0<=short['state']['bed']<.08
  else:
   key('#bed','Home')
   for _ in range(3):key('#bed','ArrowRight')
   settle('bed',.03);short=q()
  endpoint(short);save('short')
  # Raise then tilt and move the payload with ordinary inputs.
  if mobile:
   for id,side in [('#bed','right'),('#tilt','right'),('#offset','left')]:
    l=p.locator(id);b=l.bounding_box();l.tap(position={'x':b['width']-10 if side=='right' else 10,'y':b['height']/2})
   assert q()['state']['bed']>.9 and q()['state']['tilt']>.9 and q()['state']['offset']<-.9
  else:
   for id,k,code,x in [('#bed','bed','End',1),('#tilt','tilt','End',1),('#offset','offset','Home',-1)]:key(id,code);settle(k,x)
  z=q();endpoint(z);assert z['observation']['relation']=='outside'
  assert max(abs(a-b) for a,b in zip(z['actualCargoCenter'],z['observation']['worldCargoCenter']))<1e-9
  act('[data-view=rear]');act('#ghost');assert q()['ghost'];save('raised')
  if mobile:
   l=p.locator('#payload');b=l.bounding_box();l.tap(position={'x':b['width']*.25,'y':b['height']/2});assert .1<q()['state']['payload']<.4
  else:
   key('#payload','Home');settle('payload',0);assert not q()['actualCargoVisible']
  observed=q();endpoint(observed)
  if observed['actualCargoVisible']:assert max(abs(a-b) for a,b in zip(observed['actualCargoBottom'],observed['observation']['worldCargoBottom']))<1e-9
  act('#pause');assert q()['paused'];act('#pause');assert not q()['paused']
  with p.expect_download() as dl: act('#export')
  data=json.loads(Path(dl.value.path()).read_text());assert data['schema']=='blueback-illustrative-dump-stability-1'
  samples=q()['activeFrameIntervalsMs']
  act('#reset');settle('bed',0);reset=q();endpoint(reset);assert reset['state']=={'bed':0,'tilt':0,'offset':0,'payload':1}
  # Real software WebGL context loss/restoration, must remain paused until explicit resume.
  assert p.evaluate("""()=>{const gl=document.querySelector('canvas').getContext('webgl2');const e=gl?.getExtension('WEBGL_lose_context');if(!e)return false;window.__testLoss=e;e.loseContext();return true}""")
  p.wait_for_function("document.querySelector('#status').textContent.includes('context lost')");assert q()['paused']
  p.evaluate('window.__testLoss.restoreContext()');p.wait_for_function("document.querySelector('#status').textContent.includes('restored')",timeout=30000);assert q()['paused'];act('#pause');assert not q()['paused']
  # Confirm normal draw resumes after the explicit resume without changing equipment parameters.
  n=q()['draws'];act('[data-view=top]');p.wait_for_function('n=>window.__dumpStabilityQA().draws>n',arg=n);endpoint(q())
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  assert not errors and not http and not external and not failed,(errors,http,external,failed)
  return {'variant':variant,'profile':profile,'boot_ms':boot,'canvas':p.locator('canvas').bounding_box(),'flat':details(flat),'short':details(short),'raised':details(z),'reset':details(reset),'activeFrameIntervalsMs':{'count':len(samples),'p50':percentile(samples,.5),'p95':percentile(samples,.95),'p99':percentile(samples,.99)},'contextRestoredPaused':True,'export':True,'errors':errors,'http':http,'failed':failed,'external':external}
 finally:ctx.close();server.shutdown();server.server_close()
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=args.chromium,headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox'])
 print('Chromium',browser.version,flush=True);results=[]
 for variant,root in [('baseline',args.baseline),('candidate',args.candidate)]:
  for profile in ['desktop','mobile']:
   data=smoke(browser,variant,root,profile);results.append(data);print(json.dumps(data),flush=True);(out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
 browser.close()
