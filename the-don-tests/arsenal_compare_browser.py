"""Loopback-only real DOM/WebGL test of the briefing comparison.
Desktop synthetic standard controller and mobile touch-emulated viewport.
"""
import os
from playwright.sync_api import sync_playwright, expect
from arsenal_menu_pad_browser import BASE, INIT, focus, press, choose, next_frames

def run(browser,mobile):
    context=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    page=context.new_page()
    errors=[];http_errors=[]
    page.on('response',lambda res:http_errors.append((res.status,res.url)) if res.status>=400 and not res.url.endswith('/favicon.ico') else None)
    page.on('pageerror',lambda error:errors.append(str(error)))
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
        expect(page.locator('#home .menu-pad-help')).to_contain_text('moves focus')
        focus(page,'#home','#play-don');press(page,0)
        focus(page,'#home','#choose');press(page,0)
        focus(page,'#catalog','#episode-grid button:nth-child(9)');press(page,0)
    expect(page.locator('#briefing')).to_be_visible()
    select=page.locator('#utility-select')
    compare=page.locator('#utility-compare-select')
    pane=page.locator('#utility-compare-body')
    first=pane.locator('article').first
    second=pane.locator('article').last
    current='mender' if mobile else 'harbor'
    expect(select).to_have_value(current)
    expect(pane).to_be_hidden()
    prior=page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")
    # Start with the actual locker, not the standalone comparison select.
    # Narrow the list, open the candidate comparison without equipping, and
    # verify the filter context survives the jump to the comparison controls.
    candidate='caretaker' if mobile else 'float'
    page.locator('#equipment-toggle').click()
    page.locator('#equipment-filter').select_option('utility')
    domain='Infantry' if mobile else 'Rescue'
    page.locator('#equipment-domain').select_option(domain)
    shortcut=page.locator(f'[data-compare-utility="{candidate}"]')
    expect(shortcut).to_be_visible()
    expect(page.locator(f'[data-compare-utility="{current}"]')).to_be_disabled()
    if mobile:
        shortcut.tap()
    else:
        focus(page,'#briefing',f'[data-compare-utility="{candidate}"]');press(page,0)
    expect(compare).to_be_focused()
    expect(compare).to_have_value(candidate)
    expect(page.locator('#equipment-domain')).to_have_value(domain)
    expect(page.locator('#equipment-filter')).to_have_value('utility')
    expect(page.locator('#equipment-controls')).to_be_visible()
    expect(pane).to_be_visible()
    back=page.locator('#utility-compare-return')
    expect(back).to_be_visible()
    label='Caretaker' if mobile else 'Float Petal'
    expect(back).to_have_attribute('aria-label',f'Back to {label} in equipment catalog')
    if mobile:
        back.tap()
    else:
        focus(page,'#briefing','#utility-compare-return');press(page,0)
    expect(shortcut).to_be_focused()
    expect(compare).to_have_value(candidate)
    expect(pane).to_be_visible()
    expect(page.locator('#equipment-domain')).to_have_value(domain)
    expect(page.locator('#equipment-filter')).to_have_value('utility')
    assert page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")==prior
    search=page.locator('#equipment-search')
    search.fill('no-such-equipment')
    expect(back).to_be_hidden()
    expect(shortcut).to_be_hidden()
    search.fill('')
    expect(shortcut).to_be_visible()
    expect(back).to_be_hidden()
    if mobile:
        shortcut.tap()
    else:
        focus(page,'#briefing',f'[data-compare-utility="{candidate}"]');press(page,0)
    expect(back).to_be_visible()
    expect(compare).to_be_focused()
    expect(first).to_have_attribute('data-utility-id',current)
    if mobile:
        expect(second).to_have_attribute('data-compatible','true')
        expect(second).to_contain_text('2 check-ins')
    else:
        expect(second).to_have_attribute('data-compatible','false')
        expect(second).to_contain_text('Not applicable')
        expect(second).to_contain_text('Not usable in this episode')
    assert page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")==prior
    assert page.locator('#preview-canvas canvas').count()==0
    # Compare stays within the briefing card; columns align on desktop and stack on mobile.
    assert page.evaluate("""() => {
      const box=document.querySelector('#utility-compare').getBoundingClientRect();
      return [...document.querySelectorAll('.utility-compare-cards article')].every(a=>{
        const r=a.getBoundingClientRect();return r.left>=box.left-1&&r.right<=box.right+1&&a.scrollWidth<=a.clientWidth+1;
      });
    }""")
    a,b=first.bounding_box(),second.bounding_box()
    assert (b['y']>a['y']+a['height']-1) if mobile else (abs(a['y']-b['y'])<2 and b['x']>a['x'])
    if not mobile:
        buttons=pane.locator('[data-compare-preview]')
        left,right=buttons.nth(0).bounding_box(),buttons.nth(1).bounding_box()
        assert abs((left['y']+left['height'])-(right['y']+right['height']))<2
    page.screenshot(path='compare-mobile.png' if mobile else 'compare-desktop.png',full_page=True)
    # The cards use the same single static turntable. Inspection is read-only
    # even for the chapter-incompatible utility model.
    preview=page.locator('#asset-preview')
    models=[]
    for asset in [current,'caretaker' if mobile else 'float']:
        selector=f'[data-compare-preview="{asset}"]'
        inspect=pane.locator(selector)
        expect(inspect).to_have_attribute('aria-expanded','false')
        if mobile:
            inspect.tap()
        else:
            focus(page,'#briefing',selector);press(page,0)
        expect(preview).to_have_attribute('data-preview-state','ready')
        expect(preview).to_have_attribute('data-model-id',asset)
        expect(inspect).to_have_attribute('aria-expanded','true')
        expect(page.locator('#preview-canvas canvas')).to_have_count(1)
        expect(page.locator('#preview-title')).to_be_focused()
        detailed=int(preview.get_attribute('data-triangles'))
        if mobile:
            page.locator('#preview-quality').tap()
        else:
            focus(page,'#asset-preview','#preview-quality');press(page,0)
        expect(preview).to_have_attribute('data-lod','low')
        reduced=int(preview.get_attribute('data-triangles'))
        assert 0<reduced<detailed
        models.append((asset,detailed,reduced))
        if mobile:
            page.locator('#preview-close').tap()
        else:
            press(page,1)
        expect(preview).to_be_hidden()
        expect(page.locator('#preview-canvas canvas')).to_have_count(0)
        expect(inspect).to_have_attribute('aria-expanded','false')
        expect(inspect).to_be_focused()
        assert page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")==prior
    # Open from comparison, then change that select as a pointer/keyboard user
    # can on the nonmodal briefing. The old opener is removed only after close.
    pane.locator(f'[data-compare-preview="{current}"]').click()
    expect(preview).to_have_attribute('data-preview-state','ready')
    compare.select_option('iris')
    expect(back).to_be_hidden()
    expect(preview).to_be_hidden()
    expect(page.locator('#preview-canvas canvas')).to_have_count(0)
    expect(pane.locator('[data-compare-preview="iris"]')).to_have_attribute('aria-expanded','false')
    assert page.evaluate("localStorage.getItem('bb-the-don-loadout-v1')")==prior
    print('Verified inspection triangles (detailed, reduced):',models)
    if mobile:
        compare.select_option('caretaker')
    if not mobile:
        choose(page,'#briefing','#utility-compare-select','iris')
        focus(page,'#briefing','#utility-compare-equip');press(page,0)
        candidate='iris'
    else:
        page.locator('#utility-compare-equip').tap()
        candidate='caretaker'
    expect(select).to_have_value(candidate)
    expect(pane).to_be_visible()
    expect(compare).to_have_value(current)
    expect(first).to_have_attribute('data-utility-id',candidate)
    expect(second).to_have_attribute('data-utility-id',current)
    expect(second).to_contain_text('per attempt')
    expect(second).to_contain_text('Cooldown:')
    expect(page.locator('#utility-description')).to_contain_text('no refill')
    expect(back).to_be_hidden()
    expect(page.locator(f'[data-compare-utility="{candidate}"]')).to_be_disabled()
    expect(page.locator(f'[data-compare-utility="{current}"]')).to_be_enabled()
    role='ally' if mobile else 'don'
    assert page.evaluate("JSON.parse(localStorage.getItem('bb-the-don-loadout-v1'))")[role]==candidate
    assert page.evaluate("document.activeElement.id")=='utility-select'
    # Review and intentionally revert, then explicitly select the other asset
    # again. This is a single-slot A/B swap, not a second inventory slot.
    equip=page.locator('#utility-compare-equip')
    previous_label='Mender Pod' if mobile else 'Harbor Lens'
    expect(equip).to_have_text('Equip '+previous_label)
    for next_id,comparison_id in [(current,candidate),(candidate,current)]:
        if mobile:
            equip.tap()
        else:
            focus(page,'#briefing','#utility-compare-equip');press(page,0)
        expect(select).to_have_value(next_id)
        expect(compare).to_have_value(comparison_id)
        expect(first).to_have_attribute('data-utility-id',next_id)
        expect(second).to_have_attribute('data-utility-id',comparison_id)
        expect(back).to_be_hidden()
        record=page.evaluate("JSON.parse(localStorage.getItem('bb-the-don-loadout-v1'))")
        assert record[role]==next_id
        assert record['don' if mobile else 'ally']==('harbor' if mobile else 'mender')
    if mobile:
        page.locator('#launch').tap()
    else:
        focus(page,'#briefing','#launch');press(page,0)
    page.wait_for_function("TheDon.snapshot()?.screen==='playing'")
    assert page.evaluate('TheDon.snapshot().utility.id')==candidate
    assert not errors,errors
    assert not http_errors,http_errors
    print(f'PASS {role}: comparison layout, chapter fit, exact catalog return and hidden origin invalidation, two inspected models, focus/LOD, no implicit writes, deliberate equip/revert/re-equip, finite stock and launch; page errors={len(errors)}')
    context.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        for mobile in (False,True):
            run(browser,mobile)
        browser.close()
