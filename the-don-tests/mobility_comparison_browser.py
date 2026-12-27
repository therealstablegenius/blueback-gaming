"""Chromium regression: one pinned fictional vehicle; no second renderer or save."""
import json
import os
from playwright.sync_api import sync_playwright

BASE = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0]
URL = BASE + '/mobility.html'
INIT = """window.virtualPad={buttons:[]};
Object.defineProperty(navigator,'getGamepads',{value:()=>[{
 index:0,id:'Comparison test',mapping:'standard',connected:true,axes:[0,0],
 buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:+virtualPad.buttons.includes(i)}))
}]});
localStorage.setItem('bb-the-don-living-garden-v1',JSON.stringify({
 courses:{puffer:0,cairn:4,dustkart:2,shieldkart:5},support:{puffer:0,cairn:3}
}));"""

def press(target, button):
    for buttons in ([], [button], []):
        target.evaluate('(v)=>virtualPad.buttons=v', buttons)
        target.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')

def run(target, embedded, role, touch):
    target.wait_for_function("document.body.dataset.ready==='true'")
    assert target.locator('#role').input_value()==role
    assert target.locator('#episode').input_value()=='9'
    pin=target.locator('#fleet-pin')
    clear=target.locator('#fleet-unpin')
    panel=target.locator('#fleet-comparison')
    search=target.locator('#fleet-search')
    before=target.evaluate('JSON.stringify(localStorage)')
    def activate(control):
        if touch:
            control.tap()
        else:
            control.focus()
            press(target,0)
    def row(label):
        return target.locator('#comparison-rows tr').filter(has_text=label).locator('td').all_text_contents()
    reference, candidate=('dustkart','shieldkart') if embedded else ('puffer','cairn')
    reference_name=target.locator('#selected-name').inner_text()
    assert panel.is_hidden()
    activate(pin)
    assert panel.is_visible() and pin.get_attribute('aria-pressed')=='true'
    assert target.locator('#comparison-reference').inner_text()==reference_name+' (reference)'
    assert target.locator('#comparison-selected').inner_text()=='No other craft'
    assert target.locator('#comparison-rows tr').count()==7
    assert row('Best rings')==(['2/5','—'] if embedded else ['0/5','—'])
    assert row('Best support')==(['Not applicable','—'] if embedded else ['0/5','—'])
    assert target.locator('canvas').count()==0
    # A different category can be selected without silently replacing the pin.
    if not embedded:
        target.locator('[data-group=ground]').click()
    activate(target.locator(f'[data-craft={candidate}]'))
    candidate_name=target.locator('#selected-name').inner_text()
    assert target.locator('#comparison-reference').inner_text()==reference_name+' (reference)'
    assert target.locator('#comparison-selected').inner_text()==candidate_name
    assert row('Arcade pace')==(['30','27'] if embedded else ['27','26'])
    assert row('Arcade steering')==(['1.60×','1.30×'] if embedded else ['1.30×','1.15×'])
    assert row('Best rings')==(['2/5','5/5'] if embedded else ['0/5','4/5'])
    assert row('Best support')==(['Not applicable','Not applicable'] if embedded else ['0/5','3/5'])
    assert pin.inner_text()=='Replace reference'
    # Both cards open the SAME canonical, on-demand 3D turntable. Inspection
    # is not selection; switching the model keeps one renderer/context.
    ref_inspect=target.locator('#inspect-reference')
    selected_inspect=target.locator('#inspect-comparison-selection')
    preview=target.locator('#vehicle-inspection')
    def open_model(button, model):
        activate(button)
        target.wait_for_function("document.querySelector('#vehicle-inspection').dataset.previewState==='ready'")
        assert preview.get_attribute('data-model-id')==model
        assert button.get_attribute('aria-expanded')=='true'
        assert target.locator('canvas').count()==1
        high=int(preview.get_attribute('data-triangles'))
        target.locator('#vehicle-preview-quality').click()
        low=int(preview.get_attribute('data-triangles'))
        assert 0<low<high
        return [high,low]
    assert ref_inspect.get_attribute('aria-label')=='Inspect 3D model: '+reference_name
    assert selected_inspect.get_attribute('aria-label')=='Inspect 3D model: '+candidate_name
    ref_triangles=open_model(ref_inspect,reference)
    target.locator('#vehicle-preview-turn').click()
    target.locator('#fleet-order').select_option('steering')
    assert preview.get_attribute('data-rotation')=='45'
    # Click rather than controller here: an open preview scopes controller focus.
    selected_inspect.click()
    target.wait_for_function("document.querySelector('#vehicle-inspection').dataset.modelId==="+json.dumps(candidate))
    assert target.locator('canvas').count()==1
    assert ref_inspect.get_attribute('aria-expanded')=='false'
    assert selected_inspect.get_attribute('aria-expanded')=='true'
    selected_high=int(preview.get_attribute('data-triangles'))
    target.locator('#vehicle-preview-quality').click()
    selected_low=int(preview.get_attribute('data-triangles'))
    assert 0<selected_low<selected_high
    if touch:
        target.locator('#vehicle-preview-close').tap()
    else:
        press(target,1)
    assert preview.is_hidden() and target.locator('canvas').count()==0
    assert target.evaluate('document.activeElement.id')=='inspect-comparison-selection'
    assert target.locator('#selected-name').inner_text()==candidate_name
    assert target.evaluate('JSON.stringify(localStorage)')==before
    # Search and order must not create a second 3D renderer or change the reference.
    target.locator('#fleet-order').select_option('steering')
    assert target.locator('#comparison-selected').inner_text()==candidate_name
    target.locator('#inspect-vehicle').click()
    target.wait_for_function("document.querySelector('#vehicle-inspection').dataset.previewState==='ready'")
    assert target.locator('canvas').count()==1
    search.fill('no matches intentional')
    assert panel.is_visible() and pin.is_disabled() and target.locator('#start').is_disabled()
    assert target.locator('#comparison-selected').inner_text()=='No other craft'
    assert row('Best rings')[1]=='—'
    assert target.locator('canvas').count()==0
    assert selected_inspect.is_hidden() and selected_inspect.is_disabled()
    ref_triangles=open_model(ref_inspect,reference)
    target.locator('#fleet-order').select_option('catalog')
    assert preview.get_attribute('data-model-id')==reference
    target.locator('#vehicle-preview-close').click()
    target.evaluate("document.getElementById('fleet-pin').dispatchEvent(new MouseEvent('click'))")
    assert target.locator('#comparison-reference').inner_text()==reference_name+' (reference)'
    activate(target.locator('#fleet-clear'))
    assert target.locator('#comparison-selected').inner_text()==candidate_name
    assert target.evaluate('document.querySelector("#fleet-comparison").scrollWidth<=document.querySelector("#fleet-comparison").clientWidth')
    assert target.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert target.evaluate('JSON.stringify(localStorage)')==before
    # The real course still uses current selection, role and chapter, never the pinned reference.
    target.locator('#start').click()
    target.wait_for_function('TheDonMobility.graphics()?.drawCalls>0',timeout=30000)
    snap=target.evaluate('TheDonMobility.snapshot()')
    assert (snap['id'],snap['role'],snap['episode'])==(candidate,role,9)
    assert target.locator('canvas').count()==1
    draws=target.evaluate('TheDonMobility.graphics().drawCalls')
    target.locator('#reset').click()
    assert target.locator('canvas').count()==0 and panel.is_visible()
    assert target.locator('#comparison-reference').inner_text()==reference_name+' (reference)'
    assert target.locator('#comparison-selected').inner_text()==candidate_name
    # Replace reference, then unpin in an empty filter state with accessible focus recovery.
    activate(pin)
    assert target.locator('#comparison-reference').inner_text()==candidate_name+' (reference)'
    assert target.locator('#comparison-selected').inner_text()=='No other craft'
    search.fill('no matches intentional')
    activate(clear)
    assert panel.is_hidden() and target.evaluate("document.activeElement.id")=='fleet-search'
    activate(target.locator('#fleet-clear'))
    assert pin.is_enabled()
    assert target.evaluate('JSON.stringify(localStorage)')==before
    # A pinned reference can also be toggled off directly.
    activate(pin);assert panel.is_visible()
    activate(pin);assert panel.is_hidden()
    return {'role':role,'touch_emulation':touch,'embedded':embedded,'reference':reference,'selected':candidate,'draw_calls':draws,'storage_unchanged':True,'single_renderer':True,'reference_triangles':ref_triangles,'selected_triangles':[selected_high,selected_low]}

with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for touch,role in [(False,'don'),(True,'ally')]:
        for embedded in [False,True]:
            ctx=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1366,'height':768},is_mobile=touch,has_touch=touch)
            ctx.add_init_script(INIT)
            page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            child=URL+f'?vehicle={"dustkart" if embedded else "puffer"}&episode=9&role={role}'+('&embedded=1' if embedded else '')
            if embedded:
                host=BASE+'/fleet-comparison-test-host.html'
                page.route(host,lambda route:route.fulfill(content_type='text/html',body=f'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{{margin:0}}iframe{{border:0;width:100vw;height:100vh}}</style><iframe src="{child}"></iframe>'))
                page.goto(host);target=page.frame(url=child);assert target is not None
            else:
                page.goto(child);target=page
            report=run(target,embedded,role,touch)
            assert not errors,errors
            print(json.dumps(report),flush=True)
            ctx.close()
    browser.close()
