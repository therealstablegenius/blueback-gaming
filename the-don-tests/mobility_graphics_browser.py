"""Exercise actual WebGL interruption on desktop and touch-emulated mobile.
Requires Chromium/WebGL_lose_context; no physical-device claim."""
import os, json
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
INIT="""window.virtualPad={buttons:[],axes:[0,0]};
Object.defineProperty(navigator,'getGamepads',{value:()=>[{
 index:0,id:'Graphics recovery test pad',mapping:'standard',connected:true,axes:virtualPad.axes,
 buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:+virtualPad.buttons.includes(i)}))
}]});
window.operationDraws=0;
for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
  const original=WebGL2RenderingContext.prototype[name];
  WebGL2RenderingContext.prototype[name]=function(...args){
    if(this.canvas.closest('#scene'))window.operationDraws++;
    return original.apply(this,args);
  };
}
"""
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for name,role,opts in [('desktop','ally',dict(viewport={'width':1366,'height':768})),('touch','don',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
        ctx=browser.new_context(**opts);page=ctx.new_page();page.add_init_script(INIT);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(URL+'?vehicle=deepwatch&episode=9&role='+role)
        page.wait_for_function("document.body.dataset.ready==='true'")
        page.locator('#start').click();page.wait_for_function("TheDonMobility.snapshot()?.status==='playing' && TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        page.wait_for_function("document.getElementById('controller-status').textContent==='Controller ready'")
        # Both physical key and virtual pad are latched before interruption.
        page.keyboard.down('ArrowRight')
        page.evaluate("virtualPad.axes=[1,-1]; window.originalCanvas=document.querySelector('#scene canvas'); window.lossExt=originalCanvas.getContext('webgl2').getExtension('WEBGL_lose_context')")
        assert page.evaluate('!!window.lossExt'), 'WEBGL_lose_context unavailable'
        page.evaluate("lossExt.loseContext()")
        page.wait_for_function("document.getElementById('graphics-status').dataset.phase==='lost' && TheDonMobility.snapshot().status==='paused'")
        frozen=page.evaluate('TheDonMobility.snapshot()')
        assert page.locator('#pause').is_disabled() and page.locator('#camera').is_disabled() and page.locator('#aux').is_disabled()
        assert page.evaluate('TheDonMobility.graphics()') is None
        page.keyboard.press('Escape');page.evaluate('virtualPad.buttons=[9]')
        page.wait_for_timeout(350)
        assert page.evaluate('TheDonMobility.snapshot()')==frozen
        before_restore=page.evaluate('operationDraws')
        page.evaluate('lossExt.restoreContext()')
        page.wait_for_function("document.getElementById('graphics-status').dataset.phase==='ready' && TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        page.wait_for_function('prior=>operationDraws>prior',arg=before_restore,timeout=5000)
        # Context restore must draw the frozen view once, not restart its
        # continuous rendering loop. Verify actual WebGL API invocations.
        page.wait_for_timeout(350)
        restored=page.evaluate('operationDraws')
        page.wait_for_timeout(400)
        assert page.evaluate('operationDraws')==restored, 'paused recovery should be static'
        assert page.evaluate('TheDonMobility.snapshot()')==frozen
        assert page.evaluate("document.querySelector('#scene canvas')===originalCanvas")
        assert not page.locator('#pause').is_disabled()
        old_size=page.evaluate('[originalCanvas.width,originalCanvas.height]')
        page.set_viewport_size({'width':844,'height':390} if name=='touch' else {'width':1200,'height':740})
        page.wait_for_function("size=>originalCanvas.width!==size[0] || originalCanvas.height!==size[1]",arg=old_size)
        page.wait_for_function("prior=>operationDraws>prior",arg=restored)
        resized=page.evaluate('operationDraws')
        page.wait_for_timeout(400)
        assert page.evaluate('operationDraws')==resized, 'paused resize must settle'
        assert page.evaluate('TheDonMobility.snapshot()')==frozen
        # Explicit camera and lighting changes update the frozen state on
        # demand (without applying any movement or auxiliary command).
        page.locator('#camera').click()
        page.wait_for_function("prior=>operationDraws>prior",arg=resized)
        camera_draws=page.evaluate('operationDraws')
        page.locator('#lights').click()
        page.wait_for_function("prior=>operationDraws>prior",arg=camera_draws)
        changed=page.evaluate('operationDraws')
        page.wait_for_timeout(400)
        assert page.evaluate('operationDraws')==changed, 'paused inspection must settle'
        inspected=page.evaluate('TheDonMobility.snapshot()')
        assert inspected['view']!=frozen['view'] and inspected['lights']!=frozen['lights']
        assert dict(inspected,view=frozen['view'],lights=frozen['lights'])==frozen
        assert page.evaluate("document.querySelector('#scene canvas')===originalCanvas")
        page.keyboard.up('ArrowRight')
        page.evaluate('virtualPad.axes=[0,0];virtualPad.buttons=[]')
        page.wait_for_function("document.getElementById('controller-status').textContent==='Controller ready'")
        page.locator('#pause').click();page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
        page.wait_for_function("z=>TheDonMobility.snapshot().player.z<z",arg=frozen['player']['z'])
        assert page.locator('#graphics-status').is_hidden()
        assert page.evaluate('TheDonMobility.snapshot().auxUses')==frozen['auxUses']
        # Manual pause also settles; explicit resume re-enables live draws.
        page.locator('#pause').click()
        page.wait_for_function("TheDonMobility.snapshot().status==='paused'")
        page.wait_for_timeout(250)
        manual=page.evaluate('TheDonMobility.snapshot()')
        manual_draws=page.evaluate('operationDraws')
        page.wait_for_timeout(400)
        assert page.evaluate('operationDraws')==manual_draws and page.evaluate('TheDonMobility.snapshot()')==manual
        page.locator('#pause').click()
        page.wait_for_function("z=>TheDonMobility.snapshot().player.z<z",arg=manual['player']['z'])
        assert page.evaluate('operationDraws')>manual_draws
        # Player may exit even if a second interruption cannot recover.
        page.evaluate('lossExt.loseContext()')
        page.wait_for_function("document.getElementById('graphics-status').dataset.phase==='lost'")
        page.locator('#reset').click();assert page.locator('#hangar').is_visible() and page.locator('#scene canvas').count()==0
        assert page.locator('#graphics-status').is_hidden()
        page.locator('#start').click();page.wait_for_function("TheDonMobility.snapshot()?.status==='playing' && TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        assert page.evaluate("document.querySelector('#scene canvas')!==originalCanvas")
        assert not errors,errors
        print(json.dumps({'viewport':name,'role':role,'actual_webgl_loss':True,'paused_state_preserved':True,'same_canvas_recovery':True,'explicit_resume':True,'paused_restore_draws':restored-before_restore,'paused_resize_draws':resized-restored,'paused_camera_draws':camera_draws-resized,'paused_light_draws':changed-camera_draws,'idle_draws':0,'manual_pause_static':True,'exit_and_relaunch':True}),flush=True)
        ctx.close()
    browser.close()
