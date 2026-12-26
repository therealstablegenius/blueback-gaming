"""Real WebGL watercraft inspection and handoff in desktop/touch emulation.
No live site, physical controller/phone or hardware performance claim.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
IDS=['tideglide','deepwatch']
BUDGETS={'tideglide':[(1044,24),(300,14)],'deepwatch':[(1268,20),(284,12)]}
READBACK="""()=>{
 const panel=document.getElementById('vehicle-inspection'), canvas=panel.querySelector('canvas');
 const gl=canvas?.getContext('webgl2');
 if(!gl||gl.isContextLost())throw Error('preview WebGL unavailable');
 const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
 gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 if(gl.getError()!==gl.NO_ERROR)throw Error('preview readback failed');
 let shapePixels=0;for(let i=0;i<pixels.length;i+=4)
  if(Math.abs(pixels[i]-pixels[0])+Math.abs(pixels[i+1]-pixels[1])+Math.abs(pixels[i+2]-pixels[2])>20)shapePixels++;
 return {triangles:Number(panel.dataset.triangles),draws:Number(panel.dataset.draws),shapePixels};
}"""
with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,role,quality,opts in [('desktop','don','detailed',dict(viewport={'width':1366,'height':768})),
                                 ('touch','ally','reduced',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
  ctx=browser.new_context(**opts);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for i,craft in enumerate(IDS):
   episode=1+i if label=='desktop' else 8+i
   page.goto(URL+f'?vehicle={craft}&episode={episode}&role={role}')
   page.wait_for_function("document.body.dataset.ready==='true'")
   page.locator('#quality').select_option(quality)
   # Render and read the non-preserved WebGL buffer in the same JS task.
   high=page.evaluate("()=>{document.getElementById('inspect-vehicle').click();return ("+READBACK+")()}")
   assert page.locator('#vehicle-inspection').get_attribute('data-preview-state')=='ready'
   assert (high['triangles'],high['draws'])==BUDGETS[craft][0] and high['shapePixels']>20,(craft,high)
   page.evaluate("window.previewCanvas=document.querySelector('#vehicle-preview-canvas canvas')")
   low=page.evaluate("()=>{document.getElementById('vehicle-preview-turn').click();document.getElementById('vehicle-preview-quality').click();return ("+READBACK+")()}")
   assert (low['triangles'],low['draws'])==BUDGETS[craft][1] and low['shapePixels']>20,(craft,low)
   assert low['triangles']<.40*high['triangles'] and low['triangles']<350 and high['triangles']<(1768 if craft=='tideglide' else 2516)
   assert page.evaluate("document.querySelector('#vehicle-preview-canvas canvas')===previewCanvas")
   if label=='desktop' and os.getenv('THE_DON_SCREENSHOTS'):
    screenshot=Path(os.environ['THE_DON_SCREENSHOTS']);screenshot.mkdir(parents=True,exist_ok=True)
    page.locator('#vehicle-preview-turn').click()
    page.locator('#vehicle-preview-canvas canvas').screenshot(path=str(screenshot/(craft+'-reduced.png')))
    page.locator('#vehicle-preview-quality').click()
    page.locator('#vehicle-preview-canvas canvas').screenshot(path=str(screenshot/(craft+'-detailed.png')))
   page.locator('#start').click()
   page.wait_for_function("TheDonMobility.snapshot()?.status==='playing' && TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
   snap=page.evaluate('TheDonMobility.snapshot()')
   assert (snap['id'],snap['role'],snap['episode'],snap['kind'],snap['support'])==(craft,role,episode,'surface' if craft=='tideglide' else 'sub',None)
   assert snap['cave'] is None and snap['station']==('bridge' if craft=='tideglide' else 'submarine control room')
   assert page.locator('#rescue').is_visible()==(craft=='deepwatch')
   assert page.locator('#vehicle-preview-canvas canvas').count()==0
   assert page.locator('#scene canvas').count()==1
   assert page.evaluate("document.querySelector('#scene canvas')!==previewCanvas && !previewCanvas.isConnected")
   page.locator('#camera').click()
   page.wait_for_function("TheDonMobility.snapshot().view==='chase' && TheDonMobility.graphics()?.player.visible",timeout=20000)
   graphics=page.evaluate('TheDonMobility.graphics()')
   tier=high if quality=='detailed' else low
   assert graphics['player']['triangles']==tier['triangles'] and graphics['player']['meshes']==tier['draws'],(craft,graphics,tier)
   assert graphics['player']['level']==quality
   page.locator('#rescue' if craft=='deepwatch' else '#aux').click()
   page.wait_for_function("TheDonMobility.snapshot().auxUses===1")
   assert page.locator('#aux').is_disabled()
   assert page.evaluate('TheDonMobility.snapshot().auxMode')==('rescue' if craft=='deepwatch' else 'primary')
   page.locator('#pause').click()
   frozen=page.evaluate('TheDonMobility.snapshot()')
   page.wait_for_timeout(250)
   assert page.evaluate('TheDonMobility.snapshot()')==frozen and frozen['status']=='paused'
   page.locator('#reset').click()
   assert page.locator('#scene canvas').count()==0 and page.locator('#vehicle-preview-canvas canvas').count()==0
   assert page.locator('#hangar').is_visible()
   print(json.dumps(dict(viewport=label,craft=craft,role=role,episode=episode,high=high,low=low,sceneTriangles=graphics['sceneTriangles'],sceneDraws=graphics['drawCalls'],handoff=True,pause=True,cleanup=True)),flush=True)
  assert not errors,errors
  ctx.close()
 browser.close()
