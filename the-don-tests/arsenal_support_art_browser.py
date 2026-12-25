"""Real local-WebGL support utility preview and activation regression.
No hardware FPS or physical-controller claim; mobile uses emulated touch.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
OUT = os.getenv('THE_DON_SCREENSHOT_DIR')
IDS = ('echo', 'whisper', 'mender', 'lifeline')
READBACK = """() => {
 const panel=document.getElementById('asset-preview');
 const canvas=document.querySelector('#preview-canvas canvas');
 const gl=canvas.getContext('webgl2');
 if(!gl||gl.isContextLost())throw Error('WebGL context unavailable');
 const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
 gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 if(gl.getError()!==gl.NO_ERROR)throw Error('GL readback failed');
 let nonbackground=0;
 for(let i=0;i<pixels.length;i+=4){
  if(Math.abs(pixels[i]-pixels[0])+Math.abs(pixels[i+1]-pixels[1])+Math.abs(pixels[i+2]-pixels[2])>20)nonbackground++;
 }
 return {triangles:Number(panel.dataset.triangles),draws:Number(panel.dataset.draws),pixels:nonbackground};
}"""

with sync_playwright() as p:
    for label, role, episode, active, options in [
        ('desktop', 'don', 9, 'echo', {'viewport': {'width': 1366, 'height': 768}}),
        ('touch', 'ally', 1, 'lifeline', {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True, 'device_scale_factor': 2}),
    ]:
        browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
            headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context=browser.new_context(**options);page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(URL,wait_until='domcontentloaded');page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        page.locator('#play-'+role).click();page.locator('#choose').click()
        assert page.locator('#episode-grid button').count()==9
        page.locator('#episode-grid button').nth(episode-1).click()
        def press(selector):
            target=page.locator(selector)
            target.tap() if label=='touch' else target.click()
        # The default preview context does not preserve its drawing buffer
        # after compositing. Read synchronously after the real click handler
        # rather than changing renderer settings or relying on stale pixels.
        def render_press(selector):
            page.locator(selector).evaluate(
                "button=>{window.supportReadback=null;const read="+READBACK+";button.addEventListener('click',()=>{try{window.supportReadback=read()}catch(e){window.supportReadback={error:String(e)}}},{once:true})}")
            press(selector)
            result=page.evaluate("window.supportReadback")
            assert result and 'error' not in result,result
            return result
        for item in IDS:
            page.locator('#utility-select').select_option(item)
            high=render_press('#utility-preview')
            preview=page.locator('#asset-preview')
            assert preview.get_attribute('data-model-id')==item
            assert preview.get_attribute('data-preview-state')=='ready'
            if OUT:
                Path(OUT).mkdir(parents=True,exist_ok=True)
                page.locator('#preview-canvas').screenshot(path=str(Path(OUT)/f'{label}-{item}-high.png'))
            press('#preview-turn')
            low=render_press('#preview-quality')
            assert preview.get_attribute('data-lod')=='low'
            assert high['pixels']>20 and low['pixels']>20,(item,high,low)
            assert high['triangles']>low['triangles']>0 and high['draws']>=low['draws']>0
            if OUT:
                page.locator('#preview-canvas').screenshot(path=str(Path(OUT)/f'{label}-{item}-low.png'))
            press('#preview-close')
            assert page.locator('#preview-canvas canvas').count()==0
            print(json.dumps({'viewport':label,'role':role,'episode':episode,'asset':item,'high':high,'low':low}),flush=True)
        page.locator('#utility-select').select_option(active)
        press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        before=page.evaluate("TheDon.snapshot()");assert before['utility']['id']==active and before['mode']==role and before['episode']==episode
        if label=='touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("(charges)=>TheDon.snapshot().utility.charges===charges",arg=before['utility']['charges']-1)
        after=page.evaluate("TheDon.snapshot()")
        assert after['utility']['cooldown']>0 and after['progress']==before['progress']
        press('#pause')
        frozen=page.evaluate("TheDon.snapshot().utility.cooldown")
        page.wait_for_timeout(250)
        assert page.evaluate("TheDon.snapshot().utility.cooldown")==frozen
        assert not errors,errors
        print(json.dumps({'viewport':label,'role':role,'episode':episode,'activated':active,'remaining':after['utility']['charges'],'pause_frozen':True,'errors':errors}),flush=True)
        context.close();browser.close()
