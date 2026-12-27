"""Hangar viewport containment and reachable inspection controls, with actual WebGL."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0] + '/mobility.html'
CHECK = """selectors=>{
 const overlay=document.querySelector('#hangar'),bounds=overlay.getBoundingClientRect();
 const nodes=selectors.map(s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return {selector:s,left:r.left,right:r.right,width:r.width,height:r.height,client:el.clientWidth,scroll:el.scrollWidth}});
 return {width:bounds.width,client:overlay.clientWidth,scroll:overlay.scrollWidth,scrollLeft:overlay.scrollLeft,nodes};
}"""

def contained(page,selectors):
    result=page.evaluate(CHECK,selectors)
    assert result['scroll']<=result['client']+1 and result['scrollLeft']==0,result
    for r in result['nodes']:
        assert r['left']>=-1 and r['right']<=result['width']+1 and r['width']>0,r
        assert r['scroll']<=r['client']+1,r
    return result

with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for viewport,width,height,touch in [('narrow',320,740,True),('portrait',390,844,True),('landscape',844,390,True),('desktop',1366,768,False)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,device_scale_factor=1)
        page=ctx.new_page();errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(URL+'?vehicle=humming&role=ally&episode=9')
        page.wait_for_function("document.body.dataset.ready==='true'")
        def press(selector):
            locator=page.locator(selector)
            if touch: locator.tap()
            else: locator.click()
        first=contained(page,['.hangar-panel','.configure','#role','#episode','#quality','.fleet-toolbar','#fleet-order','#inspect-vehicle','#start'])
        press('#inspect-vehicle');page.locator('#vehicle-preview-canvas canvas').wait_for()
        page.wait_for_function("document.querySelector('#vehicle-preview-stats').textContent.startsWith('Detailed')")
        selectors=['.hangar-panel','#vehicle-inspection','#vehicle-preview-canvas','#vehicle-preview-canvas canvas','#vehicle-preview-close','#vehicle-preview-turn','#vehicle-preview-turn-reverse','#vehicle-preview-turn-reset','#vehicle-preview-quality','#vehicle-preview-stats']
        opened=contained(page,selectors)
        for node in opened['nodes']:
            if node['selector'] in ['#vehicle-preview-close','#vehicle-preview-turn','#vehicle-preview-turn-reverse','#vehicle-preview-turn-reset','#vehicle-preview-quality']:
                assert node['height']>=44,node
        press('#vehicle-preview-quality');page.wait_for_function("document.querySelector('#vehicle-preview-stats').textContent.startsWith('Reduced')")
        press('#vehicle-preview-turn');contained(page,selectors)
        press('#vehicle-preview-turn-reverse');assert page.locator('#vehicle-inspection').get_attribute('data-rotation')=='0'
        press('#vehicle-preview-turn-reverse');assert page.locator('#vehicle-inspection').get_attribute('data-rotation')=='315'
        press('#vehicle-preview-turn-reset');assert page.locator('#vehicle-inspection').get_attribute('data-rotation')=='0'
        contained(page,selectors)
        if os.getenv('THE_DON_SCREENSHOT_DIR'):
            folder=Path(os.environ['THE_DON_SCREENSHOT_DIR']);folder.mkdir(parents=True,exist_ok=True)
            page.locator('#vehicle-inspection').screenshot(path=str(folder/f'{viewport}-fixed.png'))
        press('#vehicle-preview-close');assert page.locator('#vehicle-preview-canvas canvas').count()==0
        press('#categories button[data-group=relief]')
        assert page.locator('#categories button[data-group=relief]').get_attribute('aria-pressed')=='true'
        assert page.locator('#fleet-count').inner_text()=='12 craft'
        strip=page.locator('#categories').evaluate("e=>({client:e.clientWidth,scroll:e.scrollWidth,left:e.scrollLeft})")
        if width<=390: assert strip['scroll']>strip['client'] and strip['left']>0,strip
        press('#fleet button[data-craft=silt]')
        assert page.locator('#selected-name').inner_text()=='Silt Rescue Skiff'
        contained(page,['.hangar-panel','.configure','#start','#inspect-vehicle'])
        assert page.locator('#role').input_value()=='ally' and page.locator('#episode').input_value()=='9'
        press('#start');page.wait_for_function('TheDonMobility.graphics()?.drawCalls>0',timeout=30000)
        press('#pause');snap=page.evaluate('TheDonMobility.snapshot()')
        assert (snap['id'],snap['role'],snap['episode'],snap['status'])==('silt','ally',9,'paused'),snap
        press('#reset');assert page.locator('#scene canvas').count()==0
        assert not errors,errors
        print(json.dumps({'viewport':viewport,'width':width,'panel_width':first['nodes'][0]['width'],'overlay_scroll':opened['scroll'],'preview_width':opened['nodes'][1]['width'],'category_scroll':strip,'page_errors':errors}),flush=True)
        ctx.close()
    browser.close()
