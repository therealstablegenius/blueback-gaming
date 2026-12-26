"""Real WebGL hangar support-course discovery, selection and handoff.
Virtual controller and touch emulation are not physical-device tests."""
import json
import os
from playwright.sync_api import sync_playwright

BASE = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0]
URL = BASE + '/mobility.html'
EXPECTED = {
    'cairn':'Escort check-ins','bastion':'Supply deliveries','apricot':'Aid rendezvous',
    'stoneback':'Inspection relays','mosaic':'Survey reports','silt':'Rescue check-ins',
    'puffer':'Water surveys','albatross':'Supply deliveries','bluehaven':'Offshore check-ins','roadrunner':'Environment reports','breakwater':'Harbor check-ins','tideway':'Shoreline relief relays'
}
INIT = """window.virtualPad={buttons:[]}; Object.defineProperty(navigator,'getGamepads',{value:()=>[{
index:0,id:'Support course test pad',mapping:'standard',connected:true,axes:[0,0],
buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:+virtualPad.buttons.includes(i)}))
}]});"""
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for viewport,role,opts in [('desktop','don',dict(viewport={'width':1366,'height':768})),
        ('touch','ally',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
        ctx=browser.new_context(**opts);page=ctx.new_page();page.add_init_script(INIT)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(URL+f'?vehicle=cairn&episode=9&role={role}')
        page.wait_for_function("document.body.dataset.ready==='true' && document.getElementById('controller-status').textContent==='Controller ready'")
        initial=page.evaluate('JSON.stringify(localStorage)')
        panel=page.locator('#vehicle-inspection');trigger=page.locator('#inspect-vehicle');group=page.locator('[data-group=relief]')
        assert page.locator('#fleet button').count()==33
        trigger.click();page.wait_for_function("document.getElementById('vehicle-inspection').dataset.modelId==='cairn'")
        page.evaluate("window.firstSupportCanvas=document.querySelector('#vehicle-preview-canvas canvas')")
        if viewport=='desktop':
            group.focus();page.evaluate('virtualPad.buttons=[0]')
            page.wait_for_function("document.querySelector('[data-group=relief]').getAttribute('aria-pressed')==='true'")
            page.evaluate('virtualPad.buttons=[]')
        else: group.tap()
        assert group.get_attribute('aria-pressed')=='true'
        assert page.locator('#fleet-count').inner_text()=='12 craft'
        assert page.evaluate("window.firstSupportCanvas===document.querySelector('#vehicle-preview-canvas canvas')")
        actual=page.locator('#fleet button').evaluate_all("nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.craft,n.querySelector('.fleet-support').textContent]))")
        assert actual==EXPECTED,(actual,EXPECTED)
        for order in ['pace','steering','untried','catalog']:
            page.locator('#fleet-order').select_option(order)
            assert page.locator('#fleet [aria-pressed=true]').get_attribute('data-craft')=='cairn'
            assert page.evaluate("window.firstSupportCanvas===document.querySelector('#vehicle-preview-canvas canvas')")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('[data-craft=silt]').click();assert panel.is_hidden()
        assert page.locator('#selected-name').inner_text()=='Silt Rescue Skiff'
        trigger.click();page.wait_for_function("document.getElementById('vehicle-inspection').dataset.modelId==='silt'")
        assert page.evaluate('JSON.stringify(localStorage)')==initial
        page.locator('#start').click();page.wait_for_function("TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        snap=page.evaluate('TheDonMobility.snapshot()')
        assert (snap['id'],snap['episode'],snap['role'])==('silt',9,role)
        assert page.locator('#vehicle-preview-canvas canvas').count()==0
        page.locator('#reset').click();assert page.locator('#fleet button').count()==12
        assert page.locator('#scene canvas').count()==0 and group.get_attribute('aria-pressed')=='true'
        assert page.evaluate('JSON.stringify(localStorage)')==initial
        # An embedded cave session is a separate document and never exposes support or other fleet categories.
        page.evaluate("url=>{const f=document.createElement('iframe');f.id='embedded-test';f.src=url;document.body.append(f)}",URL+'?embedded=1&episode=9&role=don&vehicle=cairn')
        frame=page.frame_locator('#embedded-test');frame.locator('body[data-ready=true]').wait_for(timeout=30000)
        assert frame.locator('[data-group=relief]').count()==0
        assert frame.locator('#fleet button').evaluate_all('nodes=>nodes.map(n=>n.dataset.craft).sort()')==['dustkart','shieldkart']
        assert frame.locator('#episode').is_disabled() and frame.locator('#role').is_disabled()
        assert not errors,errors
        print(json.dumps({'viewport':viewport,'role':role,'support_craft':len(actual),'preview_preserved':True,'operation_handoff':True,'embedded_cave_only':True,'unchanged_storage':True}),flush=True)
        ctx.close()
    browser.close()
