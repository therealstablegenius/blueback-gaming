"""Local-only briefing comparison pin regression; synthetic controller + touch.
Run with built shared Three.js and game-input.js. No production requests.
"""
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
from arsenal_menu_pad_browser import BASE, INIT, focus, press, choose, next_frames

assert urlparse(BASE).hostname in ('127.0.0.1','localhost','::1'), 'Use loopback fixture only'

def run(browser, mobile):
    context = browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768}, is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    role, episode, candidate = ('ally',1,'float') if mobile else ('don',9,'iris')
    other = 'don' if mobile else 'ally'
    defaults = {'don':'harbor','ally':'mender'}
    seed = {**defaults, 'episodeOverrides':{'don':{'2':'glyph'},'ally':{'2':'supply'}}}
    page.add_init_script("""(() => {
      localStorage.setItem('bb-the-don-loadout-v1', JSON.stringify(%s));
    })()""" % json.dumps(seed))
    if not mobile:
        page.add_init_script('('+INIT+')()')
    page.goto(BASE,wait_until='domcontentloaded')
    page.bring_to_front()
    expect(page.locator('body')).to_have_attribute('data-ready','true',timeout=30000)
    if mobile:
        page.locator('#play-ally').tap()
        page.locator('#choose').tap()
        page.locator('#episode-grid button').first.tap()
    else:
        next_frames(page,[])
        focus(page,'#home','#play-don');press(page,0)
        focus(page,'#home','#choose');press(page,0)
        focus(page,'#catalog','#episode-grid button:nth-child(9)');press(page,0)
    expect(page.locator('#briefing')).to_be_visible()
    picker = page.locator('#utility-select')
    pin = page.locator('#utility-compare-pin')
    scope = page.locator('#utility-compare-scope')
    compare = page.locator('#utility-compare-select')
    record = lambda:page.evaluate("JSON.parse(localStorage.getItem('bb-the-don-loadout-v1'))")
    expect(picker).to_have_value(defaults[role])
    if not mobile:
        choose(page,'#briefing','#utility-compare-select','float')
        expect(pin).to_be_disabled()
        expect(scope).to_contain_text('chapter-compatible')
        expect(scope).to_contain_text('Not usable in affected episodes 3, 5, 6, 8, 9.')
        expect(scope).to_contain_text('5 newly unavailable.')
    if mobile:
        compare.select_option(candidate)
    else:
        choose(page,'#briefing','#utility-compare-select',candidate)
    expect(pin).to_be_enabled()
    expect(pin).to_contain_text(f'episode {episode} only')
    expect(scope).to_contain_text('8 unpinned episodes')
    if mobile:
        expect(scope).to_contain_text('Not usable in affected episodes 3, 5, 6, 8, 9.')
        expect(scope).to_contain_text('5 newly unavailable.')
    else:
        expect(scope).to_contain_text('Usable in all affected episodes.')
    assert record()==seed
    box = page.evaluate("""() => {
      const b=document.querySelector('#utility-compare').getBoundingClientRect();
      const p=document.querySelector('#utility-compare-pin').getBoundingClientRect();
      return p.left>=b.left-1&&p.right<=b.right+1&&p.height>=44;
    }""")
    assert box
    if mobile:
        pin.tap()
    else:
        focus(page,'#briefing','#utility-compare-pin');press(page,0)
    expect(picker).to_have_value(candidate)
    expect(picker).to_be_focused()
    expect(pin).to_be_hidden()
    expect(compare).to_have_value(defaults[role])
    expect(scope).to_contain_text(f'existing episode {episode} pin')
    expect(scope).to_contain_text('Usable in all affected episodes.')
    saved=record()
    assert all(saved[r]==defaults[r] for r in defaults)
    assert saved['episodeOverrides'][role]=={**seed['episodeOverrides'][role],str(episode):candidate}
    assert saved['episodeOverrides'][other]==seed['episodeOverrides'][other]
    if mobile:
        page.locator('#launch').tap()
    else:
        focus(page,'#briefing','#launch');press(page,0)
    page.wait_for_function("TheDon.snapshot()?.screen==='playing'")
    snap=page.evaluate('TheDon.snapshot()')
    assert (snap['mode'],snap['episode'],snap['utility']['id'])==(role,episode,candidate),snap
    assert not errors,errors
    context.close()
    print(f'PASS {role} episode {episode}: scope, explicit pin, saved defaults and other role unchanged, focus, bounds and selected inventory',flush=True)

if __name__=='__main__':
    with sync_playwright() as p:
        for mobile in (False,True):
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
            try:
                run(browser,mobile)
            finally:
                browser.close()
