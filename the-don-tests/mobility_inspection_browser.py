"""Real WebGL hangar inspection, accessible input and teardown; no physical-device claim."""
import json
import os
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0] + '/mobility.html'
INIT = """window.virtualPad={buttons:[]}; Object.defineProperty(navigator,'getGamepads',{value:()=>[{
 index:0,id:'Inspection test pad',mapping:'standard',connected:true,axes:[0,0],
 buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:+virtualPad.buttons.includes(i)}))
}]});"""
CRAFT = ['zephyr','wren','cloudline','kite','petal','tideglide','cairn','deepwatch']

with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for viewport,role,options in [
        ('desktop','don',dict(viewport={'width':1366,'height':768})),
        ('touch','ally',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)),
        ('landscape','don',dict(viewport={'width':844,'height':390},has_touch=True,is_mobile=True))]:
        ctx=browser.new_context(**options)
        page=ctx.new_page();page.add_init_script(INIT)
        errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(URL+f'?vehicle=zephyr&episode=9&role={role}')
        page.wait_for_function("document.body.dataset.ready==='true' && document.getElementById('controller-status').textContent==='Controller ready'")
        trigger=page.locator('#inspect-vehicle');panel=page.locator('#vehicle-inspection')
        canvas=page.locator('#vehicle-preview-canvas canvas')
        assert panel.is_hidden() and canvas.count()==0
        assert page.evaluate('TheDonMobility.snapshot()') is None
        metrics=[]
        for craft in CRAFT:
            page.locator(f'[data-craft={craft}]').click()
            assert panel.is_hidden() and canvas.count()==0
            if viewport=='desktop': trigger.press('Enter')
            else: trigger.tap()
            page.wait_for_function("(id)=>document.getElementById('vehicle-inspection').dataset.modelId===id",arg=craft)
            assert panel.get_attribute('data-preview-state')=='ready'
            assert trigger.get_attribute('aria-expanded')=='true'
            assert page.evaluate("document.activeElement.id==='vehicle-preview-title'")
            assert canvas.count()==1 and page.locator('#scene canvas').count()==0
            high=int(panel.get_attribute('data-triangles'));draws=int(panel.get_attribute('data-draws'))
            assert high>0 and draws>0
            page.locator('#vehicle-preview-quality').click()
            low=int(panel.get_attribute('data-triangles'));assert low<high
            page.locator('#vehicle-preview-turn').click()
            assert panel.get_attribute('data-lod')=='low'
            assert page.evaluate("document.getElementById('vehicle-inspection').scrollWidth <= document.getElementById('vehicle-inspection').clientWidth+1")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            metrics.append({'craft':craft,'triangles':[high,low],'draws':draws})
        page.locator('#vehicle-preview-title').focus()
        page.evaluate('virtualPad.buttons=[13]')
        page.wait_for_function("document.activeElement.id==='vehicle-preview-close'")
        page.evaluate('virtualPad.buttons=[]');page.wait_for_timeout(100)
        page.evaluate('virtualPad.buttons=[1]')
        page.wait_for_function("document.getElementById('vehicle-inspection').hidden")
        assert page.evaluate("document.activeElement.id==='inspect-vehicle'")
        assert trigger.get_attribute('aria-expanded')=='false' and canvas.count()==0
        page.evaluate('virtualPad.buttons=[]');page.wait_for_timeout(100)
        trigger.click()
        page.wait_for_function("document.getElementById('vehicle-inspection').dataset.modelId==='deepwatch'")
        page.locator('#fleet-order').select_option('pace')
        assert panel.get_attribute('data-model-id')=='deepwatch' and canvas.count()==1
        page.locator('[data-group=ground]').click()
        assert panel.is_hidden() and canvas.count()==0
        page.locator('[data-craft=cairn]').click();trigger.click()
        page.wait_for_function("document.getElementById('vehicle-inspection').dataset.modelId==='cairn'")
        page.locator('#start').click()
        page.wait_for_function("TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        snap=page.evaluate("TheDonMobility.snapshot()")
        assert (snap['id'],snap['episode'],snap['role'])==('cairn',9,role)
        assert canvas.count()==0 and page.locator('#scene canvas').count()==1
        page.locator('#reset').click()
        assert panel.is_hidden() and canvas.count()==0 and page.locator('#scene canvas').count()==0
        assert not errors,errors
        print(json.dumps({'viewport':viewport,'role':role,'preview':metrics,'controller_close':True,'operation_handoff':True}),flush=True)
        ctx.close()
    browser.close()
