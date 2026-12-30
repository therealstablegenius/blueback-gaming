"""Real Chromium WebGL / touch-emulation regression on the locker and hangar.

Native initial and second touches via CDP; also inject a secondary pointer and
stale move before browser cancellation to verify the actual application guard.
No real phone, pinch-zoom efficacy, or map/gameplay test is implied.
"""
import json
import os
from playwright.sync_api import sync_playwright

ROOT = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0]
ROUTES = os.getenv('THE_DON_MULTITOUCH_ROUTES', 'locker,hangar').split(',')

with sync_playwright() as p:
    browser = p.chromium.launch(
        **({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
        headless=True, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for route in ROUTES:
        with browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2) as ctx:
            page = ctx.new_page()
            page.set_default_timeout(20000)
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            session = ctx.new_cdp_session(page)
            if route == 'locker':
                page.goto(ROOT+'/index.html')
                page.wait_for_function("document.body.dataset.ready==='true'")
                page.locator('#play-ally').click()
                page.locator('#choose').click()
                assert page.locator('#episode-grid button').count() == 9
                page.locator('#episode-grid button').nth(8).click()
                page.locator('#utility-select').select_option('iris')
                opener = page.locator('#utility-preview')
                panel = page.locator('#asset-preview')
                canvas = page.locator('#preview-canvas canvas')
                quality = page.locator('#preview-quality')
                close = page.locator('#preview-close')
                model = 'iris'
            else:
                page.goto(ROOT+'/mobility.html?vehicle=deepwatch&role=don&episode=9')
                page.wait_for_function("document.body.dataset.ready==='true'")
                assert page.locator('#episode option').count() == 9 and page.locator('#role').input_value() == 'don'
                opener = page.locator('#inspect-vehicle')
                panel = page.locator('#vehicle-inspection')
                canvas = page.locator('#vehicle-preview-canvas canvas')
                quality = page.locator('#vehicle-preview-quality')
                close = page.locator('#vehicle-preview-close')
                model = 'deepwatch'
            opener.click()
            assert panel.get_attribute('data-preview-state') == 'ready'
            assert panel.get_attribute('data-model-id') == model
            high = int(panel.get_attribute('data-triangles'))
            quality.click()
            low = int(panel.get_attribute('data-triangles'))
            assert 0 < low < high
            canvas.scroll_into_view_if_needed()
            # Keep capture and original pointer IDs observable in real DOM.
            canvas.evaluate("""el=>{
                window.firstTouch=null;window.secondTouch=null;
                el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary)window.firstTouch=e.pointerId});
                document.addEventListener('pointerdown',e=>{
                    if(e.pointerType==='touch'&&!e.isPrimary)window.secondTouch={id:e.pointerId,captured:el.hasPointerCapture(window.firstTouch),prevented:e.defaultPrevented}
                });
            }""")
            box = canvas.bounding_box()
            x,y = round(box['x']+box['width']*.35),round(box['y']+box['height']*.5)
            def point(a,b,id):
                return {'x':a,'y':b,'id':id}
            def touch(kind,points):
                session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
            def capture():
                return canvas.evaluate('el=>el.hasPointerCapture(window.firstTouch)')
            def settle():
                page.wait_for_timeout(200)
            # Deterministic early secondary contact on the containing document.
            # Native capture is held; the secondary contact and delayed move
            # are injected, before the browser itself could cancel the pinch.
            touch('touchStart',[point(x,y,1)])
            try:
                assert capture(), 'native initial touch must acquire capture'
                result = canvas.evaluate("""(el,{x,y})=>{
                    const id=window.firstTouch;
                    const other=new PointerEvent('pointerdown',{pointerType:'touch',pointerId:id+100,isPrimary:false,bubbles:true,cancelable:true,buttons:1,clientX:x+100,clientY:y});
                    document.body.dispatchEvent(other);
                    const held=el.hasPointerCapture(id);
                    el.dispatchEvent(new PointerEvent('pointermove',{pointerType:'touch',pointerId:id,isPrimary:true,bubbles:true,buttons:1,clientX:x+72,clientY:y}));
                    return {held,prevented:other.defaultPrevented};
                }""",{'x':x,'y':y})
                assert not result['held'], 'secondary touch must immediately release the first capture'
                assert not result['prevented'], 'must preserve browser pinch/scroll defaults'
                assert panel.get_attribute('data-rotation') == '0'
            finally:
                touch('touchEnd',[])
            settle()
            # Native CDP two-contact gesture on the existing canvas.
            touch('touchStart',[point(x,y,1)])
            try:
                assert capture()
                touch('touchStart',[point(x,y,1),point(x+75,y,2)])
                assert not capture(), 'native second finger must release turn capture'
                assert page.evaluate('window.secondTouch!==null&&!window.secondTouch.captured&&!window.secondTouch.prevented')
                touch('touchMove',[point(x-24,y,1),point(x+100,y,2)])
                settle()
                assert panel.get_attribute('data-rotation') == '0'
            finally:
                touch('touchEnd',[])
            settle()
            # Re-evaluate position (browser may have scrolled/zoomed).
            canvas.scroll_into_view_if_needed()
            box=canvas.bounding_box()
            x,y=round(box['x']+box['width']*.35),round(box['y']+box['height']*.5)
            touch('touchStart',[point(x,y,3)])
            try:
                assert capture()
                for i in range(1,9):
                    touch('touchMove',[point(x+79*i/8,y,3)])
                page.wait_for_function("(el)=>el.dataset.rotation==='90'",arg=panel.element_handle(),timeout=5000)
            finally:
                touch('touchEnd',[])
            assert panel.get_attribute('data-lod')=='low'
            assert int(panel.get_attribute('data-triangles'))==low and canvas.count()==1
            close.click()
            assert panel.is_hidden() and canvas.count()==0
            assert opener.get_attribute('aria-expanded')=='false' and not errors,errors
            print(json.dumps({'route':route,'model':model,'highTriangles':high,'lowTriangles':low,
                'nativeTwoContacts':True,'earlySecondaryCaptureReleased':True,'staleMoveRejected':True,
                'freshTouchTurns':True,'cleanup':True}),flush=True)
    browser.close()
