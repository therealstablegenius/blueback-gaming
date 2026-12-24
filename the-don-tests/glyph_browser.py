"""Original Glyph Key: isolated real browser, no external services or real access systems."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
SHOTS=os.getenv('THE_DON_SCREENSHOT_DIR')
CASES=[
    ('keyboard','don',dict(viewport={'width':1366,'height':768})),
    ('touch','ally',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)),
    ('controller','ally',dict(viewport={'width':1366,'height':768})),
]
with sync_playwright() as p:
    for control, role, options in CASES:
        if os.getenv('THE_DON_GLYPH_INPUT') not in (None,control):continue
        browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=browser.new_context(**options)
        page=ctx.new_page(); errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        if control=='controller':
            page.add_init_script("""window.testPad={connected:true,id:'Virtual standard gamepad',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[testPad]})""")
        def press():
            if control=='keyboard':page.keyboard.press('v')
            elif control=='touch':page.locator('#utility-action').tap()
            else:
                page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
                page.wait_for_timeout(350)
                page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
                page.wait_for_timeout(250)
        page.goto(URL,wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        page.locator('#play-'+role).click()
        page.locator('#choose').click();assert page.locator('#episode-grid button').count()==9
        page.locator('#episode-grid button').first.click()
        page.locator('#utility-select').select_option('glyph')
        page.locator('#utility-preview').click()
        preview=page.locator('#asset-preview')
        page.wait_for_function("document.getElementById('asset-preview').dataset.modelId==='glyph'")
        high=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
        if SHOTS:
            Path(SHOTS).mkdir(parents=True,exist_ok=True)
            preview.screenshot(path=str(Path(SHOTS)/f'glyph-{control}-detailed.png'))
        page.locator('#preview-turn').click();page.locator('#preview-quality').click()
        low=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
        assert 0<low[0]<high[0] and 0<low[1]<high[1],(high,low)
        page.locator('#preview-close').click();assert page.locator('#preview-canvas canvas').count()==0
        page.locator('#launch').click()
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        page.wait_for_timeout(400)
        press()
        page.wait_for_function("TheDon.snapshot().utility.glyph!==null",timeout=15000)
        assert page.evaluate("TheDon.snapshot().utility.charges")==1
        assert page.locator('#utility-action').get_attribute('aria-disabled')=='false'
        assert 'Target:' in page.locator('#utility-guide').inner_text()
        page.locator('#pause').click()
        frozen=page.evaluate("TheDon.snapshot().utility")
        page.wait_for_timeout(400)
        assert page.evaluate("TheDon.snapshot().utility")==frozen
        page.locator('#pause').click()
        if SHOTS:page.screenshot(path=str(Path(SHOTS)/f'glyph-{control}-mission.png'))
        for matched in range(3):
            # Wait for an actual rendered cue rather than injecting simulation state.
            for retry in range(4):
                page.wait_for_function("""n=>{const g=TheDon.snapshot().utility.glyph;return g?.matched===n&&g.dial===g.target&&document.getElementById('utility-guide').textContent.includes('MATCH NOW')}""",arg=matched,timeout=40000)
                press()
                page.wait_for_timeout(200)
                g=page.evaluate("TheDon.snapshot().utility.glyph")
                if g is None and matched==2:break
                if g and g['matched']==matched+1:break
            else:raise AssertionError(('glyph match failed',matched,control))
        final=page.evaluate("TheDon.snapshot()")
        assert final['utility']['glyph'] is None and final['utility']['charges']==1,final
        assert final['utility']['cooldown']>0 and final['score']>=100,final
        assert final['progress']==0 and final['mode']==role,final
        assert not errors,errors
        print(json.dumps({'input':control,'role':role,'detailed_triangles_draws':high,'reduced_triangles_draws':low,'matched':3,'charges':1,'score':final['score'],'pause_frozen':True,'errors':errors}),flush=True)
        ctx.close()
        browser.close()
