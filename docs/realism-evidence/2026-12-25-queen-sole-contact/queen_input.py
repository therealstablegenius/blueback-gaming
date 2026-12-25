import os,json,pathlib,threading,http.server,urllib.parse
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(os.environ.get('PAIR_ROOT','.')).resolve()
DIST=pathlib.Path(os.environ['DIST_ROOT']).resolve()
CHROMIUM=os.environ.get('CHROMIUM','/tmp/chromium')
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--single-process','--no-zygote']
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
 def translate_path(self,path):
    rel=urllib.parse.urlparse(path).path.lstrip('/')
    if rel.startswith('casino-floor/'):
      overlay=ROOT/self.server.revision/'axiom0-casino/floor'/rel.removeprefix('casino-floor/')
      if overlay.is_file():return str(overlay)
    return str(DIST/rel)
results=[]
with sync_playwright() as p:
 for rev in ['parent','candidate']:
  for profile in ['desktop','touch']:
   server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);server.revision=rev
   threading.Thread(target=server.serve_forever,daemon=True).start()
   base=f'http://127.0.0.1:{server.server_port}'
   touch=profile=='touch'
   row={'revision':rev,'profile':profile}
   try:
    browser=p.chromium.launch(executable_path=CHROMIUM,args=ARGS,headless=True)
    page=browser.new_page(viewport={'width':390 if touch else 800,'height':700 if touch else 520},device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='reduce')
    page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    # Isolate deterministic inputs: stop rAF, disable pointer lock in this test,
    # and seed a disposable local save to enter the first ground challenge.
    page.add_init_script("""localStorage.setItem('bb-queen-v1',JSON.stringify({open:2,best:{},gold:{},crown:{},hard:false,sound:false}));Object.defineProperty(window,'Queen',{configurable:true,get(){return this._q},set(q){q.auto=false;this._q=q}});HTMLCanvasElement.prototype.requestPointerLock=function(){return Promise.resolve()};""")
    page.goto(base+'/casino-floor/queen.html?quality=low',wait_until='domcontentloaded',timeout=20000)
    page.wait_for_function('window.Queen?.rig && document.querySelectorAll("#levels button").length===9',timeout=20000)
    assert page.locator('#sound').inner_text()=='Sound off'
    row['menu']=True
    page.locator('#levels button').nth(1).click(timeout=5000)
    page.wait_for_function('Queen.game?.level.id===2 && !Queen.paused',timeout=5000)
    row['entered']=True
    # Render a real frame before and after input. Intermediate scripted steps
    # temporarily hold only renderer.render to avoid software GPU saturation.
    page.evaluate('Queen.frame(1/60)')
    row['firstRender']=page.evaluate('Queen.renderer.info.render.calls')
    page.evaluate("""()=>{const q=Queen;q.renderOriginal=q.renderer.render;q.renderer.render=()=>{};q.stepTest=(n)=>{for(let i=0;i<n;i++)q.frame(1/60)};q.stepTest(12)}""")
    z0=page.evaluate('Queen.game.play.p.z')
    if touch:
      box=page.locator('#stick').bounding_box(); assert box
      x=box['x']+box['width']/2;y=box['y']+box['height']/2-40
      c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
      page.evaluate('Queen.stepTest(30)')
      c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
      assert page.locator('#stick i').evaluate('(e)=>e.style.transform')==''
    else:
      page.keyboard.down('w');page.evaluate('Queen.stepTest(30)');page.keyboard.up('w')
    z1=page.evaluate('Queen.game.play.p.z')
    assert abs(z1-z0)>.2,(z0,z1)
    row['movement']=[z0,z1];row['grounded']=page.evaluate('Boolean(Queen.game.play.p.ground)')
    row['supportGap']=page.evaluate("""()=>{let min=Infinity,r=Queen.rig;r.root.updateMatrixWorld(true);for(const a of [r.anL,r.anR]){const s=a.children.find(m=>m.material===r.m.sole);const arr=s.geometry.attributes.position;const v=s.position.clone();for(let i=0;i<arr.count;i++){v.fromBufferAttribute(arr,i).applyMatrix4(s.matrixWorld);min=Math.min(min,v.y-r.root.position.y)}}return min}""")
    page.evaluate('Queen.renderer.render=Queen.renderOriginal; Queen.frame(1/60)')
    row['secondRender']=page.evaluate('Queen.renderer.info.render.calls')
    page.locator('#pause').click(timeout=5000);assert page.locator('#stop').is_visible()
    page.locator('#resume').click(timeout=5000);assert not page.locator('#stop').is_visible()
    row['pauseResume']=True
    row['pageErrors']=errors
    assert not errors,errors
    row['passed']=True
   except Exception as e:
    row['error']=str(e);row['passed']=False
   finally:
    results.append(row);print(row,flush=True)
    try:browser.close()
    except:pass
    server.shutdown()
(ROOT/'input-results.json').write_text(json.dumps(results,indent=2)+'\n')
