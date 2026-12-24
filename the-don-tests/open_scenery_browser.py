"""Fixed-state render proof; optional baseline URL compares actual prior pixels and draw calls.
Uses isolated software WebGL, not hardware FPS. No live site or external media.
"""
import io,json,os
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8793/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
BASELINE=os.getenv('THE_DON_BASELINE_MOBILITY_URL')
CASES=[('zephyr','air',46,5),('spark','personal',46,5),('silt','surface',56,6),('cairn','ground',30,3),('deepwatch','sub',54,8)]
INIT="""async ({id,role})=>{
 const {MobilityRenderer}=await import('./mobility-render.js');
 const {createMobility}=await import('./mobility-core.js');
 const host=document.createElement('div');
 Object.assign(host.style,{position:'fixed',inset:'0',zIndex:'9999',width:'100%',height:'100%',background:'#111'});
 document.body.append(host);host.id='fixed-test-render';
 const s=createMobility(id,role,9);s.view='chase';
 const r=new MobilityRenderer(host,'reduced');r.setup(s);
 window.fixedRender=r;window.fixedState=s;
 return r.telemetry();
}"""
FRAME="""({offset})=>{
 const s=window.fixedState,r=window.fixedRender;
 s.player.z=offset;s.wing.z=offset-25;s.time=2;
 r.render(s);return r.telemetry();
}"""
with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for id,kind,count,batches in CASES:
  mobile=kind in ['surface','personal','sub']
  opts=dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2) if mobile else dict(viewport={'width':960,'height':540})
  role='ally' if mobile else 'don'
  ctx=browser.new_context(**opts)
  # Compare exact fixed state using independent contexts; no simulation clock drift.
  outputs=[]
  for url in [URL]+([BASELINE] if BASELINE else []):
   page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(url);page.wait_for_function("document.body.dataset.ready==='true'")
   page.evaluate(INIT,dict(id=id,role=role))
   frame=[]
   for offset in [0,-250]:
    data=page.evaluate(FRAME,dict(offset=offset))
    img=Image.open(io.BytesIO(page.locator('#fixed-test-render canvas').screenshot())).convert('RGB')
    assert max(ImageStat.Stat(img).stddev)>5, "Rendered image is unexpectedly flat"
    frame.append((data,img))
   page.evaluate('fixedRender.close()')
   assert page.locator('#fixed-test-render canvas').count()==0 and not errors,errors
   outputs.append(frame);page.close()
  for i,(now,img) in enumerate(outputs[0]):
   assert now['openScenery']=={'instances':count,'batches':batches}
   assert now['caveScenery'] is None and now['drawCalls']>0 and now['sceneTriangles']>0
   row=dict(craft=id,kind=kind,role=role,viewport='mobile' if mobile else 'desktop',offset=[0,-250][i],draws=now['drawCalls'],triangles=now['sceneTriangles'])
   if BASELINE:
    prev,previmg=outputs[1][i]
    diff=ImageChops.difference(img,previmg)
    mean=sum(ImageStat.Stat(diff).mean)/3
    row.update(old_draws=prev['drawCalls'],old_triangles=prev['sceneTriangles'],mean_rgb_difference=round(mean,5))
    assert now['drawCalls']<prev['drawCalls'],row
    # Chunk culling may draw some additional off-screen triangles, but pixel appearance stays equivalent.
    assert mean<1.0,row
   print(json.dumps(row),flush=True)
  ctx.close()
 browser.close()
