"""Actual loopback Chromium checks of campaign-plan preview routing.
Desktop uses synthetic controller, portrait uses emulated touch.
No physical device or GPU performance certification.
"""
import os
import json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
from arsenal_menu_pad_browser import BASE, INIT, focus, press, next_frames

assert urlparse(BASE).hostname in ('127.0.0.1', 'localhost', '::1')
KEY = 'bb-the-don-loadout-v1'
RECORD = {'don':'harbor','ally':'mender','episodeOverrides':{
    'don':{'1':'trace-gloves','2':'glyph'}, 'ally':{'4':'float','6':'sable-kit'}}}

def case(browser, mobile, role, chapter, first_ep, first_id, second_ep, second_id):
    ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},
                            is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    page=ctx.new_page()
    page.add_init_script('localStorage.setItem('+json.dumps(KEY)+', JSON.stringify('+json.dumps(RECORD)+'));')
    if not mobile:
        page.add_init_script('('+INIT+')()')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        page.goto(BASE,wait_until='domcontentloaded')
        page.bring_to_front()
        expect(page.locator('body')).to_have_attribute('data-ready','true',timeout=30000)
        if not mobile:
            next_frames(page,[])
            expect(page.locator('#home .menu-pad-help')).to_contain_text('moves focus')
        def activate(root,selector):
            target=page.locator(selector)
            if mobile: target.tap()
            else:
                focus(page,root,selector)
                press(page,0)
        activate('#home','#play-'+role)
        activate('#home','#choose')
        activate('#catalog',f'#episode-grid button:nth-child({chapter})')
        selected=page.locator('#utility-select').input_value()
        stored=page.evaluate('(key)=>localStorage.getItem(key)',KEY)
        activate('#briefing','#utility-plan-toggle')
        plan=page.locator('#utility-campaign-plan')
        expect(plan.locator('li')).to_have_count(9)
        buttons=plan.locator('[data-plan-preview]')
        expect(buttons).to_have_count(9)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for b in buttons.all():
            assert b.bounding_box()['height']>=44
        preview=page.locator('#asset-preview')
        for ep,id in [(first_ep,first_id),(second_ep,second_id)]:
            selector=f'[data-plan-preview="{ep}"]'
            button=page.locator(selector)
            expect(button).to_have_accessible_name(__import__('re').compile(fr'Inspect 3D model: .+Episode {ep}$'))
            activate('#briefing',selector)
            expect(preview).to_have_attribute('data-model-id',id)
            expect(button).to_have_attribute('aria-expanded','true')
            expect(preview).to_have_attribute('data-preview-state','ready')
            assert page.locator('#preview-canvas canvas').count()==1
            hi=int(preview.get_attribute('data-triangles'))
            activate('#asset-preview','#preview-quality')
            expect(preview).to_have_attribute('data-lod','low')
            lo=int(preview.get_attribute('data-triangles'))
            assert 0<lo<hi
            if mobile: activate('#asset-preview','#preview-close')
            else: press(page,1)
            expect(preview).to_be_hidden()
            expect(button).to_be_focused()
            expect(button).to_have_attribute('aria-expanded','false')
            assert page.locator('#preview-canvas canvas').count()==0
            print(f'{role} episode {ep}: {id} {hi}/{lo} rendered triangles; exact opener restored',flush=True)
        # A plan collapse must dispose only the plan-owned preview, and a
        # reference to its detached button must not reopen the model.
        activate('#briefing',f'[data-plan-preview="{first_ep}"]')
        expect(preview).to_have_attribute('data-model-id',first_id)
        page.evaluate('window.oldPlanButton = document.querySelector("[data-plan-preview]")')
        page.locator('#utility-plan-toggle').click()
        expect(plan).to_be_hidden()
        expect(preview).to_be_hidden()
        expect(page.locator('#utility-plan-toggle')).to_be_focused()
        page.evaluate('window.oldPlanButton.click()')
        expect(preview).to_be_hidden()
        assert page.locator('#preview-canvas canvas').count()==0
        expect(page.locator('#utility-select')).to_have_value(selected)
        assert page.evaluate('(key)=>localStorage.getItem(key)',KEY)==stored
        assert not errors,errors
        print(f'{role}: {"portrait touch" if mobile else "desktop controller"} no storage mutation, no horizontal overflow, no errors',flush=True)
    finally:
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as p:
        for args in [(False,'don',3,1,'trace-gloves',2,'glyph'),(True,'ally',1,4,'float',6,'sable-kit')]:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,
                headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            try: case(browser,*args)
            finally: browser.close()
