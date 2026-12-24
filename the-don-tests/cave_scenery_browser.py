"""Verify actual 3D cave batches across nine sectors. Optional previous-revision comparison."""
import os,json,base64,io
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
BASELINE=os.getenv('THE_DON_BASELINE_MOBILITY_URL')
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile,opts,episodes in [
  ('desktop',dict(viewport={'width':1280,'height':800}),[1,3,5,7,9]),
  ('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2),[2,4,6,8])]:
  ctx=b.new_context(**opts);pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.goto(URL);pg.wait_for_function("document.body.dataset.ready==='true'")
  pg.locator('#quality').select_option('reduced')
  for ep in episodes:
   role='ally' if ep%2 else 'don'
   pg.locator('#role').select_option(role);pg.locator('#episode').select_option(str(ep))
   pg.locator('[data-craft='+('dustkart' if ep%2 else 'shieldkart')+']').click()
   pg.locator('#start').click();pg.wait_for_function("TheDonMobility.graphics()?.drawCalls>0")
   pg.locator('#camera').click();pg.locator('#pause').click()
   d=pg.evaluate('TheDonMobility.graphics()');s=pg.evaluate('TheDonMobility.snapshot()')
   assert s['status']=='paused' and s['view']=='chase' and s['episode']==ep and s['role']==role and s['cave']
   assert d['caveScenery']=={'instances':230,'batches':20} and 0<d['drawCalls']<100 and d['sceneTriangles']>0,d
   pg.locator('#reset').click();assert pg.locator('#scene canvas').count()==0 and pg.evaluate('TheDonMobility.graphics()') is None
   assert not errors,errors
   print(json.dumps({'profile':profile,'episode':ep,'cave':s['cave'],'role':role,'drawCalls':d['drawCalls'],'triangles':d['sceneTriangles'],'page_errors':errors}),flush=True)
  if profile=='desktop' and BASELINE:
   # Same fixed state, camera, viewport, reduced tier and light settings.
   # Render each revision directly to compare actual counters and pixels, not moving frames.
   from PIL import Image,ImageChops,ImageStat
   reports=[]
   for path in [BASELINE,URL]:
    r=pg.evaluate("""async url=>{
     const [{MobilityRenderer},{begin,createMobility}]=await Promise.all([import(new URL('./mobility-render.js',url).href),import(new URL('./mobility-core.js',url).href)]);
     const host=document.createElement('div');host.style.cssText='width:960px;height:540px;position:fixed;left:0;top:0;z-index:100';document.body.append(host);
     const renderer=new MobilityRenderer(host,'reduced');const state=begin(createMobility('dustkart','ally',9));state.view='chase';renderer.setup(state);
     const report={...renderer.telemetry(),png:renderer.renderer.domElement.toDataURL('image/png')};
     renderer.close();host.remove();return report;
    }""",path)
    im=Image.open(io.BytesIO(base64.b64decode(r.pop('png').split(',')[1]))).convert('RGB');reports.append((r,im))
   before,after=reports
   difference=ImageChops.difference(before[1],after[1]);mae=sum(ImageStat.Stat(difference).mean)/3
   assert after[0]['drawCalls']<before[0]['drawCalls']*.5,(before[0],after[0])
   assert mae<2,mae
   print(json.dumps({'fixed_scene_before':before[0],'fixed_scene_after':after[0],'mean_absolute_rgb_pixel_delta':mae}),flush=True)
  ctx.close()
 b.close()
