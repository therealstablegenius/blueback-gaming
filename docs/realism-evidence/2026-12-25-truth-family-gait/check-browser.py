import json, pathlib, os
from playwright.sync_api import sync_playwright
here=pathlib.Path(__file__).parent
base='http://127.0.0.1:8999/docs/realism-evidence/2026-12-25-truth-family-gait/scene.html'
results=[]
with sync_playwright() as p:
    for name,size,touch in [('desktop',{'width':1100,'height':720},False),('touch',{'width':412,'height':760},True)]:
        for version,query in [('before','?original'),('after','')]:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--single-process','--disable-dev-shm-usage'])
            page=browser.new_page(viewport=size,has_touch=touch,is_mobile=touch,device_scale_factor=1)
            errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(base+query);page.wait_for_function('window.results?.webgl===true',timeout=20000)
            start=page.evaluate('window.results')
            if touch: page.locator('#step').tap()
            else: page.keyboard.press('ArrowRight')
            page.wait_for_function('x=>window.results.position[0]>x',arg=start['position'][0])
            mid=page.evaluate('window.results');page.screenshot(path=str(here/f'{name}-{version}.png'))
            if touch: page.locator('#reverse').tap();page.locator('#step').tap()
            else: page.keyboard.press('ArrowLeft');page.keyboard.press('ArrowRight')
            page.wait_for_function('x=>window.results.direction===-1 && window.results.position[0]<x',arg=mid['position'][0])
            final=page.evaluate('window.results')
            assert not errors,errors
            assert final['skinned']==(version=='after')
            results.append(dict(layout=name,variant=version,start=start,mid=mid,final=final,pageErrors=errors))
            browser.close()
(here/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
print(json.dumps(results,indent=2))
