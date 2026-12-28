"""Loopback-only WebGL regression for filtered candidates and saved/candidate inspection."""
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1')
KEY = 'bb-the-don-loadout-v1'
RECORD = {'don': 'harbor', 'ally': 'mender',
          'episodeOverrides': {'don': {'3': 'float'}, 'ally': {'3': 'float'}},
          'future': True}

with sync_playwright() as p:
    launch = dict(headless=True, args=['--no-sandbox', '--disable-dev-shm-usage',
                                        '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if os.getenv('CHROMIUM_EXECUTABLE'):
        launch['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    browser = p.chromium.launch(**launch)
    for role, mobile in [('don', False), ('ally', True)]:
        ctx = browser.new_context(viewport={'width': 390 if mobile else 1050,
                                            'height': 844 if mobile else 760},
                                  has_touch=mobile, is_mobile=mobile)
        ctx.add_init_script(f'localStorage.setItem({json.dumps(KEY)}, {json.dumps(json.dumps(RECORD))})')
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)

        def press(selector):
            target = page.locator(selector)
            (target.tap if mobile else target.click)()

        def stored():
            return page.evaluate('(key)=>localStorage.getItem(key)', KEY)

        press('#play-' + role)
        press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press('#episode-grid button:nth-child(2)')
        active = page.locator('#utility-select').input_value()
        original = stored()
        press('#utility-plan-toggle')
        press('[data-plan-edit="3"]')
        episode = page.locator('#utility-pin-episode')
        candidate = page.locator('#utility-pin-choice')
        filter_button = page.locator('#utility-pin-filter')
        inspect = page.locator('#utility-pin-inspect')
        current_inspect = page.locator('#utility-pin-current-inspect')
        review = page.locator('#utility-pin-review')
        panel = page.locator('#asset-preview')
        save = page.locator('#utility-pin-save')
        assert candidate.input_value() == 'float'
        assert not current_inspect.is_visible()
        assert candidate.locator('option').count() == 20
        assert filter_button.bounding_box()['height'] >= 44
        candidate.select_option('sable-kit')
        assert save.is_disabled()
        assert current_inspect.is_visible() and current_inspect.bounding_box()['height'] >= 44
        assert 'Current: Float Petal (pinned).' in review.inner_text()
        assert 'Current allowance: Not usable in this episode.' in review.inner_text()
        press('#utility-pin-current-inspect')
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        assert panel.get_attribute('data-model-id') == 'float'
        assert int(panel.get_attribute('data-triangles')) > 0
        assert current_inspect.get_attribute('aria-expanded') == 'true'
        press('#utility-pin-filter')
        assert panel.get_attribute('data-model-id') == 'float'
        assert page.locator('#preview-canvas canvas').count() == 1
        press('#utility-pin-filter')
        assert panel.get_attribute('data-model-id') == 'float'
        press('#utility-pin-inspect')
        assert current_inspect.get_attribute('aria-expanded') == 'false'
        assert inspect.get_attribute('aria-expanded') == 'true'
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        assert panel.get_attribute('data-model-id') == 'sable-kit'
        assert int(panel.get_attribute('data-triangles')) > 0
        # Filter while a valid preview is open: retain both unavailable
        # current/pending choices and the shared model with no persistence.
        press('#utility-pin-filter')
        assert candidate.locator('option').count() == 20
        assert candidate.input_value() == 'sable-kit'
        assert panel.get_attribute('data-model-id') == 'sable-kit'
        assert page.locator('#preview-canvas canvas').count() == 1
        assert stored() == original
        candidate.select_option('iris')
        assert not panel.is_visible() and page.locator('#preview-canvas canvas').count() == 0
        assert candidate.locator('option').count() == 19
        assert candidate.locator('option[value="float"]').count() == 1
        assert candidate.locator('option[value="sable-kit"]').count() == 0
        assert save.is_enabled()
        assert stored() == original
        episode.select_option('9')
        assert candidate.locator('option').count() == 17
        assert candidate.input_value() == RECORD[role]
        assert not current_inspect.is_visible()
        # Use the edited ninth chapter's role default, not the active second.
        candidate.select_option('caretaker')
        assert '1 check-in per attempt' in review.inner_text()
        assert ('Current allowance: 2 charges per attempt · 24s cooldown.' if role == 'don'
                else 'Current allowance: 3 charges per attempt · 20s cooldown.') in review.inner_text()
        press('#utility-pin-current-inspect')
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        assert panel.get_attribute('data-model-id') == RECORD[role]
        press('#preview-close')
        assert page.evaluate("document.activeElement.id==='utility-pin-current-inspect'")
        assert not panel.is_visible() and page.locator('#preview-canvas canvas').count() == 0
        candidate.select_option(RECORD[role])
        assert not current_inspect.is_visible()
        assert stored() == original
        # Native standard-controller activation in desktop and touch on the
        # portrait session. No new controller implementation.
        if not mobile:
            page.evaluate("""() => {
              window.testPad={index:0,id:'test standard',connected:true,mapping:'standard',
                axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
              Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.testPad]});
            }""")
            page.wait_for_function("document.querySelector('.menu-pad-help')?.textContent.startsWith('Controller:')")
            filter_button.focus()
            page.evaluate('testPad.buttons[0]={pressed:true,value:1}')
            page.wait_for_function("document.querySelector('#utility-pin-choice').options.length===20")
            page.evaluate('testPad.buttons[0]={pressed:false,value:0}')
        else:
            press('#utility-pin-filter')
        assert candidate.locator('option').count() == 20
        assert candidate.input_value() == RECORD[role]
        press('#utility-pin-filter')
        assert candidate.locator('option').count() == 17
        press('#utility-pin-close')
        press('#utility-plan-edit')
        assert candidate.locator('option').count() == 20
        assert episode.input_value() == '2'
        assert candidate.input_value() == active
        assert page.locator('#utility-select').input_value() == active
        assert stored() == original
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors, errors
        print(f'{role}: 20→19→17 filtered candidates, saved/candidate PBR preview and allowance, one canvas, no writes, 44px controls and no overflow', flush=True)
        ctx.close()
    browser.close()
