"""Loopback-only real browser regression for the unsaved loadout receipt.

Run on a built isolated branch, not on the live site. Touch is emulated;
storage denial is injected only for the game loadout key.
"""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1')
KEY = 'bb-the-don-loadout-v1'

with sync_playwright() as p:
    options = dict(headless=True, args=['--no-sandbox', '--disable-dev-shm-usage',
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if os.getenv('CHROMIUM_EXECUTABLE'):
        options['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    for role, viewport, mobile in [('don', {'width':1000, 'height':760}, False),
                                   ('ally', {'width':390, 'height':844}, True)]:
        browser = p.chromium.launch(**options)
        ctx = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        page.evaluate("""key => {
          localStorage.setItem(key, JSON.stringify({don:'harbor', ally:'mender',
              episodeOverrides:{don:{2:'float'},ally:{2:'float'}}}));
          const set = Storage.prototype.setItem;
          window.denyLoadout = true;
          window.loadoutWriteAttempts = 0;
          Storage.prototype.setItem = function(k,v) {
            if (k === key) window.loadoutWriteAttempts++;
            if (k === key && window.denyLoadout) throw new DOMException('Test denial','QuotaExceededError');
            return set.call(this,k,v);
          };
        }""", KEY)
        def press(selector):
            target = page.locator(selector)
            (target.tap if mobile else target.click)()
        def briefing(mode):
            if page.locator('#briefing').is_visible():
                press('#brief-back')
            press('#play-' + mode)
            press('#choose')
            press('#episode-grid button:nth-child(1)')
        def saved():
            return page.evaluate('key => JSON.parse(localStorage.getItem(key))', KEY)

        briefing(role)
        receipt = page.locator('#utility-retry-changes')
        retry = page.locator('#utility-retry-save')
        selected = page.locator('#utility-select')
        assert not receipt.is_visible() and not retry.is_visible()
        before = saved()
        selected.select_option('iris')
        assert receipt.is_visible() and retry.is_visible()
        assert 'Unsaved changes (1)' in receipt.inner_text()
        label = 'The Don' if role == 'don' else 'Companion'
        assert label + ' · role default: Iris Compass' in receipt.inner_text()
        press('#utility-plan-toggle')
        press('#utility-plan-edit')
        page.locator('#utility-pin-episode').select_option('2')
        press('#utility-pin-reset')
        assert label + ' · episode 2: use role default' in receipt.inner_text()
        page.locator('#utility-pin-episode').select_option('4')
        page.locator('#utility-pin-choice').select_option('whisper')
        assert 'Whisper Bead' not in receipt.inner_text()
        assert 'Unsaved changes (2)' in receipt.inner_text()
        assert saved() == before
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        press('#utility-retry-save')
        assert receipt.is_visible() and 'Unsaved changes (2)' in receipt.inner_text()
        assert saved() == before
        page.evaluate('window.denyLoadout = false')
        press('#utility-retry-save')
        assert not receipt.is_visible() and not retry.is_visible()
        assert receipt.text_content() == ''
        after = saved()
        other = 'ally' if role == 'don' else 'don'
        assert after[role] == 'iris' and after[other] == before[other]
        assert after['episodeOverrides'][role] == {}
        assert after['episodeOverrides'][other] == before['episodeOverrides'][other]
        assert page.locator('#utility-pin-choice').input_value() == 'whisper'
        if not mobile:
            assert page.evaluate("document.activeElement.id==='utility-select'")
        # A corrupt record from another tab must not replace half of the
        # last coherent briefing snapshot. Recovery merges only a deliberate
        # subsequent edit with the next healthy record.
        malformed = {role:'whisper', other:'echo', 'episodeOverrides':None}
        page.evaluate("([key,record]) => localStorage.setItem(key,JSON.stringify(record))", [KEY, malformed])
        briefing(role)
        assert selected.input_value() == 'iris'
        assert 'local saving is unavailable' in page.locator('#utility-description').inner_text()
        assert retry.is_visible() and retry.inner_text() == 'Refresh saved loadout'
        assert not receipt.is_visible()
        # Explicit refresh without pending edits is never a write, even on
        # the failed attempt. A healthy record can be read on the same
        # briefing, without changing role, episode or committing a draft.
        attempts = page.evaluate('window.loadoutWriteAttempts')
        press('#utility-retry-save')
        assert page.evaluate('window.loadoutWriteAttempts') == attempts
        assert selected.input_value() == 'iris' and retry.is_visible()
        if not mobile:
            assert page.evaluate("document.activeElement.id==='utility-retry-save'")
        read_only = {role:'whisper', other:'echo', 'episodeOverrides':{other:{'8':'future-pin'}}, 'future':True}
        page.evaluate("([key,record]) => localStorage.setItem(key,JSON.stringify(record))", [KEY, read_only])
        attempts = page.evaluate('window.loadoutWriteAttempts')
        press('#utility-retry-save')
        assert page.evaluate('window.loadoutWriteAttempts') == attempts
        assert selected.input_value() == 'whisper'
        assert saved() == read_only and not retry.is_visible() and not receipt.is_visible()
        if not mobile:
            assert page.evaluate("document.activeElement.id==='utility-select'")
        page.evaluate("([key,record]) => localStorage.setItem(key,JSON.stringify(record))", [KEY, malformed])
        briefing(role)
        assert selected.input_value() == 'whisper'
        selected.select_option('glyph')
        assert retry.inner_text() == 'Retry saving loadout'
        assert saved() == malformed
        assert receipt.is_visible() and 'Glyph Key' in receipt.inner_text()
        healthy = {role:'whisper', other:'echo', 'episodeOverrides':{other:{'8':'future-pin'}}, 'future':True}
        page.evaluate("([key,record]) => localStorage.setItem(key,JSON.stringify(record))", [KEY, healthy])
        press('#utility-retry-save')
        assert saved() == {role:'glyph', other:'echo', 'episodeOverrides':{other:{'8':'future-pin'}}, 'future':True}
        assert not receipt.is_visible()
        assert not errors, errors
        print(f'{role}: explicit scoped receipt, failed retry, preserved draft, read-only refresh, coherent snapshot recovery and role isolation passed', flush=True)
        ctx.close()
        browser.close()
