"""Exercise actual briefing, local pins, catalog/compare and launch in loopback WebGL.
Controller input is synthetic standard gamepad, not physical hardware.
"""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1')
KEY = 'bb-the-don-loadout-v1'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE', '/usr/bin/chromium'),
        headless=True, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for role, viewport, mobile in [('don', {'width': 1000, 'height': 760}, False),
                                   ('ally', {'width': 390, 'height': 844}, True)]:
        ctx = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        other = 'ally' if role == 'don' else 'don'
        defaults = {'don':'harbor', 'ally':'mender'}

        def press(selector):
            target = page.locator(selector)
            (target.tap if mobile else target.click)()

        def briefing(chapter, mode=None):
            if page.locator('#briefing').is_visible():
                press('#brief-back')
            if mode:
                press('#play-' + mode)
            press('#choose')
            assert page.locator('#episode-grid button').count() == 9
            press(f'#episode-grid button:nth-child({chapter})')
            assert page.locator('#episode-num').inner_text() == f'EPISODE {chapter} / 9'

        scope = page.locator('#utility-scope-button')
        selected = page.locator('#utility-select')
        status = page.locator('#utility-scope-text')
        def stored():
            return page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))", KEY)

        # Emulate a preference written by a newer version in the other role.
        # A fallback may be displayed, but an unrelated pin/equip must not
        # normalize that opaque value out of the saved record.
        opaque = {'id':'future-utility-v2','version':2}
        page.evaluate("([key, other, value])=>localStorage.setItem(key, JSON.stringify({[other]:value}))", [KEY, other, opaque])
        briefing(1, role)
        assert selected.input_value() == defaults[role]
        assert scope.inner_text() == 'Pin to episode 1'
        # The plan uses the existing role snapshot. Reading it never writes.
        plan = page.locator('#utility-campaign-plan')
        before = stored()
        press('#utility-plan-toggle')
        assert plan.is_visible() and plan.locator('li').count() == 9
        assert plan.locator('li[aria-current=step]').get_attribute('data-episode') == '1'
        assert '0 pinned' in plan.inner_text() and stored() == before
        assert page.locator('#utility-plan-toggle').get_attribute('aria-expanded') == 'true'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if mobile:
            boxes = plan.locator('li').evaluate_all('(rows)=>rows.slice(0,2).map(r=>r.getBoundingClientRect().top)')
            assert boxes[1] > boxes[0], 'portrait plan should use one column'
        if mobile:
            scope.tap()
        else:
            scope.focus()
            page.keyboard.press('Space')
        assert scope.inner_text() == 'Use role default'
        selected.select_option('float')
        assert stored()[role] == defaults[role]
        assert stored()['episodeOverrides'][role]['1'] == 'float'
        assert stored()[other] == opaque
        assert '2 charges' in page.locator('#utility-description').inner_text()
        assert 'Float Petal · Pinned' in plan.locator('li[aria-current=step]').inner_text()
        assert '1 pinned' in plan.inner_text()
        briefing(2)
        assert not plan.is_visible()
        assert plan.locator('li').count() == 0
        assert scope.inner_text() == 'Pin to episode 2'
        assert selected.input_value() == defaults[role]
        selected.select_option('iris')  # Explicitly updates role default, not episode 1.
        assert stored()[role] == 'iris'
        briefing(1)
        assert selected.input_value() == 'float' and 'Iris Compass' in status.inner_text()
        # Compare/equip takes the same active scope as the direct select.
        page.locator('#utility-compare-select').select_option('supply')
        press('#utility-compare-equip')
        assert selected.input_value() == 'supply'
        assert stored()['episodeOverrides'][role]['1'] == 'supply'
        assert stored()[role] == 'iris'

        if not mobile:
            # Native controller navigation focuses the new button from the
            # select and activates it via one fresh standard-layout edge.
            page.evaluate("""() => {
              window.testPad={index:0,id:'test standard',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
              Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.testPad]});
              window.edge=(i,on)=>{testPad.buttons[i]={pressed:on,value:+on}};
            }""")
            page.wait_for_function("document.querySelector('.menu-pad-help')?.textContent.startsWith('Controller:')")
            selected.focus()
            page.evaluate('edge(13,true)')
            page.wait_for_function("document.activeElement.id==='utility-scope-button'")
            page.evaluate('edge(13,false)')
            page.wait_for_timeout(120)
            page.evaluate('edge(0,true)')
            page.wait_for_function("document.querySelector('#utility-scope-button').textContent==='Pin to episode 1'")
            page.evaluate('edge(0,false)')
        else:
            scope.tap()
        assert scope.inner_text() == 'Pin to episode 1'
        assert selected.input_value() == 'iris'
        assert '1' not in stored()['episodeOverrides'][role]
        press('#utility-scope-button')
        press('#equipment-toggle')
        page.locator('#equipment-search').fill('Supply Loom')
        press('[data-equip=supply]')
        assert selected.input_value() == 'supply'
        assert stored()[role]=='iris'
        assert stored()['episodeOverrides'][role]['1']=='supply'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert scope.bounding_box()['width']>=42 and scope.bounding_box()['height']>=42
        briefing(1, other)
        assert selected.input_value()==defaults[other] and scope.inner_text()=='Pin to episode 1'
        assert stored()[other] == opaque
        briefing(1, role)
        assert selected.input_value()=='supply' and scope.inner_text()=='Use role default'
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        briefing(1, role)
        assert selected.input_value()=='supply'
        assert scope.inner_text()=='Use role default'
        press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing' && TheDon.snapshot().utility.id==='supply'")
        assert page.evaluate('TheDon.snapshot().utility.charges') == 2
        if mobile:
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===1")
        assert page.evaluate('TheDon.snapshot().mode')==role
        assert not errors, errors
        print(f'{role}: {viewport}, scope pin / default / comparison / catalog / unpin / reload / actual inventory launch and use passed',flush=True)
        ctx.close()
    browser.close()
