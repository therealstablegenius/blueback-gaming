"""Loopback-only real DOM/WebGL test of the briefing comparison.
Desktop synthetic standard controller and mobile touch-emulated viewport.
"""
import os
from playwright.sync_api import sync_playwright, expect
from arsenal_menu_pad_browser import BASE, INIT, focus, press, choose, next_frames

def run(browser,mobile):
    context=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    page=context.new_page()
    errors=[]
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
    if mobile:
        compare.select_option('caretaker')
    else:
        choose(page,'#briefing','#utility-compare-select','float')
    expect(pane).to_be_visible()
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
    page.screenshot(path='compare-mobile.png' if mobile else 'compare-desktop.png',full_page=True)
    if not mobile:
        choose(page,'#briefing','#utility-compare-select','iris')
        focus(page,'#briefing','#utility-compare-equip');press(page,0)
        candidate='iris'
    else:
        page.locator('#utility-compare-equip').tap()
        candidate='caretaker'
    expect(select).to_have_value(candidate)
    expect(pane).to_be_hidden()
    role='ally' if mobile else 'don'
    assert page.evaluate("JSON.parse(localStorage.getItem('bb-the-don-loadout-v1'))")[role]==candidate
    assert page.evaluate("document.activeElement.id")=='utility-select'
    if mobile:
        page.locator('#launch').tap()
    else:
        focus(page,'#briefing','#launch');press(page,0)
    page.wait_for_function("TheDon.snapshot()?.screen==='playing'")
    assert page.evaluate('TheDon.snapshot().utility.id')==candidate
    assert not errors,errors
    print(f'PASS {role}: comparison layout, chapter fit, no implicit writes, deliberate equip, launch; page errors={len(errors)}')
    context.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        for mobile in (False,True):
            run(browser,mobile)
        browser.close()
