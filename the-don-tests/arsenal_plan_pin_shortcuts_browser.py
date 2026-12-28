"""Loopback-only checks of row-linked episode pin editing.
Desktop synthetic controller and portrait emulated touch, never live production.
"""
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
from arsenal_menu_pad_browser import BASE, INIT, focus, press, choose, next_frames

assert urlparse(BASE).hostname in ('127.0.0.1', 'localhost', '::1')
KEY = 'bb-the-don-loadout-v1'
RECORD = {'don':'harbor','ally':'mender','episodeOverrides':{
    'don':{'2':'glyph'}, 'ally':{'4':'float'}}, 'future': 'retained'}

def case(browser, mobile, role, active, target, utility):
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
            if mobile: page.locator(selector).tap()
            else:
                focus(page,root,selector)
                press(page,0)
        def select_utility(id):
            if mobile: page.locator('#utility-pin-choice').select_option(id)
            else: choose(page,'#briefing','#utility-pin-choice',id)
        def stored():
            return page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',KEY)
        activate('#home','#play-'+role)
        activate('#home','#choose')
        activate('#catalog',f'#episode-grid button:nth-child({active})')
        selected=page.locator('#utility-select').input_value()
        before=stored()
        activate('#briefing','#utility-plan-toggle')
        plan=page.locator('#utility-campaign-plan')
        expect(plan.locator('[data-plan-edit]')).to_have_count(9)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for b in plan.locator('[data-plan-edit]').all():
            assert b.bounding_box()['height']>=44
        selector=f'[data-plan-edit="{target}"]'
        row=page.locator(selector)
        candidate=page.locator('#utility-pin-choice')
        editor=page.locator('#utility-plan-editor')
        activate('#briefing',selector)
        expect(editor).to_be_visible()
        expect(page.locator('#utility-pin-episode')).to_have_value(str(target))
        expect(candidate).to_be_focused()
        assert candidate.input_value()==before['episodeOverrides'].get(role,{}).get(str(target),before[role])
        assert stored()==before
        # Cancel a pending candidate and return to the exact row.
        select_utility(utility)
        expect(page.locator('#utility-pin-save')).to_be_enabled()
        activate('#briefing','#utility-pin-close')
        expect(editor).to_be_hidden()
        expect(row).to_be_focused()
        assert stored()==before
        # Save only this chapter; the original row is replaced. The return
        # must focus the new row, and the previous node cannot retarget it.
        activate('#briefing',selector)
        page.evaluate('(s)=>window.staleEdit=document.querySelector(s)',selector)
        select_utility(utility)
        activate('#briefing','#utility-pin-save')
        expect(row).to_have_text('Edit pin')
        after=stored()
        expected=json.loads(json.dumps(before))
        expected['episodeOverrides'][role][str(target)]=utility
        assert after==expected,after
        assert page.locator('#utility-select').input_value()==selected
        page.evaluate('window.staleEdit.click()')
        expect(page.locator('#utility-pin-episode')).to_have_value(str(target))
        assert stored()==after
        activate('#briefing','#utility-pin-close')
        expect(row).to_be_focused()
        assert page.evaluate('(s)=>document.querySelector(s)!==window.staleEdit',selector)
        page.evaluate('window.staleEdit.click()')
        expect(editor).to_be_hidden()
        activate('#briefing',selector)
        activate('#briefing','#utility-pin-reset')
        expect(row).to_have_text('Set episode pin')
        expect(candidate).to_have_value(before[role])
        expected['episodeOverrides'][role].pop(str(target))
        assert stored()==expected
        activate('#briefing','#utility-pin-close')
        expect(row).to_be_focused()
        # Open again, then collapse the plan; programmatically retained row
        # never reopens an editor after collapse.
        activate('#briefing',selector)
        page.evaluate('(s)=>window.staleEdit=document.querySelector(s)',selector)
        activate('#briefing','#utility-plan-toggle')
        expect(editor).to_be_hidden()
        expect(plan).to_be_hidden()
        expect(page.locator('#utility-plan-toggle')).to_be_focused()
        page.evaluate('window.staleEdit.click()')
        expect(editor).to_be_hidden()
        assert stored()==expected
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.locator('#preview-canvas canvas').count()==0
        assert not errors,errors
        print(f'{role}: {"portrait touch" if mobile else "desktop controller"} row {target} cancel/save/reset, focus and stale guard; zero page errors',flush=True)
    finally:
        ctx.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,
            headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try:
            case(browser,False,'don',3,4,'float')
            case(browser,True,'ally',1,6,'sable-kit')
        finally: browser.close()
