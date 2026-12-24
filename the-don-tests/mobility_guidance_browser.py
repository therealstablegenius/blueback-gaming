"""Real-browser check for the checkpoint scope; keyboard and touch emulation."""
import os
from playwright.sync_api import sync_playwright
BASE=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
URL=BASE.rsplit('/',1)[0]+'/mobility.html'
with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for craft,role,mobile in [('zephyr','don',False),('deepwatch','ally',True),('cairn','ally',True)]:
    context=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},has_touch=mobile,is_mobile=mobile)
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL+'?vehicle='+craft+'&role='+role+'&episode=9',wait_until='domcontentloaded')
    page.wait_for_function("document.body.dataset.ready==='true'")
    page.locator('#start').click()
    page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
    assert page.locator('#checkpoint-scope').is_visible()
    assert page.locator('#checkpoint-scope').get_attribute('aria-hidden')=='true'
    assert page.locator('#guide').inner_text().startswith('Ring 1 / 5')
    assert 'Inside radius' in page.locator('#alignment-guide').inner_text()
    def motion(direction,key):
      if not mobile:
        page.keyboard.down(key);page.wait_for_timeout(200);page.keyboard.up(key)
      else:
        pos=page.locator('[data-motion='+direction+']').bounding_box()
        cdp=context.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}]})
        page.wait_for_timeout(200);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
    motion('right','ArrowRight')
    page.wait_for_function("parseFloat(document.getElementById('checkpoint-dot').style.left)<50 && document.getElementById('alignment-guide').textContent.includes('Left ')")
    if craft in ['zephyr','deepwatch']:
      motion('down','ArrowDown')
      word='Climb' if craft=='zephyr' else 'Ascend'
      page.wait_for_function("word=>parseFloat(document.getElementById('checkpoint-dot').style.top)<50 && document.getElementById('alignment-guide').textContent.includes(word)",arg=word)
    else:
      motion('down','ArrowDown')
      assert page.locator('#checkpoint-dot').evaluate("(e)=>parseFloat(e.style.top)")==50
    page.locator('#camera').click()
    assert page.locator('#checkpoint-scope').is_visible()
    page.locator('#pause').click()
    snapshot=page.locator('#guide').inner_text(),page.locator('#alignment-guide').inner_text(),page.locator('#checkpoint-dot').get_attribute('style')
    page.wait_for_timeout(200)
    assert snapshot==(page.locator('#guide').inner_text(),page.locator('#alignment-guide').inner_text(),page.locator('#checkpoint-dot').get_attribute('style'))
    page.locator('#reset').click()
    assert not page.locator('#checkpoint-scope').is_visible()
    assert not errors,errors
    context.close()
  browser.close()
