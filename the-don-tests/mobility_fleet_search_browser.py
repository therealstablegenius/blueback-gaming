"""Real WebGL fleet search. Desktop/touch emulation and synthetic standard pad, not physical hardware."""
import json
import os
from playwright.sync_api import sync_playwright

BASE = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0]
URL = BASE + '/mobility.html'
INIT = """window.virtualPad={buttons:[]}; Object.defineProperty(navigator,'getGamepads',{value:()=>[{
 index:0,id:'Hangar search test',mapping:'standard',connected:true,axes:[0,0],
 buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:+virtualPad.buttons.includes(i)}))
}]});"""

def ids(target):
    return target.locator('#fleet button').evaluate_all('nodes=>nodes.map(n=>n.dataset.craft)')

def set_pad(target, buttons):
    target.evaluate('(buttons)=>virtualPad.buttons=buttons',buttons)
    target.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')

def run(target, embedded, role, touch):
    target.wait_for_function("document.body.dataset.ready==='true'")
    search=target.locator('#fleet-search')
    clear=target.locator('#fleet-clear')
    start=target.locator('#start')
    trigger=target.locator('#inspect-vehicle')
    panel=target.locator('#vehicle-inspection')
    initial=target.evaluate('JSON.stringify(localStorage)')
    expected='shieldkart' if embedded else 'puffer'
    assert target.locator('#role').input_value()==role
    assert target.locator('#episode').input_value()=='9'
    assert len(ids(target))==(2 if embedded else 33)
    trigger.click();target.wait_for_function("document.querySelector('#vehicle-inspection').dataset.previewState==='ready'")
    assert target.locator('#vehicle-preview-canvas canvas').count()==1
    search.fill('SHIELDRUNNER' if embedded else 'REMOTE   SURVEY')
    assert ids(target)==(['shieldkart'] if embedded else ['kite','mosaic','puffer'])
    assert panel.is_hidden() and target.locator('#vehicle-preview-canvas canvas').count()==0
    if not embedded:
        target.locator('[data-group=relief]').click()
        assert ids(target)==['mosaic','puffer']
        target.locator('#fleet-order').select_option('pace')
        assert ids(target)==['puffer','mosaic']
    target.locator(f'[data-craft={expected}]').click()
    trigger.click();target.wait_for_function("document.querySelector('#vehicle-inspection').dataset.previewState==='ready'")
    target.evaluate("window.testCanvas=document.querySelector('#vehicle-preview-canvas canvas')")
    search.fill('shield' if embedded else 'survey')
    assert target.evaluate("window.testCanvas===document.querySelector('#vehicle-preview-canvas canvas')")
    high=int(panel.get_attribute('data-triangles'))
    target.locator('#vehicle-preview-quality').click()
    low=int(panel.get_attribute('data-triangles'))
    assert 0<low<high
    search.fill('unmatched imaginary craft xyz')
    assert ids(target)==[] and target.locator('#fleet-count').inner_text()=='0 craft'
    assert target.locator('#fleet-empty').is_visible() and target.locator('#selected-craft').is_hidden()
    assert start.is_disabled() and trigger.is_disabled() and panel.is_hidden()
    assert target.locator('#vehicle-preview-canvas canvas').count()==0
    # Even a stray dispatched click must not enter the stale selection.
    target.evaluate("document.querySelector('#start').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    assert target.evaluate('TheDonMobility.snapshot()') is None
    assert target.evaluate('JSON.stringify(localStorage)')==initial
    if touch:
        clear.tap()
    else:
        clear.focus();set_pad(target,[]);set_pad(target,[0]);set_pad(target,[])
    assert search.input_value()=='' and clear.is_disabled()
    assert not start.is_disabled() and not trigger.is_disabled()
    assert target.locator('#fleet [aria-pressed=true]').get_attribute('data-craft')==expected
    assert target.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert target.evaluate('JSON.stringify(localStorage)')==initial
    # Combine a zero-result record facet with text and domain, then recover
    # using the new reset button without losing role, episode, or ordering.
    progress=target.locator('#fleet-progress')
    reset=target.locator('#fleet-reset-filters')
    assert progress.locator('option[value=all]').inner_text().endswith('(2)' if embedded else '(12)')
    progress.select_option('complete')
    assert ids(target)==[] and start.is_disabled() and reset.is_enabled()
    search.fill('unmatched imaginary craft xyz')
    assert progress.locator('option[value=all]').inner_text().endswith('(0)')
    if touch:
        reset.tap()
    else:
        reset.focus();set_pad(target,[]);set_pad(target,[0]);set_pad(target,[])
    assert search.input_value()=='' and progress.input_value()=='all' and reset.is_disabled()
    assert len(ids(target))==(2 if embedded else 33)
    assert target.locator('#fleet [aria-pressed=true]').get_attribute('data-craft')==expected
    assert target.locator('#categories [aria-pressed=true]').get_attribute('data-group')==('land' if embedded else 'all')
    assert target.locator('#fleet-order').input_value()==('catalog' if embedded else 'pace')
    assert target.locator('#role').input_value()==role and target.locator('#episode').input_value()=='9'
    assert target.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert target.evaluate('JSON.stringify(localStorage)')==initial
    start.click();target.wait_for_function('TheDonMobility.graphics()?.drawCalls>0',timeout=30000)
    snap=target.evaluate('TheDonMobility.snapshot()')
    assert (snap['id'],snap['role'],snap['episode'])==(expected,role,9)
    metrics=target.evaluate('TheDonMobility.graphics()')
    target.locator('#reset').click()
    assert target.locator('#scene canvas').count()==0
    assert target.locator('#fleet [aria-pressed=true]').get_attribute('data-craft')==expected
    assert target.evaluate('JSON.stringify(localStorage)')==initial
    return {'role':role,'touch_emulation':touch,'embedded':embedded,'vehicle':expected,'preview_triangles':[high,low],'course_draws':metrics['drawCalls'],'empty_state_guard':True,'storage_unchanged':True}

with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for touch,role in [(False,'don'),(True,'ally')]:
        for embedded in [False,True]:
            ctx=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1366,'height':768},is_mobile=touch,has_touch=touch)
            ctx.add_init_script(INIT);page=ctx.new_page();errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            child=URL+f'?vehicle={"dustkart" if embedded else "deepwatch"}&episode=9&role={role}'+('&embedded=1' if embedded else '')
            if embedded:
                host=BASE+'/fleet-search-test-host.html'
                page.route(host,lambda route:route.fulfill(content_type='text/html',body=f'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{{margin:0}}iframe{{border:0;width:100vw;height:100vh}}</style><iframe src="{child}"></iframe>'))
                page.goto(host);target=page.frame(url=child);assert target is not None
            else:
                page.goto(child);target=page
            report=run(target,embedded,role,touch)
            assert not errors,errors
            print(json.dumps(report),flush=True);ctx.close()
    browser.close()
