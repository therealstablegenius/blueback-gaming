"""Real WebGL/controller Back navigation regression; run on a local static fixture."""
import json
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

BASE = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html').rsplit('/', 1)[0]
INIT = """window.virtualPad={buttons:[1]};
Object.defineProperty(navigator,'getGamepads',{value:()=>[{
 index:0,id:'Back test',mapping:'standard',connected:true,axes:[0,0],
 buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:+virtualPad.buttons.includes(i)}))
}]});"""

def frames(target, ids):
    target.evaluate("(ids)=>{virtualPad.buttons=ids}", ids)
    target.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")

def tap(target, button):
    frames(target, [button])
    frames(target, [])

def inspect(target):
    # Traverse from the first menu field to the last visible controls using
    # only actual gamepad D-pad and A edges, never DOM clicks.
    for _ in range(50):
        if target.evaluate("document.activeElement.id") == 'inspect-vehicle':
            break
        tap(target, 12)
    assert target.evaluate("document.activeElement.id") == 'inspect-vehicle'
    tap(target, 0)
    target.wait_for_function("document.querySelector('#vehicle-inspection').dataset.previewState==='ready'")
    panel = target.locator('#vehicle-inspection')
    high = int(panel.get_attribute('data-triangles'))
    assert high > 0
    # Heading -> close -> turn -> quality; controller activates both controls.
    tap(target, 13)
    assert target.evaluate("document.activeElement.id") == 'vehicle-preview-close'
    # Wrap backwards within the open inspection rather than reaching Start.
    tap(target, 12)
    assert target.evaluate("document.activeElement.id") == 'vehicle-preview-quality'
    tap(target, 13)
    assert target.evaluate("document.activeElement.id") == 'vehicle-preview-close'
    tap(target, 13)
    assert target.evaluate("document.activeElement.id") == 'vehicle-preview-turn'
    tap(target, 0)
    tap(target, 13)
    assert target.evaluate("document.activeElement.id") == 'vehicle-preview-quality'
    tap(target, 0)
    low = int(panel.get_attribute('data-triangles'))
    assert 0 < low < high
    tap(target, 13)
    assert target.evaluate("document.activeElement.id") == 'vehicle-preview-close'
    # Mouse/keyboard focus can move independently. Controller A must return
    # to the inspection menu without accidentally activating Start.
    target.locator('#start').focus()
    tap(target, 0)
    assert target.evaluate("document.activeElement.id") == 'vehicle-preview-close'
    assert target.evaluate('TheDonMobility.snapshot()') is None
    assert target.locator('#vehicle-preview-canvas canvas').count() == 1
    # Back wins even if A and a directional edge arrive simultaneously.
    frames(target, [0,1,13])
    target.wait_for_function("document.querySelector('#vehicle-inspection').hidden")
    target.wait_for_timeout(250)
    assert target.evaluate("document.activeElement.id") == 'inspect-vehicle'
    assert target.locator('#vehicle-preview-canvas canvas').count() == 0
    assert target.evaluate('TheDonMobility.snapshot()') is None
    return high, low

with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}), headless=True, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for role, mobile in [('don',False),('ally',True)]:
        for embedded in [False, True]:
            ctx = browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},is_mobile=mobile,has_touch=mobile)
            ctx.add_init_script(INIT)
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            if embedded:
                # Test the real child page against a minimal same-origin host;
                # record origin/source exactly as the campaign listener checks.
                host = BASE + '/controller-back-test-host.html'
                craft = 'dustkart'
                child = BASE + '/mobility.html?embedded=1&episode=9&vehicle='+craft
                page.route(host, lambda route: route.fulfill(content_type='text/html',body=f"""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{{margin:0}}iframe{{width:100vw;height:100vh;border:0}}</style><script>window.events=[];localStorage.setItem('bb-the-don-v1',JSON.stringify({{mode:'{role}'}}));addEventListener('message',e=>{{if(e.source===document.querySelector('iframe').contentWindow)events.push({{data:e.data,origin:e.origin}})}})</script><iframe src="{child}"></iframe>"""))
                page.goto(host)
                target = page.frame(url=child)
                assert target is not None
            else:
                craft = 'deepwatch'
                child = BASE + '/mobility.html?episode=9&vehicle='+craft+'&role='+role
                # Intercept only the return destination: proves actual link
                # navigation without claiming to exercise full campaign game.
                page.route(BASE+'/index.html', lambda route:route.fulfill(content_type='text/html',body='<title>Campaign return fixture</title>'))
                page.goto(child)
                target = page
            target.wait_for_function("document.body.dataset.ready==='true'")
            target.wait_for_timeout(250)
            assert target.url == child
            assert target.locator('#role').input_value() == role
            assert target.locator('#episode').input_value() == '9'
            frames(target, [])
            target.wait_for_function("document.getElementById('controller-status').textContent==='Controller ready'")
            high,low=inspect(target)
            assert target.url == child
            if embedded:
                assert page.evaluate('events') == []
            # A fresh press (release first) returns from the hangar.
            frames(target, [])
            target.evaluate('virtualPad.buttons=[1]')
            if embedded:
                page.wait_for_function('events.length===1', timeout=5000)
                page.wait_for_timeout(300)
                u=urlsplit(BASE)
                assert page.evaluate('events')==[{'data':'the-don-return-to-mission','origin':f'{u.scheme}://{u.netloc}'}]
                assert target.url == child  # no iframe-local navigation
            else:
                page.wait_for_url(BASE+'/index.html', timeout=5000)
                assert page.title() == 'Campaign return fixture'
            assert not errors,errors
            print(json.dumps({'role':role,'touch_emulation':mobile,'embedded':embedded,'craft':craft,'preview_triangles':[high,low],'controller_turn_lod_close':True,'inspection_focus_scope':True,'fresh_back_return':True,'page_errors':errors}),flush=True)
            ctx.close()
    browser.close()
