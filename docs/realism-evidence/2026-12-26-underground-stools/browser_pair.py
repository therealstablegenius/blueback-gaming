"""Run with Chromium/SwiftShader and exact main source via BASELINE_FILE.
Local assets only. Instrumentation is appended to HTTP-served diagnostic copies,
not shipped in runtime. Fixed camera PNG/JPEG capture, actual controls otherwise.
"""
import base64, json, os, threading, time
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
ROOT=Path.cwd()
out=Path(__file__).parent
floor=ROOT/'axiom0-casino/floor'
old=Path(os.environ['UG_BASELINE_FILE']).read_bytes()
fresh=(floor/'underground.js').read_bytes()
three=Path(os.environ.get('THREE_MODULE',str(floor/'three.module.js')))
probe=b"""
\nwindow.__ugProbe={capture(){
 const fixed=camera.clone();const target=coarse?[-3.60,.40,-3.55]:[0,.40,-3.55];fixed.position.set(...(coarse?[-3.60,1.12,-1.88]:[0,1.30,.8]));fixed.lookAt(...target);
 fixed.updateMatrixWorld(true);renderer.render(scene,fixed);
 return {image:renderer.domElement.toDataURL('image/png'),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  camera:fixed.position.toArray(),target,aspect:fixed.aspect,doorCount:doorMeshes.length,patrons:figMap.length,quality:{high,low},webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)};
}, state(){return {position:camera.position.toArray(),clock:document.querySelector('#clock').textContent,doors:DOORS.length,quiet,coarse};}};
"""
allowed=['underground.html','underground.css','underground.js','underground-core.js','underground-store.js','bb-speech.js','three.module.js']
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  parts=urlparse(self.path).path.strip('/').split('/')
  if len(parts)!=2 or parts[0] not in ('before','after') or parts[1] not in allowed:
   self.send_error(404);return
  ver,name=parts
  data=(old if ver=='before' else fresh)+probe if name=='underground.js' else (three if name=='three.module.js' else floor/name).read_bytes()
  self.send_response(200);self.send_header('Content-Type',{'html':'text/html','css':'text/css','js':'text/javascript'}[name.split('.')[-1]]);self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
results=[]
with sync_playwright() as p:
 for ver in ('before','after'):
  for name,viewport,q,touch in [('desktop-high',{'width':1100,'height':700},'high',False),('touch-low',{'width':390,'height':844},'low',True),('desktop-default',{'width':1100,'height':700},'auto',False)]:
   print(ver,name,flush=True)
   browser=p.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--no-zygote'],headless=True,timeout=30000)
   context=browser.new_context(viewport=viewport,is_mobile=touch,has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
   page=context.new_page()
   errors=[]; page.on('pageerror',lambda error:errors.append(str(error)))
   try:
    page.goto(f'{url}/{ver}/underground.html?quality={q}',wait_until='load',timeout=60000)
    page.wait_for_function('window.UG && window.__ugProbe && document.querySelector("#clock").textContent.length>0',timeout=60000)
    before=page.evaluate('__ugProbe.state()')
    capture=page.evaluate('__ugProbe.capture()')
    binary=base64.b64decode(capture.pop('image').split(',')[1])
    image=Image.open(BytesIO(binary)).convert('RGB'); image.save(out/f'{ver}-{name}.jpg',quality=91,optimize=True)
    # Actual keyboard or touch controls on source page; panel interactions are native clicks.
    if touch:
     b=page.locator('[data-move="w"]').bounding_box(); cdp=context.new_cdp_session(page); x=b['x']+b['width']/2;y=b['y']+b['height']/2
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
     page.wait_for_timeout(180)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
     page.locator('canvas').focus();page.keyboard.down('w');page.wait_for_timeout(150);page.keyboard.up('w')
    moved=page.evaluate('__ugProbe.state()')
    assert moved['position'][2]<before['position'][2]-.45,(before,moved)
    # Confirm movement releases; only discrete input changed, must stop afterwards.
    page.wait_for_timeout(150);stopped=page.evaluate('__ugProbe.state()')
    assert abs(stopped['position'][2]-moved['position'][2])<.2,(moved,stopped)
    page.get_by_role('button',name='Doors',exact=True).click()
    doors=page.locator('#panel a').count();assert doors==9
    assert page.get_by_role('button',name='Doors',exact=True).get_attribute('aria-expanded')=='true'
    page.get_by_role('button',name='Doors',exact=True).click()
    assert page.locator('#panel').is_hidden()
    page.get_by_role('button',name='Council',exact=True).click()
    assert page.get_by_role('button',name='SOUND: OFF',exact=True).is_visible()
    page.get_by_role('button',name='Council',exact=True).click()
    # Render was real; confirm the world still ticks and no JS exceptions.
    assert not errors,errors
    assert capture['doorCount']==9
    assert capture['quality']=={'high':q=='high','low':q=='low'}
    r={'version':ver,'mode':name,'capture':capture,'before':before,'moved':moved,'stopped':stopped,'doors':doors,'council_sound_control':True,'page_errors':errors,'result':'pass'}
    results.append(r);print(json.dumps(r),flush=True)
   finally:
    context.close();browser.close()
   (out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
server.shutdown()
assert len(results)==6
