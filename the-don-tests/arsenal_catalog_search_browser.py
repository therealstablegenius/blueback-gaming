"""Verify catalog filtering and loadout selection in the isolated THE DON fixture."""
import os, json
from playwright.sync_api import sync_playwright
url=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
with sync_playwright() as p:
  for label, role, utility, query, options in [
    ('desktop','don','iris',' IRIS   Reconnaissance ',{'viewport':{'width':1366,'height':768}}),
    ('mobile','ally','glimpse','glimpse espionage',{'viewport':{'width':390,'height':844},'device_scale_factor':2,'has_touch':True,'is_mobile':True})
  ]:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(**options); errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.locator('#play-'+role).click();page.locator('#choose').click()
    assert page.locator('#episode-grid button').count()==9
    page.locator('#episode-grid button').nth(8).click()
    toggle=page.locator('#equipment-toggle');toggle.click()
    search=page.get_by_label('Find equipment');readiness=page.get_by_label('Readiness')
    domain=page.get_by_label('Domain',exact=True)
    assert search.is_visible() and readiness.is_visible() and domain.is_visible()
    assert page.locator('#equipment-results').inner_text()=='58 of 58 equipment entries'
    # Controls have no overlap with the separately scrollable results.
    controls=page.locator('#equipment-controls').bounding_box()
    results=page.locator('#equipment-catalog').bounding_box()
    assert controls['y']+controls['height']<=results['y']
    assert page.locator('#equipment-catalog [data-asset-id]:visible').count()==58
    visible=page.locator('#equipment-catalog [data-asset-id]:visible')
    assert domain.input_value()=='all' and page.locator('#equipment-clear').is_disabled()
    def option_text(control,key):
      return control.locator('option[value="'+key+'"]').text_content()
    initial=page.evaluate('JSON.stringify(localStorage)')
    assert option_text(readiness,'all')=='All (58)'
    assert option_text(readiness,'vehicle')=='Playable vehicles (33)'
    assert option_text(readiness,'chapter-utility')=='Chapter-compatible utilities (17)'
    assert option_text(readiness,'inspectable')=='All 3D previews (58)'
    assert option_text(domain,'all')=='All domains (58)'
    for choice,count in [('inspectable',58),('prototype',3),('unmodeled',0)]:
      readiness.select_option(choice)
      assert visible.count()==count
      if choice=='unmodeled':
        assert not page.locator('#equipment-catalog').is_visible()
        assert page.locator('#equipment-results').inner_text().startswith('No equipment matches')
      if choice=='prototype':
        assert visible.locator('[data-preview]').count()==count
        assert visible.locator('[data-equip], [data-vehicle]').count()==0
    # Episode 9 has no escort group. The complete catalog and the
    # chapter-compatible view intentionally report different utility counts.
    readiness.select_option('chapter-utility')
    assert visible.count()==17
    assert not page.locator('[data-asset-id=float]').is_visible()
    readiness.select_option('utility')
    assert visible.count()==20
    page.locator('[data-equip=float]').click()
    assert page.locator('#utility-select').input_value()=='float'
    assert 'Not usable in this episode' in page.locator('#utility-description').inner_text()
    page.locator('[data-equip=caretaker]').click()
    assert '1 available check-in' in page.locator('#utility-description').inner_text()
    assert 'Only the companion is eligible' in page.locator('[data-asset-id=caretaker]').inner_text()
    readiness.select_option('baseline')
    assert visible.count()==2
    assert visible.locator('[data-preview]').count()==2
    assert visible.locator('[data-equip],[data-vehicle]').count()==0
    readiness.select_option('prototype');domain.select_option('Medical')
    assert visible.count()==0
    assert option_text(readiness,'all')=='All (2)' and option_text(readiness,'prototype')=='Prototype concepts (0)'
    assert option_text(domain,'Medical')=='Medical (0)' and option_text(domain,'all')=='All domains (3)'
    readiness.select_option('utility');search.fill('triage');assert visible.count()==1
    assert visible.first.get_attribute('data-asset-id')=='triage'
    assert visible.locator('[data-equip=triage]').count()==1
    assert option_text(domain,'Medical')=='Medical (1)' and option_text(domain,'Air')=='Air (0)'
    assert not domain.locator('option[value="Air"]').is_disabled()
    before_filters=page.evaluate('JSON.stringify(localStorage)')
    domain.select_option('Air');assert not page.locator('#equipment-catalog').is_visible()
    assert option_text(readiness,'all')=='All (0)'
    page.locator('#equipment-clear').click()
    assert readiness.input_value()=='all' and domain.input_value()=='all' and search.input_value()==''
    assert visible.count()==58 and page.locator('#equipment-clear').is_disabled()
    assert option_text(readiness,'chapter-utility')=='Chapter-compatible utilities (17)' and option_text(domain,'all')=='All domains (58)'
    assert page.evaluate('JSON.stringify(localStorage)')==before_filters
    assert initial!=before_filters # prior explicit equip, not facet browsing
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    search.fill('deepwatch');readiness.select_option('vehicle');domain.select_option('Sea')
    assert page.locator('#equipment-catalog [data-asset-id]:visible').count()==1
    assert page.locator('[data-vehicle=deepwatch]').get_attribute('href').endswith('vehicle=deepwatch&role='+role+'&episode=9')
    page.locator('[data-preview=deepwatch]').click()
    page.wait_for_function("document.querySelector('#asset-preview').dataset.modelId==='deepwatch'")
    assert int(page.locator('#asset-preview').get_attribute('data-triangles'))>0
    # Changing the domain releases the actual WebGL preview and yields no match.
    domain.select_option('Air')
    assert page.locator('#equipment-results').inner_text().startswith('No equipment matches')
    assert not page.locator('#equipment-catalog').is_visible()
    assert page.locator('#preview-canvas canvas').count()==0
    page.locator('#equipment-clear').click()
    assert search.input_value()=='' and readiness.input_value()=='all' and domain.input_value()=='all'
    assert page.locator('#equipment-catalog [data-asset-id]:visible').count()==58
    readiness.select_option('utility');search.fill(query)
    assert page.locator('#equipment-results').inner_text()=='1 of 58 equipment entries'
    button=page.locator('[data-equip='+utility+']')
    assert button.is_visible() and button.get_attribute('aria-pressed')=='false'
    if label=='mobile':button.tap()
    else:
      button.focus();page.keyboard.press('Enter')
    assert button.get_attribute('aria-pressed')=='true'
    assert page.locator('#utility-select').input_value()==utility
    assert 'charges' in page.locator('#utility-description').inner_text()
    # Direct dropdown selection and catalog selection stay synchronized.
    page.locator('#utility-select').select_option('glyph')
    search.fill('glyph')
    assert page.locator('[data-equip=glyph]').get_attribute('aria-pressed')=='true'
    search.fill(query);page.locator('[data-equip='+utility+']').click()
    page.locator('[data-preview='+utility+']').click()
    page.wait_for_function("document.querySelector('#asset-preview').dataset.modelId===%r" % utility)
    toggle.click()
    assert toggle.get_attribute('aria-expanded')=='false'
    assert not search.is_visible() and not domain.is_visible() and page.locator('#preview-canvas canvas').count()==0
    page.locator('#launch').click()
    page.wait_for_function("TheDon.snapshot().screen==='playing'")
    assert page.evaluate("TheDon.snapshot().mode")==role and page.evaluate("TheDon.snapshot().episode")==9
    assert page.evaluate("TheDon.snapshot().utility.id")==utility
    if label=='mobile':page.locator('#utility-action').tap()
    else:page.keyboard.press('v')
    page.wait_for_function("TheDon.snapshot().utility.charges===2")
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.locator('#continue').click()
    assert page.locator('#utility-select').input_value()==utility
    assert not errors,errors
    print(json.dumps({'viewport':label,'role':role,'episode':9,'model_filter_counts':[58,3,0],'domain_filter':True,'facet_counts':True,'no_filter_writes':True,'filter_results':[58,1,0,58,1],'direct_equip':utility,'preview_released':True,'activated':True,'persisted':True,'errors':errors}),flush=True)
    browser.close()

