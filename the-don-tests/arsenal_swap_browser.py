"""Paired loopback real-DOM/WebGL A/B loadout test, synthetic controller and touch."""
import os
from playwright.sync_api import sync_playwright, expect
from arsenal_menu_pad_browser import BASE, INIT, next_frames, press

def run(browser,mobile):
    context=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    page=context.new_page();errors=[];http=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:http.append((r.status,r.url)) if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
    if not mobile:page.add_init_script('('+INIT+')()')
    page.goto(BASE,wait_until='domcontentloaded');page.bring_to_front()
    expect(page.locator('body')).to_have_attribute('data-ready','true',timeout=30000)
    role='ally' if mobile else 'don';original='mender' if mobile else 'harbor'
    candidate='caretaker' if mobile else 'iris'
    if not mobile:
        next_frames(page,[]);expect(page.locator('#home .menu-pad-help')).to_contain_text('moves focus')
    def click(locator,controller=False):
        if mobile:locator.tap()
        elif controller:
            locator.focus();press(page,0)
        else:locator.click()
    click(page.locator('#play-'+role));click(page.locator('#choose'))
    click(page.locator('#episode-grid button').nth(0 if mobile else 8))
    select=page.locator('#utility-select');comparison=page.locator('#utility-compare-select')
    pane=page.locator('#utility-compare-body');first=pane.locator('article').first;second=pane.locator('article').last
    equip=page.locator('#utility-compare-equip');preview=page.locator('#asset-preview')
    expect(select).to_have_value(original)
    prior=page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")
    click(page.locator('#equipment-toggle'))
    filter=page.locator('#equipment-filter');domain=page.locator('#equipment-domain');search=page.locator('#equipment-search')
    filter.select_option('utility');domain.select_option('Infantry' if mobile else 'Reconnaissance')
    search.fill('Caretaker' if mobile else 'Iris Compass')
    click(page.locator(f'[data-compare-utility="{candidate}"]'),True)
    expect(comparison).to_have_value(candidate)
    expect(page.locator('#utility-compare-return')).to_be_visible()
    expect(second).to_contain_text('per attempt');expect(second).to_contain_text('Cooldown:')
    inspect=second.locator('[data-compare-preview]');click(inspect,True)
    expect(preview).to_have_attribute('data-preview-state','ready');expect(preview).to_have_attribute('data-model-id',candidate)
    high=int(preview.get_attribute('data-triangles'))
    click(page.locator('#preview-quality'),True);expect(preview).to_have_attribute('data-lod','low')
    low=int(preview.get_attribute('data-triangles'));assert 0<low<high
    click(page.locator('#preview-close'),True)
    expect(preview).to_be_hidden();expect(inspect).to_be_focused()
    assert page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")==prior
    for equipped,alternative in [(candidate,original),(original,candidate),(candidate,original)]:
        click(equip,True)
        expect(select).to_have_value(equipped);expect(comparison).to_have_value(alternative)
        expect(first).to_have_attribute('data-utility-id',equipped);expect(second).to_have_attribute('data-utility-id',alternative)
        expect(select).to_be_focused();expect(page.locator('#utility-compare-return')).to_be_hidden()
        expect(page.locator('#utility-description')).to_contain_text('no refill')
        expect(search).to_have_value('Caretaker' if mobile else 'Iris Compass')
        expect(filter).to_have_value('utility')
        expect(domain).to_have_value('Infantry' if mobile else 'Reconnaissance')
        record=page.evaluate("JSON.parse(localStorage.getItem('bb-the-don-loadout-v1'))")
        assert record[role]==equipped and record['don' if mobile else 'ally']==('harbor' if mobile else 'mender')
    # Both cards remain inside their parent; portrait stacks rather than clipping.
    boxes=[first.bounding_box(),second.bounding_box()]
    assert page.evaluate("""() => [...document.querySelectorAll('.utility-compare-cards article')].every(x=>x.scrollWidth<=x.clientWidth+1)""")
    assert boxes[1]['y']>=boxes[0]['y']+boxes[0]['height']-1 if mobile else abs(boxes[1]['y']-boxes[0]['y'])<2
    click(page.locator('#launch'),True)
    page.wait_for_function("TheDon.snapshot()?.screen==='playing'")
    assert page.evaluate('TheDon.snapshot().utility.id')==candidate
    assert not errors and not http,(errors,http)
    print(f'PASS {role}: deliberate equip/revert/re-equip, role isolation, filters, launch, {candidate} triangles {high}/{low}, 0 page/HTTP errors',flush=True)
    context.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        for mobile in [False,True]:run(browser,mobile)
        browser.close()
