"""Real Chromium/WebGL station geometry integration: eight profiles, two screen sizes,
both player roles, quality tiers, and station/chase transitions. No physical device claim."""
import json
import os
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0] + '/mobility.html'
PROFILES = {'zephyr':'flight','wren':'lift','cloudline':'transport','kite':'relay',
            'petal':'deck','tideglide':'bridge','cairn':'rover','deepwatch':'deep'}

with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for viewport,role,quality,opts in [
            ('desktop','don','detailed',dict(viewport={'width':1366,'height':768})),
            ('touch','ally','reduced',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
        ctx=browser.new_context(**opts)
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        for craft,profile in PROFILES.items():
            page.goto(URL+f'?vehicle={craft}&episode=9&role={role}')
            page.wait_for_function("document.body.dataset.ready==='true'")
            page.locator('#quality').select_option(quality)
            page.locator('#start').click()
            page.wait_for_function("TheDonMobility.graphics()?.drawCalls>0",timeout=30000)
            snap=page.evaluate("TheDonMobility.snapshot()")
            assert (snap['role'],snap['episode'],snap['id'])==(role,9,craft)
            graphics=page.evaluate("TheDonMobility.graphics()")
            actual=graphics['station']
            assert actual['profile']==profile and actual['tier']==quality and actual['visible']
            assert actual['triangles']<=500 and actual['meshes']<=23
            page.locator('#aux').click()
            page.wait_for_function("TheDonMobility.snapshot().auxUses===1")
            page.locator('#camera').click()
            page.wait_for_function("TheDonMobility.graphics()?.station.visible===false")
            page.locator('#camera').click()
            page.wait_for_function("TheDonMobility.graphics()?.station.visible===true")
            page.locator('#pause').click()
            assert page.evaluate("TheDonMobility.snapshot().status")=='paused'
            page.locator('#reset').click()
            assert page.locator('#hangar').is_visible() and page.locator('#scene canvas').count()==0
            assert not errors,errors
            print(json.dumps({'viewport':viewport,'role':role,'craft':craft,'profile':profile,'quality':quality,
                'station_triangles':actual['triangles'],'station_meshes':actual['meshes'],
                'scene_triangles':graphics['sceneTriangles'],'draw_calls':graphics['drawCalls']}),flush=True)
        ctx.close()
    browser.close()
