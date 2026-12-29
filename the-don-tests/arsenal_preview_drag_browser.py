"""Actual WebGL and pointer routing on the locker/hangar; desktop and touch emulation, not physical devices."""
import json
import os
from playwright.sync_api import sync_playwright

ROOT = os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0]

def swipe(page, session, canvas, dx, dy=0):
    canvas.scroll_into_view_if_needed()
    box = canvas.bounding_box()
    x, y = round(box['x'] + box['width']/2), round(box['y'] + box['height']/2)
    if session:
        def touch(kind, x, y):
            session.send('Input.dispatchTouchEvent', {'type':kind,
                'touchPoints':[] if kind=='touchEnd' else [{'x':x,'y':y,'id':1}]})
        touch('touchStart',x,y)
        for i in range(1,9):
            touch('touchMove',x+dx*i/8,y+dy*i/8)
        touch('touchEnd',x+dx,y+dy)
    else:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+dx,y+dy,steps=8)
        page.mouse.up()

with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for viewport,role,options in [
        ('desktop','don',dict(viewport={'width':1366,'height':768})),
        ('touch','ally',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
        for route in ['locker','hangar']:
            ctx=browser.new_context(**options)
            page=ctx.new_page()
            errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
            session=ctx.new_cdp_session(page) if viewport=='touch' else None
            if route=='locker':
                page.goto(ROOT+'/index.html')
                page.wait_for_function("document.body.dataset.ready==='true'")
                page.locator('#play-'+role).click()
                page.locator('#choose').click()
                assert page.locator('#episode-grid button').count()==9
                page.locator('#episode-grid button').nth(8).click()
                page.locator('#utility-select').select_option('iris')
                trigger=page.locator('#utility-preview')
                panel=page.locator('#asset-preview')
                canvas=page.locator('#preview-canvas canvas')
                turn=page.locator('#preview-turn')
                quality=page.locator('#preview-quality')
                close=page.locator('#preview-close')
                expected='iris'
            else:
                page.goto(ROOT+f'/mobility.html?vehicle=deepwatch&role={role}&episode=9')
                page.wait_for_function("document.body.dataset.ready==='true'")
                assert page.locator('#episode option').count()==9
                assert page.locator('#role').input_value()==role
                trigger=page.locator('#inspect-vehicle')
                panel=page.locator('#vehicle-inspection')
                canvas=page.locator('#vehicle-preview-canvas canvas')
                turn=page.locator('#vehicle-preview-turn')
                quality=page.locator('#vehicle-preview-quality')
                close=page.locator('#vehicle-preview-close')
                expected='deepwatch'
            trigger.click()
            panel.wait_for(state='visible')
            assert panel.get_attribute('data-model-id')==expected
            assert panel.get_attribute('data-rotation')=='0'
            assert canvas.count()==1
            assert 'pan-y' in canvas.evaluate('(el)=>getComputedStyle(el).touchAction')
            high=int(panel.get_attribute('data-triangles'))
            assert high>0
            if viewport=='desktop':
                # Focus entered the preview heading by explicit inspection.
                page.keyboard.press('ArrowLeft')
                assert panel.get_attribute('data-rotation')=='315'
                page.keyboard.press('ArrowRight')
                assert panel.get_attribute('data-rotation')=='0'
                page.keyboard.press('ArrowRight')
                assert panel.get_attribute('data-rotation')=='45'
                page.keyboard.press('Home')
                assert panel.get_attribute('data-rotation')=='0'
            reverse=panel.locator('button[id$="-turn-reverse"]')
            reset=panel.locator('button[id$="-turn-reset"]')
            action = lambda button: button.tap() if viewport=='touch' else button.click()
            action(reverse)
            assert panel.get_attribute('data-rotation')=='315'
            action(reset)
            assert panel.get_attribute('data-rotation')=='0'
            # Same canvas and exact geometry counters while changing view.
            assert canvas.count()==1 and int(panel.get_attribute('data-triangles'))==high
            swipe(page,session,canvas,79)
            assert panel.get_attribute('data-rotation')=='90'
            assert int(panel.get_attribute('data-triangles'))==high
            if viewport=='desktop':
                # Releasing the primary button while the secondary button
                # remains down sends pointermove, not necessarily pointerup.
                # Suppress only the native context menu for deterministic
                # browser automation; do not fake pointer events or capture.
                canvas.evaluate("(el)=>el.addEventListener('contextmenu',e=>e.preventDefault())")
                canvas.scroll_into_view_if_needed()
                box=canvas.bounding_box()
                x,y=round(box['x']+box['width']/2),round(box['y']+box['height']/2)
                page.mouse.move(x,y)
                page.mouse.down(button='left')
                page.mouse.down(button='right')
                page.mouse.move(x+42,y,steps=4)
                assert panel.get_attribute('data-rotation')=='135'
                page.mouse.up(button='left')
                page.mouse.move(x+90,y,steps=4)
                assert panel.get_attribute('data-rotation')=='135', 'secondary-only movement must not turn the model'
                page.mouse.up(button='right')
                swipe(page,session,canvas,-42)
                assert panel.get_attribute('data-rotation')=='90', 'new primary drag must work'
            swipe(page,session,canvas,-42)
            assert panel.get_attribute('data-rotation')=='45'
            swipe(page,session,canvas,5)
            assert panel.get_attribute('data-rotation')=='45'
            turn.click()
            assert panel.get_attribute('data-rotation')=='90'
            quality.click()
            assert panel.get_attribute('data-rotation')=='90'
            low=int(panel.get_attribute('data-triangles'))
            assert 0<low<high
            swipe(page,session,canvas,0,44)
            assert panel.get_attribute('data-rotation')=='90'
            # A vertical scroll may drift sideways past one turn detent.
            swipe(page,session,canvas,45,76)
            assert panel.get_attribute('data-rotation')=='90'
            assert canvas.count()==1
            retained=canvas.element_handle()
            # The exact existing canvas, orientation and reduced model stay
            # selected when re-opening the same live inspection.
            trigger.click()
            assert panel.get_attribute('data-rotation')=='90'
            assert panel.get_attribute('data-lod')=='low'
            assert int(panel.get_attribute('data-triangles'))==low
            assert canvas.evaluate('(el, old)=>el===old',retained)
            latest=trigger
            if route=='locker':
                page.locator('#equipment-toggle').click()
                latest=page.locator('[data-preview="iris"]')
                latest.click()
                assert trigger.get_attribute('aria-expanded')=='false'
                assert latest.get_attribute('aria-expanded')=='true'
                assert panel.get_attribute('data-rotation')=='90'
                assert panel.get_attribute('data-lod')=='low'
                assert int(panel.get_attribute('data-triangles'))==low
                assert canvas.evaluate('(el, old)=>el===old',retained)
            close.click()
            assert panel.is_hidden() and canvas.count()==0
            assert latest.get_attribute('aria-expanded')=='false'
            assert latest.evaluate('(el)=>document.activeElement===el')
            assert trigger.get_attribute('aria-expanded')=='false'
            trigger.click()
            assert panel.get_attribute('data-rotation')=='0'
            close.click()
            assert canvas.count()==0 and not errors,errors
            if route=='hangar':
                assert page.evaluate('TheDonMobility.snapshot()') is None
            else:
                snap=page.evaluate('TheDon.snapshot()')
                assert (snap['mode'],snap['episode'],snap['screen'])==(role,9,'briefing')
            print(json.dumps({'viewport':viewport,'role':role,'route':route,'model':expected,'triangles':[high,low],'pointer_turns':True,'explicit_reverse_reset':True,'scroll_intent':True,'keyboard_turns':viewport=='desktop','cleanup':True,'same_model_reopen':True,'primary_chord_release':viewport=='desktop'}),flush=True)
            ctx.close()
    browser.close()
