"""Real embedded hangar role and chapter checks with opposing saved role.
The iframe is created by a loopback harness, not by moving in the campaign.
Use cave_entrance_browser.py separately for full surface-to-cave gameplay.
"""
import json,os
from playwright.sync_api import sync_playwright
BASE=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,role,episode,opts in [
        ('desktop','ally',1,dict(viewport={'width':1366,'height':768})),
        ('touch','don',9,dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)),
    ]:
        ctx=browser.new_context(**opts);page=ctx.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(BASE+'/mobility.html')
        page.wait_for_function("document.body.dataset.ready==='true'")
        page.evaluate("""({role,episode})=>{
          localStorage.setItem('bb-the-don-v1',JSON.stringify({mode:role==='don'?'ally':'don'}));
          const frame=document.createElement('iframe');
          frame.id='context-iframe';frame.style='position:fixed;inset:0;width:100%;height:100%;z-index:9999;border:0';
          frame.src='./mobility.html?'+new URLSearchParams({vehicle:'dustkart',role,episode,embedded:'1'});
          document.body.append(frame);
        }""",{'role':role,'episode':episode})
        frame=page.frame_locator('#context-iframe')
        frame.locator('body[data-ready=true]').wait_for(timeout=30000)
        assert frame.locator('#role').input_value()==role, 'embedded role ignored explicit context'
        assert frame.locator('#episode').input_value()==str(episode)
        assert frame.locator('#role').is_disabled() and frame.locator('#episode').is_disabled()
        assert frame.locator('#fleet button').evaluate_all('nodes=>nodes.map(n=>n.dataset.craft).sort()')==['dustkart','shieldkart']
        if label=='touch':frame.locator('#start').tap()
        else:frame.locator('#start').click()
        c=next(f for f in page.frames if 'embedded=1' in f.url)
        c.wait_for_function("TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
        snapshot=c.evaluate('TheDonMobility.snapshot()')
        assert (snapshot['id'],snapshot['role'],snapshot['episode'])==('dustkart',role,episode)
        assert not errors,errors
        print(json.dumps({'viewport':label,'role':role,'episode':episode,'embedded':True,'actual_renderer':True,'errors':errors}),flush=True)
        ctx.close()
    browser.close()
