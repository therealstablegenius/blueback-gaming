"""Isolated Supply Loom preview and fictional relief delivery interaction."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')+'?quality=low'
SHOTS=os.getenv('THE_DON_SCREENSHOT_DIR')
CASES=[
    ('keyboard','don',dict(viewport={'width':1366,'height':768})),
    ('touch','ally',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)),
    ('controller','ally',dict(viewport={'width':1366,'height':768})),
]
with sync_playwright() as p:
    for control,role,opts in CASES:
        if os.getenv('THE_DON_SUPPLY_INPUT') not in (None,control):continue
        browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=browser.new_context(**opts)
        page=ctx.new_page(); errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        if control=='controller':
            page.add_init_script("""window.testPad={connected:true,id:'Virtual standard gamepad',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[testPad]})""")
        def press(force=False):
            if control=='keyboard':page.keyboard.press('v')
            elif control=='touch':page.locator('#utility-action').tap(force=force)
            else:
                page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
                page.wait_for_timeout(350)
                page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
                page.wait_for_timeout(250)
        page.goto(URL,wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        page.locator('#play-'+role).click();page.locator('#choose').click()
        assert page.locator('#episode-grid button').count()==9
        page.locator('#episode-grid button').first.click()
        page.locator('#utility-select').select_option('supply')
        page.locator('#utility-preview').click()
        preview=page.locator('#asset-preview')
        page.wait_for_function("document.getElementById('asset-preview').dataset.modelId==='supply'")
        high=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
        if SHOTS:
            Path(SHOTS).mkdir(parents=True,exist_ok=True)
            preview.screenshot(path=str(Path(SHOTS)/f'supply-{control}-detailed.png'))
        page.locator('#preview-turn').click();page.locator('#preview-quality').click()
        low=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
        assert 0<low[0]<high[0] and 0<low[1]<high[1],(high,low)
        page.locator('#preview-close').click();assert page.locator('#preview-canvas canvas').count()==0
        page.locator('#launch').click()
        page.wait_for_function("TheDon.snapshot().screen==='playing' && TheDon.snapshot().utility.supply.inRange")
        assert 'Staging pad' in page.locator('#utility-guide').inner_text()
        assert page.locator('#utility-action').get_attribute('aria-disabled')=='false'
        page.wait_for_timeout(400)
        before=page.evaluate("TheDon.snapshot()")
        press()
        page.wait_for_function("TheDon.snapshot().utility.supply.delivered===1",timeout=15000)
        after=page.evaluate("TheDon.snapshot()")
        assert after['utility']['charges']==1 and after['score']>=before['score']+75 and after['progress']==0
        assert 'Evacuation gate' in page.locator('#utility-guide').inner_text()
        assert page.locator('#utility-action').get_attribute('aria-disabled')=='true'
        press(force=True);assert page.evaluate("TheDon.snapshot().utility.supply.delivered")==1
        page.locator('#pause').click()
        frozen=page.evaluate("TheDon.snapshot().utility")
        page.wait_for_timeout(350)
        assert page.evaluate("TheDon.snapshot().utility")==frozen
        page.locator('#pause').click()
        if SHOTS:page.screenshot(path=str(Path(SHOTS)/f'supply-{control}-mission.png'))
        # The keyboard case traverses the actual fictional map, with no state injection.
        if control=='keyboard':
            page.keyboard.down('w')
            try:page.wait_for_function("TheDon.snapshot().player.z<=-31",timeout=90000)
            finally:page.keyboard.up('w')
            page.wait_for_function("TheDon.snapshot().utility.supply.inRange && TheDon.snapshot().utility.cooldown===0",timeout=90000)
            assert 'In reach' in page.locator('#utility-guide').inner_text()
            press()
            page.wait_for_function("TheDon.snapshot().utility.supply.delivered===2")
            final=page.evaluate("TheDon.snapshot()")
            assert final['utility']['charges']==0 and final['score']>=150 and final['progress']==0
            assert 'Complete' in page.locator('#utility-guide').inner_text()
            press();assert page.evaluate("TheDon.snapshot().utility.supply.delivered")==2
        final=page.evaluate("TheDon.snapshot()")
        assert final['mode']==role and final['status']=='playing'
        assert not errors,errors
        print(json.dumps({'control':control,'role':role,'high_triangles_draws':high,'low_triangles_draws':low,'deliveries':final['utility']['supply'].get('delivered'),'score':final['score'],'charges':final['utility']['charges'],'progress':final['progress'],'player':final['player'],'pause_frozen':True,'errors':errors}),flush=True)
        ctx.close();browser.close()
