"""Regression for loss/recovery of readable local fleet bests; localhost only."""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0] + '/mobility.html'
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1'), 'Use an isolated localhost fixture'
KEY = 'bb-the-don-living-garden-v1'

with sync_playwright() as p:
    opts = {'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}
    browser = p.chromium.launch(**opts, headless=True, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for role, mobile in [('ally', False), ('don', True)]:
        with browser.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': 1366, 'height': 768}, has_touch=mobile, is_mobile=mobile) as ctx:
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script("""(() => {
                const get = Storage.prototype.getItem;
                const set = Storage.prototype.setItem;
                const key = 'bb-the-don-living-garden-v1';
                set.call(localStorage, key, JSON.stringify({courses:{puffer:5,zephyr:0},support:{puffer:5}}));
                window.denyFleetRead = false;
                window.fleetWrites = 0;
                Storage.prototype.getItem = function(k) {
                    if (k === key && window.denyFleetRead) throw new DOMException('Test denial','SecurityError');
                    return get.call(this,k);
                };
                Storage.prototype.setItem = function(k,v) {
                    if (k === key) window.fleetWrites++;
                    return set.call(this,k,v);
                };
            })()""")
            page.goto(URL + '?vehicle=puffer&role=' + role + '&episode=9')
            page.wait_for_function("document.body.dataset.ready==='true'")
            progress = page.locator('#fleet-progress')
            cards = page.locator('#fleet [data-craft]')
            ids = lambda: cards.evaluate_all("(items) => items.map(n => n.dataset.craft)")
            banner = page.locator('#fleet-record-source')
            progress.select_option('complete')
            assert ids() == ['puffer'] and banner.is_hidden()
            page.evaluate('window.denyFleetRead = true')
            progress.select_option('rings')
            assert ids() == ['zephyr'] and banner.is_visible()
            progress.select_option('complete')
            assert ids() == ['puffer'] and banner.is_visible()
            assert 'last readable records' in banner.inner_text()
            assert 'local save unavailable' in page.locator('#selected-record').inner_text()
            assert page.locator('#start').is_enabled()
            # A later readable record is authoritative, even if the older
            # completed craft is no longer present.
            page.evaluate("""key => {
                localStorage.removeItem(key);
                window.denyFleetRead = false;
            }""", KEY)
            progress.select_option('rings')
            assert ids() == [] and banner.is_hidden()
            progress.select_option('complete')
            assert ids() == [] and page.locator('#start').is_disabled()
            progress.select_option('all')
            assert len(ids()) == 33 and page.locator('#start').is_enabled()
            assert page.locator('#role').input_value() == role
            assert page.locator('#episode').input_value() == '9'
            assert page.evaluate('window.fleetWrites') == 0
            assert not errors, errors
            print(f'PASS {role} {"touch-sized" if mobile else "desktop"}: prior bests visible during denial, recovery supersedes cache, 33 craft, no writes/page errors')
    browser.close()
