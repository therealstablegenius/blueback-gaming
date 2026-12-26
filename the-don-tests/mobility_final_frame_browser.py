"""Real WebGL recovery behind a completed course; no hardware performance claim."""
import json, os
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
INIT="""window.finalSceneDraws=0; window.courseWrites=0;
for (const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
  const original=WebGL2RenderingContext.prototype[name];
  WebGL2RenderingContext.prototype[name]=function(...args) {
    if(this.canvas.closest('#scene'))window.finalSceneDraws++;
    return original.apply(this,args);
  };
}
const setItem=Storage.prototype.setItem;
Storage.prototype.setItem=function(...args){
  window.courseWrites++;
  return setItem.apply(this,args);
};"""
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,role,episode,options in [('desktop','don',1,dict(viewport={'width':1000,'height':700})),('touch','ally',9,dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
        if os.getenv('THE_DON_FINAL_FRAME_VIEWPORT') not in (None,label):continue
        ctx=browser.new_context(**options);page=ctx.new_page();page.add_init_script(INIT);errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(URL+f'?vehicle=solstice&episode={episode}&role={role}')
        page.wait_for_function("document.body.dataset.ready==='true'")
        page.locator('#quality').select_option('reduced');page.locator('#start').click()
        page.wait_for_function("TheDonMobility.snapshot()?.status==='playing' && TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        page.keyboard.down('Equal');page.wait_for_timeout(900);page.keyboard.up('Equal')
        page.wait_for_function("TheDonMobility.snapshot()?.status==='complete'",timeout=120000)
        assert page.locator('#result').is_visible()
        assert page.locator('#result-checkpoints li').count()==5
        frozen=page.evaluate('TheDonMobility.snapshot()')
        debrief=page.locator('#result-checkpoints').inner_text()
        writes=page.evaluate('courseWrites')
        assert writes==1,writes
        before=page.evaluate('finalSceneDraws')
        assert before>0
        page.wait_for_timeout(300)
        assert page.evaluate('finalSceneDraws')==before,'complete course should be static'
        page.evaluate("""window.originalCanvas=document.querySelector('#scene canvas');
          window.lossExt=originalCanvas.getContext('webgl2').getExtension('WEBGL_lose_context');
          if(!lossExt)throw Error('WEBGL_lose_context unavailable');lossExt.loseContext()""")
        page.wait_for_function("document.getElementById('graphics-status').dataset.phase==='lost'")
        assert page.locator('#retry').is_disabled()
        assert page.evaluate('TheDonMobility.graphics()') is None
        assert page.evaluate('TheDonMobility.snapshot()')==frozen
        page.evaluate('lossExt.restoreContext()')
        page.wait_for_function("document.getElementById('graphics-status').dataset.phase==='ready'",timeout=30000)
        page.wait_for_function("prior=>finalSceneDraws>prior && TheDonMobility.graphics()?.drawCalls>0",arg=before,timeout=5000)
        restored=page.evaluate('finalSceneDraws')
        page.wait_for_timeout(400)
        assert page.evaluate('finalSceneDraws')==restored,'only one completed-scene draw is needed'
        assert page.evaluate("document.querySelector('#scene canvas')===originalCanvas")
        assert page.evaluate('TheDonMobility.snapshot()')==frozen and page.evaluate('courseWrites')==writes
        assert page.locator('#result-checkpoints').inner_text()==debrief and not page.locator('#retry').is_disabled()
        # A real resize clears the drawing buffer even though the context remains
        # healthy. Rotate the emulated mobile viewport while the debrief is open.
        old_size=page.evaluate("[originalCanvas.width,originalCanvas.height]")
        page.set_viewport_size({'width':844,'height':390} if label=='touch' else {'width':1200,'height':740})
        page.wait_for_function("size=>originalCanvas.width!==size[0] || originalCanvas.height!==size[1]",arg=old_size)
        page.wait_for_function("prior=>finalSceneDraws>prior && TheDonMobility.graphics()?.drawCalls>0",arg=restored,timeout=5000)
        resized=page.evaluate('finalSceneDraws')
        page.wait_for_timeout(400)
        assert page.evaluate('finalSceneDraws')==resized,'resize must not start continuous rendering'
        assert page.evaluate('TheDonMobility.snapshot()')==frozen and page.evaluate('courseWrites')==writes
        assert page.locator('#result-checkpoints').inner_text()==debrief
        assert page.evaluate("document.querySelector('#scene canvas')===originalCanvas")
        page.locator('#retry').click()
        page.wait_for_function("TheDonMobility.snapshot()?.status==='playing' && TheDonMobility.graphics()?.drawCalls>0")
        assert page.evaluate('courseWrites')==writes
        assert not errors,errors
        print(json.dumps({'viewport':label,'role':role,'episode':episode,'completed_rings':5,'actual_context_restored':True,'new_draws':restored-before,'static_after_redraw':True,'resize_draws':resized-restored,'static_after_resize':True,'record_writes':writes,'replay':True}),flush=True)
        ctx.close()
    browser.close()
