"""Loopback-only, real browser regression for explicit campaign pin editing.
Desktop controller edges are synthetic; portrait touch is emulated.
Run against built assets, not the production site.
"""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1')
KEY = 'bb-the-don-loadout-v1'

with sync_playwright() as p:
    launch_options = dict(headless=True, args=['--no-sandbox', '--disable-dev-shm-usage',
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if os.getenv('CHROMIUM_EXECUTABLE'):
        launch_options['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    browser = p.chromium.launch(**launch_options)
    for role, viewport, mobile in [('don', {'width':1000, 'height':760}, False),
                                   ('ally', {'width':390, 'height':844}, True)]:
        ctx = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        other = 'ally' if role == 'don' else 'don'
        defaults = {'don':'harbor', 'ally':'mender'}

        def press(selector):
            target = page.locator(selector)
            (target.tap if mobile else target.click)()

        def briefing(ep, mode=None):
            if page.locator('#briefing').is_visible():
                press('#brief-back')
            if mode:
                press('#play-' + mode)
            press('#choose')
            assert page.locator('#episode-grid button').count() == 9
            press(f'#episode-grid button:nth-child({ep})')
            assert page.locator('#episode-num').inner_text() == f'EPISODE {ep} / 9'

        def stored():
            return page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))', KEY)

        # The main briefing cannot create an unusable episode pin even
        # though the same utility may be an intentional shared default.
        briefing(3, role)
        selected = page.locator('#utility-select')
        comparison = page.locator('#utility-compare-select')
        # Native option text must give the actual chapter allowance before
        # selection. The warning must not disable browsing or the saved value.
        def choice_text(control, value):
            option = control.locator(f'option[value="{value}"]')
            assert option.count() == 1 and option.is_enabled()
            return option.text_content()
        initial = stored()
        assert choice_text(selected, 'float') == 'Float Petal · Unavailable here · Rescue'
        assert choice_text(comparison, 'caretaker') == 'Caretaker · 1 check-in · Infantry'
        assert stored() == initial
        scope = page.locator('#utility-scope-button')
        scope_text = page.locator('#utility-scope-text')
        selected.select_option('iris')
        press('#utility-scope-button')
        assert stored()['episodeOverrides'][role]['3'] == 'iris'
        briefing(2)
        selected.select_option('float')
        assert scope.is_disabled()
        assert 'Choose a chapter-compatible utility to pin' in scope_text.inner_text()
        before_disabled = stored()
        scope.evaluate("(button)=>button.dispatchEvent(new Event('click'))")
        assert stored() == before_disabled
        briefing(3)
        assert selected.input_value() == 'iris' and not scope.is_disabled()
        assert 'Float Petal' in scope_text.inner_text()
        assert 'Not usable in this episode' in scope_text.inner_text()
        press('#utility-plan-toggle')
        press('#utility-plan-edit')
        page.locator('#utility-pin-choice').select_option('caretaker')
        pin_review = page.locator('#utility-pin-review').inner_text()
        assert 'Caretaker' in pin_review
        assert 'Clearing this pin restores Float Petal' in pin_review
        assert 'Not usable in this episode' in pin_review
        assert stored() == before_disabled
        press('#utility-pin-reset')
        assert selected.input_value() == 'float' and scope.is_disabled()
        assert '3' not in stored()['episodeOverrides'][role]
        # Restore the original role default before running the existing
        # controller/touch editor-and-launch regression.
        selected.select_option(defaults[role])
        briefing(2)
        before = stored()
        press('#utility-plan-toggle')
        plan = page.locator('#utility-campaign-plan')
        assert plan.locator('li').count() == 9 and stored() == before
        press('#utility-plan-edit')
        editor = page.locator('#utility-plan-editor')
        ep = page.locator('#utility-pin-episode')
        candidate = page.locator('#utility-pin-choice')
        review = page.locator('#utility-pin-review')
        save = page.locator('#utility-pin-save')
        reset = page.locator('#utility-pin-reset')
        selected = page.locator('#utility-select')
        assert editor.is_visible() and ep.input_value() == '2'
        assert candidate.input_value() == defaults[role]
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for control in [ep, candidate, save, reset]:
            box = control.bounding_box()
            assert box and box['height'] >= 44, box

        # Pristine candidate follows a changed inherited default. Once the
        # player deliberately picks a candidate, a separate briefing equip
        # must not silently overwrite the pending episode edit.
        selected.select_option('iris')
        assert candidate.input_value() == 'iris'
        ep.select_option('4')
        candidate.select_option('whisper')
        press('#utility-pin-filter')
        selected.select_option(defaults[role])
        assert ep.input_value() == '4' and candidate.input_value() == 'whisper'
        assert 'Show all' in page.locator('#utility-pin-filter').inner_text()
        assert 'Current: ' in review.inner_text()
        assert stored() == before
        press('#utility-pin-filter')
        ep.select_option('3')
        assert choice_text(candidate, 'float') == 'Float Petal · Unavailable here · Rescue'
        assert choice_text(candidate, 'caretaker') == 'Caretaker · 1 check-in · Infantry'
        candidate.select_option('float')
        assert 'Not usable in this episode' in review.inner_text()
        assert save.is_disabled() and stored() == before
        ep.select_option('4')
        assert choice_text(candidate, 'float') == 'Float Petal · 2 charges · Rescue'
        assert choice_text(candidate, 'caretaker') == 'Caretaker · 2 check-ins · Infantry'
        assert choice_text(selected, 'float') == 'Float Petal · Unavailable here · Rescue'
        candidate.select_option('float')
        assert '2 charges per attempt' in review.inner_text()
        assert stored() == before
        press('#utility-plan-edit')
        assert not editor.is_visible() and stored() == before
        press('#utility-plan-edit')
        assert ep.input_value() == '2' and candidate.input_value() == defaults[role]
        ep.select_option('4')
        candidate.select_option('float')
        if not mobile:
            page.evaluate("""() => {
              window.testPad={index:0,id:'test standard',connected:true,mapping:'standard',
                axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
              Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.testPad]});
              window.edge=(i,on)=>{testPad.buttons[i]={pressed:on,value:+on}};
            }""")
            page.wait_for_function("document.querySelector('.menu-pad-help')?.textContent.startsWith('Controller:')")
            save.focus()
            page.evaluate('edge(0,true)')
            page.wait_for_function("(key)=>JSON.parse(localStorage.getItem(key))?.episodeOverrides?.don?.['4']==='float'", arg=KEY)
            page.evaluate('edge(0,false)')
        else:
            press('#utility-pin-save')
        assert stored()[role] == defaults[role] and stored()[other] == defaults[other]
        assert stored()['episodeOverrides'][role]['4'] == 'float'
        assert selected.input_value() == defaults[role]
        assert 'Float Petal · Pinned' in plan.locator('li[data-episode="4"]').inner_text()
        assert save.is_disabled() and not reset.is_disabled()
        if not mobile:
            assert page.evaluate("document.activeElement.id==='utility-pin-choice'")
        # Reset the remote pin, then deliberately recreate it for a later launch.
        press('#utility-pin-reset')
        assert '4' not in stored()['episodeOverrides'][role]
        candidate.select_option('float')
        press('#utility-pin-save')
        briefing(4, other)
        assert not plan.is_visible() and not editor.is_visible()
        assert selected.input_value() == defaults[other]
        briefing(4, role)
        assert selected.input_value() == 'float'
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        briefing(4, role)
        assert selected.input_value() == 'float'
        press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing' && TheDon.snapshot().utility.id==='float'")
        assert page.evaluate('TheDon.snapshot().utility.charges') == 2
        assert page.evaluate('TheDon.snapshot().mode') == role
        assert not errors, errors
        print(f'{role}: nine rows, no implicit write, incompatible review, scoped pin/reset, role isolation, reload and launch passed', flush=True)
        ctx.close()
    browser.close()
