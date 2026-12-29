"""Actual Chromium static PBR preview: real capture + synthetic stale PointerEvent.

Serves the unchanged assets from an isolated local candidate. Not a physical
mouse, pen, or phone test; no production service or campaign/map writes.
"""
import json
import os
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0]
HTML = """<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>#host canvas{touch-action:pan-y pinch-zoom;display:block}</style><body><button id="opener">Inspect</button><section id="panel" hidden>
<h2 id="title"></h2><div id="host" style="touch-action:pan-y"></div>
<button id="turn">Turn</button><button id="turn-reverse">Reverse</button>
<button id="turn-reset">Reset</button><button id="quality">Detail</button>
<div id="stats"></div><button id="close">Close</button></section>
<script type="module">
import {createAssetPreview} from './arsenal-preview.js';
const $=id=>document.getElementById(id);
const panel=$('panel'),host=$('host'),opener=$('opener');
const p=createAssetPreview(Object.fromEntries(['panel','host','title','turn','quality','stats','close'].map(k=>[k,$(k)])));
opener.onclick=()=>p.show(new URL(location.href).searchParams.get('model'),opener);
host.addEventListener('pointerdown',e=>window.pointerSeen=e.pointerId);
window.events=[];for(const t of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(t,e=>window.events.push([t,e.pointerId,e.buttons,e.clientX,e.clientY]),true);
window.fixtureReady=true;
</script></body>"""

with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for viewport, model, options in [
        ('desktop','iris',{'viewport':{'width':900,'height':700}}),
        ('touch-emulated','deepwatch',{'viewport':{'width':390,'height':844},'has_touch':True,'is_mobile':True,'device_scale_factor':2})]:
        with browser.new_context(**options) as ctx:
            page=ctx.new_page()
            errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
            page.route('**/arsenal-primary-fixture.html?*',lambda route:route.fulfill(status=200,content_type='text/html',body=HTML))
            page.goto(ROOT+'/arsenal-primary-fixture.html?model='+model)
            page.wait_for_function('window.fixtureReady')
            page.locator('#opener').click()
            panel=page.locator('#panel'); canvas=page.locator('#host canvas')
            assert panel.get_attribute('data-preview-state')=='ready'
            assert panel.get_attribute('data-model-id')==model
            high=int(panel.get_attribute('data-triangles'))
            box=canvas.bounding_box()
            x,y=round(box['x']+box['width']/2),round(box['y']+box['height']/2)
            session=ctx.new_cdp_session(page) if viewport=='touch-emulated' else None
            def start():
                if session:
                    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
                else:
                    page.mouse.move(x,y);page.mouse.down()
            def end():
                if session:
                    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                else:
                    page.mouse.up()
            start()
            try:
                assert canvas.evaluate('(el)=>el.hasPointerCapture(window.pointerSeen)'), 'real browser press must acquire capture'
                # Model receives a stale movement before cancellation notification.
                # Actual native capture is present; the stale movement is synthetic.
                stale=canvas.evaluate("""(el,{x,y,buttons,kind})=>{
                    const pointerId=window.pointerSeen;
                    el.dispatchEvent(new PointerEvent('pointermove',{pointerId,pointerType:kind,
                      isPrimary:true,clientX:x+72,clientY:y,buttons,bubbles:true}));
                    return el.hasPointerCapture(pointerId);
                }""",{'x':x,'y':y,'buttons':0 if session else 2,'kind':'touch' if session else 'mouse'})
                assert not stale, 'primary-contact loss must cancel retained capture'
                assert panel.get_attribute('data-rotation')=='0', 'stale pointer must not rotate'
                assert int(panel.get_attribute('data-triangles'))==high and canvas.count()==1
            finally:
                end()
            # Fresh contact on the same real canvas still turns.
            page.wait_for_timeout(150)
            start()
            try:
                assert canvas.evaluate('(el)=>el.hasPointerCapture(window.pointerSeen)'), page.evaluate('window.events')
                if session:
                    for i in range(1,9):
                        session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+79*i/8,'y':y,'id':1}]})
                else:
                    page.mouse.move(x+79,y,steps=8)
                page.wait_for_function("document.getElementById('panel').dataset.rotation==='90'",timeout=5000)
            finally:
                end()
            page.locator('#quality').click()
            low=int(panel.get_attribute('data-triangles'))
            assert 0<low<high and panel.get_attribute('data-rotation')=='90'
            page.locator('#close').click()
            assert panel.is_hidden() and canvas.count()==0 and not errors,errors
            print(json.dumps({'viewport':viewport,'model':model,'triangles':[high,low],
                             'actualWebGL':True,'realPointerCapture':True,'syntheticStaleMoveRejected':True,
                             'freshContact':True,'cleanup':True}),flush=True)
    browser.close()
