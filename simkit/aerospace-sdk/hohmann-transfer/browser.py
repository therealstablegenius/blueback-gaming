"""Offline fixture gate; requires installed Playwright and Chromium. No site or production writes."""
import asyncio, subprocess, sys, pathlib, os
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent
async def main():
    server=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1','--directory',str(ROOT)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        await asyncio.sleep(.7)
        async with async_playwright() as p:
            args={'headless':True}
            if os.getenv('CHROMIUM'): args['executable_path']=os.environ['CHROMIUM']
            b=await p.chromium.launch(**args)
            for mode,opts in [('desktop',{'viewport':{'width':1000,'height':750}}),('touch',{'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True,'device_scale_factor':1})]:
                page=await b.new_page(**opts);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                await page.goto('http://127.0.0.1:8765/')
                await page.locator('#diagram svg').wait_for()
                first=await page.locator('#metrics').inner_text()
                if mode == 'touch':
                    box=await page.locator('#time').bounding_box()
                    await page.touchscreen.tap(box['x']+box['width']-2,box['y']+box['height']/2)
                else:
                    await page.locator('#time').focus()
                    await page.keyboard.press('End')
                assert '100%' in await page.locator('#percent').inner_text()
                assert first != await page.locator('#metrics').inner_text()
                await page.locator('#direction').select_option('in')
                assert '16000.00 km' in await page.locator('#metrics').inner_text()
                assert await page.locator('body').evaluate('(b)=>b.scrollWidth <= innerWidth')
                assert not errors,errors
                await page.screenshot(path=str(ROOT / (mode+'.png')))
                print(mode,'PASS')
                await page.close()
            await b.close()
    finally: server.terminate()
asyncio.run(main())
