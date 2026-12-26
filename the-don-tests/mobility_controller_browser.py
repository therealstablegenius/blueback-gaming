"""Standard virtual gamepad on actual Chromium; desktop and mobile emulation, not physical devices."""
import os,json
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
INIT="""window.virtualPad={connected:true,buttons:[],axes:[0,0]};
Object.defineProperty(navigator,'getGamepads',{value:()=>window.virtualPad.connected?[{
  index:0,id:'Virtual standard test pad',mapping:'standard',connected:true,axes:window.virtualPad.axes,
  buttons:Array.from({length:16},(_,i)=>({pressed:window.virtualPad.buttons.includes(i),value:window.virtualPad.buttons.includes(i)?1:0}))
}]:[]});"""
with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
  ctx=browser.new_context(**opts);page=ctx.new_page();page.add_init_script(INIT);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL+'?vehicle=deepwatch&episode=9');page.wait_for_function("document.body.dataset.ready==='true' && document.getElementById('controller-status').textContent==='Controller ready'")
  # Set buttons across at least two rendered polling frames; next button starts from release.
  def buttons(ids):
   page.evaluate("(ids)=>{virtualPad.buttons=ids}",ids)
   page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
  def tap(i):buttons([i]);buttons([])
  def snap():return page.evaluate('TheDonMobility.snapshot()')
  # Starting at zero DOM focus, D-pad moves from role select to episode, then detail.
  tap(13);assert page.evaluate('document.activeElement.id')=='episode'
  tap(14);assert page.locator('#episode').input_value()=='8'
  tap(13);assert page.evaluate('document.activeElement.id')=='quality'
  tap(15);tap(15);assert page.locator('#quality').input_value()=='reduced'
  # Navigate backwards through role and then wrap to the start button.
  tap(12);tap(12);assert page.evaluate('document.activeElement.id')=='role'
  tap(15);assert page.locator('#role').input_value()=='don'
  role='don' if label=='desktop' else 'ally'
  if role=='ally':tap(14);assert page.locator('#role').input_value()=='ally'
  tap(12);assert page.evaluate('document.activeElement.id')=='start'
  buttons([0]);page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'",timeout=30000)
  page.wait_for_timeout(350);assert snap()['auxUses']==0
  buttons([]);page.wait_for_function("document.getElementById('controller-status').textContent==='Controller ready'")
  assert snap()['id']=='deepwatch' and snap()['role']==role and snap()['episode']==8
  before=snap();page.evaluate("virtualPad.axes=[1,-1];virtualPad.buttons=[5]")
  page.wait_for_function("v=>TheDonMobility.snapshot().player.x>v.player.x+.1 && TheDonMobility.snapshot().player.y>v.player.y && TheDonMobility.snapshot().throttle>v.throttle",arg=before,timeout=20000)
  page.evaluate("virtualPad.axes=[0,0]");buttons([])
  buttons([3]);page.wait_for_function("TheDonMobility.snapshot().view==='chase'");page.wait_for_timeout(250);assert snap()['view']=='chase';buttons([])
  tap(2);assert not snap()['lights']
  tap(1);assert snap()['auxMode']=='rescue' and snap()['auxUses']==1
  # Menu pause, disconnect, then reconnect while holding Menu must not auto-resume.
  tap(9);assert snap()['status']=='paused';frozen=snap()
  page.wait_for_timeout(200);assert snap()==frozen
  # Camera/light remain available to controller-only players while paused.
  # Simultaneous steering and A/aux inputs must not affect the course.
  page.evaluate("virtualPad.axes=[1,-1]")
  buttons([0,2,3,5]);page.wait_for_function("v=>TheDonMobility.snapshot().view!==v.view && TheDonMobility.snapshot().lights!==v.lights",arg=frozen)
  inspected=snap()
  assert dict(inspected,view=frozen['view'],lights=frozen['lights'])==frozen
  page.wait_for_timeout(350);assert snap()==inspected # no repeat while held
  page.evaluate("virtualPad.axes=[0,0]");buttons([]);buttons([2,3]);buttons([])
  page.wait_for_function("v=>TheDonMobility.snapshot().view===v.view && TheDonMobility.snapshot().lights===v.lights",arg=frozen)
  assert snap()==frozen
  tap(9);assert snap()['status']=='playing'
  # Pointer/click resume must not inherit motion held through pause.
  page.evaluate("virtualPad.axes=[1,-1]");buttons([5])
  page.locator('#pause').click();assert snap()['status']=='paused';held=snap()
  page.locator('#pause').click();assert snap()['status']=='playing'
  page.wait_for_function("z=>TheDonMobility.snapshot().player.z<z",arg=held['player']['z']);after=snap()
  assert after['player']['x']==held['player']['x'] and after['player']['y']==held['player']['y'] and after['throttle']==held['throttle']
  assert after['player']['z']<held['player']['z']
  page.wait_for_function("document.getElementById('controller-status').textContent==='Release controller controls to continue'")
  page.evaluate("virtualPad.axes=[0,0]");buttons([])
  page.wait_for_function("document.getElementById('controller-status').textContent==='Controller ready'")
  page.evaluate("virtualPad.connected=false")
  page.wait_for_function("TheDonMobility.snapshot().status==='paused'")
  frozen=snap()['player']
  page.evaluate("virtualPad.buttons=[9];virtualPad.connected=true")
  page.wait_for_timeout(250);assert snap()['status']=='paused' and snap()['player']==frozen
  buttons([]);tap(9);assert snap()['status']=='playing'
  tap(9);tap(1);assert page.locator('#hangar').is_visible();assert page.locator('#scene canvas').count()==0
  assert not errors,errors
  print(json.dumps({'viewport':label,'role_selected':role,'menu':True,'role':True,'episode':True,'quality':True,'motion_power':True,'view_latch':True,'lights':True,'rescue':True,'pause':True,'paused_controller_inspection':True,'resume_neutral_gate':True,'disconnect_rearm':True,'hangar_disposal':True,'errors':errors}),flush=True)
  ctx.close()
 browser.close()
