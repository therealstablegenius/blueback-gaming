import json,os,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
out=Path(os.getenv('DISPATCH_EVIDENCE','dispatch-evidence'));out.mkdir(parents=True,exist_ok=True)
floor=Path.cwd()/'axiom0-casino/floor';server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(floor)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/';url=base+'statewide-dispatch/'
reports=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in [False,True]:
  profile='mobile' if mobile else 'desktop';ctx=b.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True);pg=ctx.new_page();errors=[];external=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda r:external.append(r.url) if not r.url.startswith(base) else None)
  pg.goto(base+'i70-cdl-corridor.html?origin=stl',wait_until='domcontentloaded');pg.wait_for_function("document.querySelector('#graphics').textContent==='3D renderer ready'");assert pg.locator('#unit option').count()==200;pg.get_by_role('link',name='Truth Logistics dispatch school').click();pg.wait_for_function("document.querySelector('#graphics').textContent.includes('3D ready')")
  assert pg.locator('#total').inner_text()=='224' and pg.locator('#unit option').count()==200 and pg.locator('[data-terminal]').count()==9
  assert pg.locator('#dispatch').is_disabled();pg.locator('#to').select_option('wentzville');pg.locator('#inspect').check();assert pg.locator('#dispatch').is_enabled();pg.locator('#dispatch').click();assert pg.locator('#dispatch').is_disabled();pg.wait_for_function("document.querySelector('#enroute').textContent==='1'")
  pg.evaluate('scrollTo(0,0)');pg.screenshot(path=str(out/(profile+'-dispatch.png')))
  pg.locator('#rate').select_option('1800');pg.locator('#pause').click();pg.wait_for_function("Number(document.querySelector('#map').dataset.active)===1");pg.wait_for_function("document.querySelector('#jobs button')&&!document.querySelector('#jobs button').hidden",timeout=30000)
  pg.locator('#jobs button').click();assert pg.locator('#jobs button').inner_text()=='Complete turnaround inspection';pg.locator('#jobs button').click();pg.locator('#pause').click()
  assert pg.locator('#complete').inner_text()=='1';pg.locator('[data-terminal=wentzville]').click();assert pg.locator('#unit option').count()==1 and pg.locator('#unit').input_value()=='STL-001'
  assert pg.locator('#dispatch').is_disabled();pg.locator('#to').select_option('stl');pg.locator('#config').select_option('doubles');pg.locator('#inspect').check();pg.locator('#dispatch').click();pg.locator('#pause').click();pg.wait_for_function("document.querySelector('#jobs button')&&!document.querySelector('#jobs button').hidden",timeout=30000);pg.locator('#jobs button').click();pg.locator('#jobs button').click();pg.locator('#pause').click()
  assert pg.locator('#complete').inner_text()=='2';assert pg.locator('#total').inner_text()=='224';pg.wait_for_timeout(250);clock=pg.locator('#clock').inner_text();pg.wait_for_timeout(400);assert clock==pg.locator('#clock').inner_text()
  pg.evaluate('scrollTo(0,0)');pg.screenshot(path=str(out/(profile+'-completed.png')))
  with pg.expect_download() as dl:pg.locator('#export').click()
  data=json.loads(Path(dl.value.path()).read_text());assert data['fictionalClassroom'] and data['counts']['completed']==2 and data['counts']['available']==224
  pg.locator('#reset').click();assert pg.locator('#complete').inner_text()=='0';assert pg.locator('#total').inner_text()=='224';assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert not errors and not external,(errors,external)
  reports.append({'profile':profile,'browser':b.version,'fleet':224,'terminals':9,'jobsCompleted':2,'schoolEntrance':True,'returnReassignment':True,'pauseFreeze':True,'export':True,'reset':True,'noOverflow':True,'errors':errors,'externalRequests':external});print(json.dumps(reports[-1]),flush=True);ctx.close()
 ctx=b.new_context();pg=ctx.new_page();pg.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /^webgl/.test(t)?null:old.call(this,t,...a)}");pg.goto(url);pg.wait_for_function("document.querySelector('#graphics').textContent.includes('unavailable')");assert pg.locator('#dispatch').is_disabled();reports.append({'profile':'no-WebGL','dispatchDisabled':True});ctx.close();b.close()
(out/'report.json').write_text(json.dumps(reports,indent=2))
