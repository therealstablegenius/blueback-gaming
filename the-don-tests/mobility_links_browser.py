"""All nine campaign briefings expose episode-specific vehicle and cave destinations."""
import os
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    page.wait_for_function("()=>(document.body.dataset.ready==='true')")
    page.locator('#play-don').click()
    for ep in range(1,10):
        page.locator('#choose').click()
        assert page.locator('#episode-grid button').count()==9
        page.locator('#episode-grid button').nth(ep-1).click()
        assert page.locator('#mobility-brief').get_attribute('href')==f'./mobility.html?episode={ep}'
        assert page.locator('#cave-brief').get_attribute('href')==f'./mobility.html?episode={ep}&vehicle=dustkart'
        page.locator('#brief-back').click()
    page.locator('#choose').click()
    page.locator('#episode-grid button').nth(8).click()
    page.locator('#cave-brief').click()
    page.wait_for_function("()=>(document.body.dataset.ready==='true')")
    assert page.locator('#role').input_value()=='don'
    assert page.locator('#episode').input_value()=='9'
    assert page.locator('[data-craft=dustkart]').get_attribute('aria-pressed')=='true'
    assert not errors,errors
    print('Nine episode-specific mobility and cave links verified; selected role and cave retained.')
    browser.close()
