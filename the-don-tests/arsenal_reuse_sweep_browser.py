"""Full original asset sweep in real WebGL using one live preview per viewport.
Runs DOM click handlers directly to isolate model switching/pixel evidence from
Playwright's scrolling/actionability delays. Layout/input and physical GPU
performance are deliberately separate from this test."""
import json
import os
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
TRIAL = """id=>{
 const panel=document.getElementById('asset-preview'),button=document.querySelector('[data-preview="'+id+'"]');
 const fail=message=>{throw Error(id+': '+message)};
 button.click();
 const canvas=document.querySelector('#preview-canvas canvas');
 if(!canvas||panel.dataset.modelId!==id||panel.dataset.previewState!=='ready')fail('detailed preview not ready');
 if(window.catalogSweepCanvas&&window.catalogSweepCanvas!==canvas)fail('canvas replaced');
 window.catalogSweepCanvas=canvas;
 const gl=canvas.getContext('webgl2');
 if(!gl||gl.isContextLost())fail('WebGL 2 not available');
 function metrics(){
  const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
  const pixels=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  if(gl.getError()!==gl.NO_ERROR)fail('WebGL readback error');
  // A static, unoccluded background corner provides the reference; framing
  // reserves a margin. Require material/shape pixels as well as render counts.
  const ref=[pixels[0],pixels[1],pixels[2]],stride=4;let changed=0;
  for(let i=0;i<pixels.length;i+=stride){
   if(Math.abs(pixels[i]-ref[0])+Math.abs(pixels[i+1]-ref[1])+Math.abs(pixels[i+2]-ref[2])>20)changed++;
  }
  return {triangles:Number(panel.dataset.triangles),draws:Number(panel.dataset.draws),shapePixels:changed,width,height};
 }
 const high=metrics();document.getElementById('preview-turn').click();document.getElementById('preview-quality').click();
 if(panel.dataset.lod!=='low'||panel.dataset.modelId!==id)fail('reduced preview not ready');
 const low=metrics();
 if(high.triangles>3000||low.triangles>350)fail('catalog per-model triangle budget exceeded');
 if(high.draws>32||low.draws>18)fail('catalog per-model draw budget exceeded');
 if(!(high.triangles>low.triangles&&low.triangles>0&&high.draws>=low.draws&&low.draws>0))fail('non-decreasing LOD');
 if(!(high.shapePixels>20&&low.shapePixels>20))fail('blank pixel readback');
 return {id,high,low};
}"""

with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    baseline=None
    for viewport,opts in [('desktop',dict(viewport={'width':1366,'height':768})),
        ('touch',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2))]:
        ctx=browser.new_context(**opts);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(URL,wait_until='domcontentloaded');page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        page.locator('#continue').click();page.locator('#equipment-toggle').click()
        buttons=page.locator('#equipment-catalog [data-preview]')
        ids=buttons.evaluate_all('nodes=>nodes.map(n=>n.dataset.preview)')
        assert len(ids)==len(set(ids))==58
        readiness=page.locator('#equipment-catalog [data-asset-id]').evaluate_all('nodes=>nodes.map(n=>n.dataset.readiness)')
        assert len(readiness)==58
        results=[]
        for id in ids:
            result=page.evaluate(TRIAL,id);results.append(result)
            print(json.dumps({'viewport':viewport,**result}),flush=True)
        assert page.locator('#preview-canvas canvas').count()==1
        page.locator('#preview-close').click();assert page.locator('#preview-canvas canvas').count()==0
        assert not errors,errors
        counts={r['id']:{tier:{k:r[tier][k] for k in ('triangles','draws')} for tier in ('high','low')} for r in results}
        if baseline is None:
            baseline=counts
        else:
            assert counts==baseline, 'Desktop/touch rendered geometry differs'
        totals={tier:sum(r[tier]['triangles'] for r in results) for tier in ('high','low')}
        assert totals['low']<=.25*totals['high'],totals
        maxima={tier:{k:max(r[tier][k] for r in results) for k in ('triangles','draws')} for tier in ('high','low')}
        min_pixels=min(r[tier]['shapePixels'] for r in results for tier in ('high','low'))
        print(json.dumps({'viewport':viewport,'models':len(results),'same_canvas':True,'actual_nonblank_pixels':True,
            'triangle_totals':totals,'maxima':maxima,'min_shape_pixels':min_pixels,
            'reduction_percent':round(100*(1-totals['low']/totals['high']),2),'errors':errors}),flush=True)
        ctx.close()
    browser.close()
