"""Native browser regression for fleet sorting and role/episode handoff."""
import os, json
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
INIT="""localStorage.setItem('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:4,zephyr:0},support:{cairn:3}}));
window.virtualPad={buttons:[]};
Object.defineProperty(navigator,'getGamepads',{value:()=>[{
 index:0,id:'Hangar test pad',mapping:'standard',connected:true,axes:[0,0],
 buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:virtualPad.buttons.includes(i)?1:0}))
}]});"""
with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 cases=[('desktop',{'width':1366,'height':768},'don',9),('mobile',{'width':390,'height':844},'ally',3),('landscape',{'width':844,'height':390},'don',1)]
 for label,size,role,episode in cases:
  ctx=browser.new_context(viewport=size,has_touch=label!='desktop',is_mobile=label!='desktop')
  page=ctx.new_page();page.add_init_script(INIT);errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
  page.goto(URL+f'?vehicle=cairn&role={role}&episode={episode}')
  page.wait_for_function("document.body.dataset.ready==='true' && document.querySelector('#controller-status').textContent==='Controller ready'")
  def ids():return page.locator('#fleet button').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.craft)')
  def selected():return page.locator('#fleet [aria-pressed=true]').get_attribute('data-craft')
  initial=ids();assert len(initial)==32 and selected()=='cairn'
  assert '4/5 rings · 3/5 support' in page.locator('#selected-record').inner_text()
  page.locator('#fleet-order').select_option('pace')
  assert ids()[0]=='solstice' and selected()=='cairn'
  page.locator('#fleet-order').select_option('steering')
  assert ids()[0]=='humming' and selected()=='cairn'
  page.locator('#fleet-order').select_option('untried')
  assert set(ids()[-2:])=={'zephyr','cairn'} and selected()=='cairn'
  page.locator('#fleet-order').select_option('catalog')
  assert ids()==initial
  page.locator('[data-craft=zephyr]').click()
  assert '0/5 rings' in page.locator('#selected-record').inner_text()
  page.locator('[data-group=sub]').click()
  assert ids()==['deepwatch'] and selected()=='deepwatch'
  assert page.locator('#fleet-count').inner_text()=='1 craft'
  assert 'No recorded course' in page.locator('#selected-record').inner_text()
  page.locator('[data-group=all]').click()
  page.locator('#fleet-order').focus()
  page.evaluate('virtualPad.buttons=[15]')
  page.wait_for_function("document.querySelector('#fleet-order').value==='pace'")
  page.evaluate('virtualPad.buttons=[]')
  assert selected()=='deepwatch'
  assert page.locator('#role').input_value()==role and page.locator('#episode').input_value()==str(episode)
  assert page.locator('#start').is_enabled() and not errors,errors
  # In a real embedded cave handoff, ordering must never leak aircraft into the list.
  page.evaluate("""url=>{const frame=document.createElement('iframe');frame.id='embedded-test';frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:20';frame.src=url;document.body.append(frame)}""",URL+'?embedded=1&vehicle=zephyr&episode=8')
  frame=page.frame_locator('#embedded-test')
  frame.locator('#fleet-order').wait_for()
  frame.locator('#fleet-order').select_option('steering')
  assert frame.locator('#fleet button').count()==2
  assert set(frame.locator('#fleet button').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.craft)'))=={'dustkart','shieldkart'}
  assert frame.locator('#episode').input_value()=='8'
  assert frame.locator('#episode').is_disabled() and frame.locator('#role').is_disabled()
  assert not errors,errors
  print(json.dumps({'viewport':label,'fleet':32,'sorts':4,'record':True,'controller_sort':True,'embedded_cave_only':True,'role':role,'episode':episode,'errors':errors}),flush=True)
  ctx.close()
 browser.close()
