"""Paired local gravity gate. No external requests or production writes."""
import argparse, asyncio, contextlib, hashlib, http.server, json, math, os, pathlib, threading
from playwright.async_api import async_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--root', type=pathlib.Path, required=True)
parser.add_argument('--out',type=pathlib.Path,required=True)
parser.add_argument('--expect-gravity', action='store_true')
args=parser.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(args.root.resolve()),**kw)
    def log_message(self,*a): pass
async def main():
    profiles=[('desktop',{'viewport':{'width':1000,'height':750}}),
              ('touch',{'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True,'device_scale_factor':1})]
    rows=[]
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    try:
        async with async_playwright() as pw:
            opts={'headless':True}
            if os.getenv('CHROMIUM'): opts['executable_path']=os.environ['CHROMIUM']
            browser=await pw.chromium.launch(**opts)
            for mode,profile in profiles:
                page=await browser.new_page(**profile)
                errors=[]; failed=[]; external=[]
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.on('requestfailed',lambda r: failed.append(r.url))
                async def route(r):
                    if not r.request.url.startswith(url):
                        external.append(r.request.url);await r.abort()
                    else:await r.continue_()
                await page.route('**/*',route)
                await page.goto(url);await page.locator('#diagram svg').wait_for()
                for scenario in ['out','in','same']:
                    await page.locator('#direction').select_option(scenario)
                    for percent in [0,50,100]:
                        slider=page.locator('#time')
                        if mode=='desktop':
                            await slider.focus()
                            await page.keyboard.press('Home')
                            if percent==100: await page.keyboard.press('End')
                            elif percent==50:
                                for _ in range(5): await page.keyboard.press('PageUp')
                        else:
                            await slider.scroll_into_view_if_needed()
                            box=await slider.bounding_box()
                            x=box['x']+(2 if percent==0 else box['width']-2 if percent==100 else box['width']/2)
                            await page.touchscreen.tap(x,box['y']+box['height']/2)
                        actual=int(await slider.input_value())
                        assert abs(actual-percent)<=1,(mode,percent,actual)
                        assert f'{actual}%'==await page.locator('#percent').inner_text()
                        info=await page.evaluate("""async ({scenario,actual})=>{
                          const sdk=await import('./transfer.mjs'),ri=scenario==='in'?16e6:8e6,rf=scenario==='out'?16e6:8e6,
                            t=sdk.circularTransfer(4e14,ri,rf), frac=actual/100, p=sdk.atFraction(t,frac);
                          // Independent finite difference, one-sided only at the two endpoints.
                          const f0=Math.max(0,frac-1e-6),f1=Math.min(1,frac+1e-6),r0=sdk.atFraction(t,f0),r1=sdk.atFraction(t,f1);
                          const d=t.coastSeconds*(f1-f0),k=32/Math.sqrt(t.mu/Math.min(ri,rf)),
                            expected=[(r1.x-r0.x)/d*k,-(r1.y-r0.y)/d*k];
                          const svg=document.querySelector('#diagram svg'),v=svg.querySelector('#velocity-vector'),g=svg.querySelector('#gravity-vector'),
                           n=(el,a)=>Number(el.getAttribute(a)),dot=svg.querySelector('circle[stroke="#f6bd64"]'),
                           base=[n(dot,'cx'),n(dot,'cy')],arc=svg.querySelector('polyline').getAttribute('points'),
                           orbits=Array.from(svg.querySelectorAll('circle[fill="none"]'),x=>n(x,'r'));
                          return {metrics:document.querySelector('#metrics').innerText,viewBox:svg.getAttribute('viewBox'),arc,orbits,base,expected,
                            expectedLength:p.speed*k,speed:p.speed,
                            gravity:g?[n(g,'x2')-n(g,'x1'),n(g,'y2')-n(g,'y1')]:null,
                            gravityOrigin:g?[n(g,'x1'),n(g,'y1')]:null,
                            expectedGravity:[-p.x/p.radius*56*(Math.min(ri,rf)/p.radius)**2,p.y/p.radius*56*(Math.min(ri,rf)/p.radius)**2],
                            gravityMetric:(t.mu/p.radius**2).toFixed(2)+' m/s²',vector:v?[n(v,'x2')-n(v,'x1'),n(v,'y2')-n(v,'y1')]:null,
                            origin:v?[n(v,'x1'),n(v,'y1')]:null,svgElements:svg.querySelectorAll('*').length,
                            frame:[svg.getBoundingClientRect().width,svg.getBoundingClientRect().height],overflow:document.body.scrollWidth>innerWidth};
                        }""",{'scenario':scenario,'actual':actual})
                        assert not info['overflow'];assert info['viewBox']=='0 0 400 332'
                        assert info['vector'] is not None and info['origin']==info['base']
                        assert math.dist(info['vector'],info['expected'])<.002
                        assert abs(math.hypot(*info['vector'])-info['expectedLength'])<.002
                        if args.expect_gravity:
                            assert info['gravity'] is not None and info['gravityOrigin']==info['base']
                            assert math.dist(info['gravity'],info['expectedGravity'])<.002
                            assert 'Gravity toward focus' in info['metrics'] and info['gravityMetric'] in info['metrics']
                        else: assert info['gravity'] is None and 'Gravity toward focus' not in info['metrics']
                        info['arcSha256']=hashlib.sha256(info.pop('arc').encode()).hexdigest()
                        info.update(mode=mode,scenario=scenario,target=percent,actual=actual)
                        rows.append(info)
                        if percent==50 and scenario in ('out','in'):
                            await page.locator('#diagram svg').screenshot(path=str(args.out/f'{mode}-{scenario}-50.png'))
                assert not (errors or failed or external),(errors,failed,external)
                await page.close()
            await browser.close()
        print(json.dumps(rows,indent=2))
    finally:server.shutdown();server.server_close()
asyncio.run(main())
