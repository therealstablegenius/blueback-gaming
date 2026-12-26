"""Real desktop and portrait WebGL handoff from all nine campaign briefings.
The selected campaign role is authoritative even if another tab changes the
shared role preference immediately before opening an operation.
"""
import json
import os
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
def target(link,role,episode,vehicle=None,embedded=False):
    parts=urlparse(link)
    expected={'role':[role],'episode':[str(episode)]}
    if vehicle: expected['vehicle']=[vehicle]
    if embedded: expected['embedded']=['1']
    assert parts.path=='./mobility.html' and parse_qs(parts.query)==expected,(link,expected)
def opposing_preference(page,role):
    # Simulate another tab's legitimate update of the role preference. It
    # does not modify the active campaign's in-memory simulation or loadout.
    page.evaluate("""role=>{
      const saved=JSON.parse(localStorage.getItem('bb-the-don-v1'));
      saved.mode=role==='don'?'ally':'don';
      localStorage.setItem('bb-the-don-v1',JSON.stringify(saved));
    }""",role)

with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,opts,role,chapter in [
        ('desktop',dict(viewport={'width':1366,'height':768}),'don',9),
        ('touch',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1),'ally',4),
    ]:
        context=browser.new_context(**opts)
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def activate(selector):
            loc=page.locator(selector)
            loc.tap() if label=='touch' else loc.click()
        page.goto(URL)
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
        activate('#play-'+role)
        target(page.locator('#mobility-home').get_attribute('href'),role,1)
        for ep in range(1,10):
            activate('#choose')
            assert page.locator('#episode-grid button').count()==9
            activate(f'#episode-grid button:nth-child({ep})')
            target(page.locator('#mobility-brief').get_attribute('href'),role,ep)
            target(page.locator('#cave-brief').get_attribute('href'),role,ep,'dustkart')
            activate('#brief-back')
        # Actually launch a standalone specific craft through the briefing,
        # with the opposite role still stored as the cross-tab preference.
        activate('#choose');activate(f'#episode-grid button:nth-child({chapter})')
        opposing_preference(page,role)
        activate('#cave-brief')
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
        assert page.locator('#role').input_value()==role
        assert page.locator('#episode').input_value()==str(chapter)
        assert page.locator('[data-craft=dustkart]').get_attribute('aria-pressed')=='true'
        activate('#start')
        page.wait_for_function("TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        run=page.evaluate('TheDonMobility.snapshot()')
        assert (run['id'],run['role'],run['episode'])==('dustkart',role,chapter)
        assert not errors,errors
        print(json.dumps({'viewport':label,'role':role,'briefings':9,'actual_operation':run['id'],'chapter':chapter,'stale_storage_resisted':True,'errors':errors}),flush=True)
        context.close()
    browser.close()
