"""Real Chromium DOM layout checks using explicit terminal state fixtures.
This is not a campaign playthrough. The exercise calls the canonical inventory
and result renderer on two constructed outcomes; it does not modify the live game.
"""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1','localhost','::1')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE','/usr/bin/chromium'),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for width,height in [(900,700),(390,844),(320,568)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        # Do not boot the actual 3D game in this narrowly scoped DOM fixture.
        page.route('**/the-don/game.js',lambda route:route.fulfill(status=200,content_type='text/javascript',body=''))
        page.goto(URL,wait_until='domcontentloaded')
        page.evaluate("""async()=>{
          const {createRun}=await import('./game-core.js'),{EPISODES}=await import('./campaign.js');
          const {useUtility}=await import('./arsenal.js'),{renderUtilityDebrief}=await import('./arsenal-ui.js');
          const s=createRun(EPISODES[0],'don','runner','triage');
          s.player.hp=78;s.ally.hp=82;
          if(!useUtility(s).ok)throw Error('Triage fixture activation failed');
          s.status='complete';
          document.getElementById('home').hidden=true;
          document.getElementById('result').hidden=false;
          document.getElementById('result-tag').textContent='MISSION COMPLETE';
          document.getElementById('result-title').textContent='Fictional result layout';
          document.getElementById('result-story').textContent=EPISODES[0].ending;
          document.getElementById('result-stats').textContent='Score 500 · Machine encounters 0 · 80 seconds';
          window.resultTest={render:renderUtilityDebrief,createRun,ep:EPISODES[2]};
          renderUtilityDebrief(document.getElementById('result-utility'),s);
        }""")
        section=page.locator('#result-utility')
        assert section.is_visible()
        assert page.locator('#result-utility-summary').inner_text()=='Triage Arc · 1/2 charges used'
        assert page.locator('#result-utility-detail').inner_text()=='Your health restored: 16 · Companion health restored: 16'
        for selector in ['#result-utility','#result-utility-summary','#result-utility-detail']:
            node=page.locator(selector)
            box=node.bounding_box();assert box and box['x']>=0 and box['x']+box['width']<=width+.5,(width,selector,box)
            assert node.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),(width,selector)
        page.evaluate("""()=>{
          const {render,createRun,ep}=window.resultTest,s=createRun(ep,'ally','runner','float');
          s.status='failed';
          render(document.getElementById('result-utility'),s);
        }""")
        assert page.locator('#result-utility-summary').inner_text()=='Float Petal · Not usable in this episode'
        assert page.locator('#result-utility-detail').inner_text()==''
        assert page.locator('#result-utility-detail').is_hidden()
        assert not errors,errors
        print(f'{width}x{height}: completed triage and failed incompatible utility fixtures; no horizontal overflow or stale benefit detail',flush=True)
        ctx.close()
    browser.close()
