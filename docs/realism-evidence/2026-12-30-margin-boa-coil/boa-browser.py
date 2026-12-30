import os, json, pathlib, threading, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path(os.environ.get('BOA_PAIR_ROOT','.')).resolve()
out=pathlib.Path(os.environ.get('BOA_EVIDENCE_DIR','evidence')).resolve(); out.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def __init__(self,*a,**kw): super().__init__(*a,directory=str(root),**kw)
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
reports=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 for variant in ('baseline','candidate'):
  for profile,size,touch in [('desktop',{'width':960,'height':600},False),('touch',{'width':390,'height':844},True)]:
   context=b.new_context(viewport=size,is_mobile=touch,has_touch=touch,device_scale_factor=1)
   context.add_init_script("""localStorage.setItem('inTheMargin.save.v1',JSON.stringify({climbed:[],ledger:null,muted:true}));""")
   page=context.new_page();name=f'{variant}-{profile}';errors=[];external=[];failed=[]
   page.on('pageerror',lambda err: errors.append(str(err)))
   page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' and ('THREE.WebGL' in msg.text or 'Shader Error' in msg.text) else None)
   page.on('response',lambda r: failed.append([r.status,r.url]) if r.status>=400 and 'favicon' not in r.url else None)
   def route(r):
    if r.request.url.startswith(base): r.continue_()
    else: external.append(r.request.url);r.abort()
   page.route('**/*',route)
   record={'variant':variant,'profile':profile}
   url=base+'/'+variant+'/in-the-margin/game/'
   try:
    page.goto(url+'boa-pair.html',wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function('window.evidence',timeout=90000)
    record['rig']=page.evaluate('window.evidence')
    page.screenshot(path=str(out/f'{name}-rig.jpg'),type='jpeg',quality=88,timeout=90000)
    page.goto(url+'index.html',wait_until='domcontentloaded',timeout=90000)
    page.locator('#mission-board button').first.wait_for(timeout=90000)
    assert page.locator('#mission-board button').count()==9
    if touch: page.locator('#mission-board button').first.tap(timeout=90000)
    else: page.locator('#mission-board button').first.click(timeout=90000)
    page.wait_for_function('window.InTheMargin?.tick',timeout=120000)
    page.evaluate('InTheMargin.paused=true; InTheMargin.tick(1/30)')
    page.wait_for_function('window.__marginLive',timeout=90000)
    initial=page.evaluate('InTheMargin.player.pos.toArray()')
    if touch:
     rect=page.locator('#joystick').bounding_box();cdp=context.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']*.17}]})
     active=page.evaluate('InTheMargin.touch.z')
    else:
     page.keyboard.down('w');active=page.evaluate('InTheMargin.keys.KeyW')
    page.evaluate('for(let i=0;i<60;i++) InTheMargin.tick(1/30,false)')
    if touch:
     cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});released=page.evaluate('InTheMargin.touch.z===0')
    else:
     page.keyboard.up('w');released=page.evaluate('!InTheMargin.keys.KeyW')
    record['play']=page.evaluate('''(a)=>{const m=InTheMargin;m.tick(1/30);return {movement:m.player.pos.distanceTo({x:a[0],y:a[1],z:a[2]}),calls:m.renderer.info.render.calls,triangles:m.renderer.info.render.triangles,climbed:m.peaks.map(x=>x.captured),boas:m.serpents.canopyBoas.length,pythons:m.serpents.serpents.length,screen:document.querySelector('.screen.active').id};}''',initial)
    record['play'].update({'activeInput':active,'released':released})
    page.screenshot(path=str(out/f'{name}-play.jpg'),type='jpeg',quality=82,timeout=90000)
    assert active and released and record['play']['movement']>.2 and record['play']['boas']==10 and record['play']['pythons']==14 and not any(record['play']['climbed'])
    if touch: page.locator('#btn-quit').tap(timeout=90000)
    else: page.locator('#btn-quit').click(timeout=90000)
    page.wait_for_selector('#screen-library.active',timeout=90000)
    assert page.evaluate('window.InTheMargin===null')
    assert not errors and not failed and not external, (errors,failed,external)
    record['result']='pass'
   except Exception as e: record.update(result='fail',exception=str(e))
   record.update(pageErrors=errors,blockedExternal=external,httpFailures=failed)
   reports.append(record);print(json.dumps(record),flush=True)
   (out/'browser.json').write_text(json.dumps(reports,indent=2))
   context.close()
 b.close()
server.shutdown()
sys.exit(0 if all(r['result']=='pass' for r in reports) and len(reports)==4 else 1)
