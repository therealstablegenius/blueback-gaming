"""Local-only paired actual WebGL smoke for exact school-only preview builds."""
import argparse,json,statistics,threading,time,os
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('--baseline',required=True);parser.add_argument('--candidate',required=True)
parser.add_argument('--chromium',default='/usr/bin/chromium');parser.add_argument('--output',required=True)
a=parser.parse_args();out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path.startswith('/simulation-lab/'):
   self.path=self.path.replace('/simulation-lab/','/',1)
  return super().do_GET()
def pct(a,p):
 return sorted(a)[max(0,min(len(a)-1,int(p*len(a)+.999999)-1))]
def smoke(b,root,name,profile):
 mobile=profile=='mobile';server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(root).resolve())))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 origin=f'http://127.0.0.1:{server.server_port}'
 c=b.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
 p=c.new_page();errors=[];http=[];external=[];failed=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
 p.on('requestfailed',lambda r:failed.append([r.url,r.failure]))
 def route(r):
  if not r.request.url.startswith(origin+'/'):external.append(r.request.url);r.abort()
  else:r.continue_()
 c.route('**/*',route)
 try:
  p.goto(origin+'/simulation-lab/atc-crossing.html',wait_until='load')
  p.wait_for_function("document.getElementById('graphics').textContent.includes('3D board ready')")
  p.wait_for_function("Number(document.querySelector('#view').dataset.triangles)>0")
  p.evaluate("""() => {window.__localTimes=[];let start=null;document.addEventListener('click',e=>{if(e.target.id==='step')start=performance.now()},true);document.addEventListener('click',e=>{if(e.target.id==='step'&&start!==null){window.__localTimes.push(performance.now()-start);start=null}},false)}""")
  def act(id):
   l=p.locator('#'+id);l.tap() if mobile else l.click()
  def state():
   return p.locator('#view').evaluate("(v)=>({...v.dataset,width:v.clientWidth,height:v.clientHeight})")
  def require(cond,msg):
   if not cond:raise RuntimeError(msg)
  first=state(); require(first['tick']=='0','start tick')
  require(p.locator('#run').is_disabled()==mobile,'reduced motion controls')
  p.locator('#camera').select_option('top');act('amber-request');act('azure-request')
  for _ in range(6):act('step')
  mid=state();require(mid['tick']=='72' and mid['amber']=='0' and mid['azure']=='-24' and mid['owner']=='amber','mid position')
  p.locator('#view').screenshot(path=str(out/(name+'-'+profile+'-top.jpg')),type='jpeg',quality=88)
  p.locator('#camera').select_option('angled')
  p.locator('#view').screenshot(path=str(out/(name+'-'+profile+'-angled.jpg')),type='jpeg',quality=88)
  act('amber-link');act('step');act('step');fault=state()
  require(fault['amber']=='0' and fault['owner']=='amber' and fault['azure']=='-24','fault must freeze owner')
  act('amber-link');act('step');require(state()['amber']=='0','restore must not request')
  act('amber-request')
  for _ in range(30):
   if p.locator('#step').is_disabled():break
   act('step')
  final=state();require(final['amber']=='72' and final['azure']=='72','finish both')
  times=p.evaluate('window.__localTimes')
  act('reset');require(state()['tick']=='0','reset')
  if not mobile:
   p.locator('#view').focus();p.keyboard.press('a');p.keyboard.press('n')
   require(state()['tick']=='12' and state()['amber']=='-60','keyboard controls')
  else:
   act('amber-request');act('step');require(state()['tick']=='12' and state()['amber']=='-60','mobile buttons')
  # Actual context-loss extension in this isolated local preview only.
  loss=p.evaluate("""() => {const g=document.querySelector('#view').getContext('webgl2');const ext=g?.getExtension('WEBGL_lose_context');if(ext){ext.loseContext();return true;}return false;}""")
  require(loss,'loss extension available')
  p.wait_for_function("document.querySelector('#graphics').textContent.includes('context lost')")
  before=state();require(p.locator('#reset').is_disabled() and p.locator('#step').is_disabled(),'loss controls disabled')
  p.locator('#view').focus();p.keyboard.press('n');require(state()==before,'no hidden tick on loss')
  p.reload(wait_until='load');p.wait_for_function("document.querySelector('#graphics').textContent.includes('3D board ready')");require(state()['tick']=='0','explicit reload reset')
  w=p.evaluate("({scroll:document.documentElement.scrollWidth,width:innerWidth})");require(w['scroll']<=w['width'],'horizontal overflow')
  require(not errors and not http and not external and not failed,'browser errors or unexpected network')
  return {'variant':name,'profile':profile,'first':first,'crossing':mid,'fault':fault,'final':final,'times_count':len(times),'render_submit_ms':[pct(times,.5),pct(times,.95),pct(times,.99)],'contextLostReload':True,'overflow':w,'errors':errors,'httpErrors':http,'external':external,'failedRequests':failed}
 finally:
  c.close();server.shutdown();server.server_close()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=a.chromium,headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox'])
 print('Chromium',b.version,flush=True)
 results=[]
 for name,root in [('baseline',a.baseline),('candidate',a.candidate)]:
  for profile in ['desktop','mobile']:
   obj=smoke(b,root,name,profile);results.append(obj);print(json.dumps(obj),flush=True)
 b.close()
 (out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
