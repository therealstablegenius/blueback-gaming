"""Optional scoped actual UI/renderer browser gate. Run with two local source snapshots
with floor/three.module.js staged, not live site. Does not mount the city story engine."""
import os, sys, shutil, tempfile, pathlib, threading, http.server, json
from playwright.sync_api import sync_playwright
before, after, output = map(pathlib.Path,sys.argv[1:])
output.mkdir(parents=True,exist_ok=True)
files=['level-zero.html','level-zero.css','misfits.css','walk-kit.css','level-zero-ui.js','level-zero-core.js','walk-kit.js','truth-ave-humans.js','three.module.js']
with tempfile.TemporaryDirectory() as tmp:
 root=pathlib.Path(tmp)
 (root/'media').mkdir()
 shutil.copy2(os.environ['LZ_REFERENCE_PHOTO'],root/'media'/'dealer-howard.jpg')
 for name,src in [('before',before),('after',after)]:
  dest=root/name;dest.mkdir()
  for f in files:shutil.copy2(src/'axiom0-casino/floor'/f,dest/f)
  p=dest/'level-zero.html';p.write_text(p.read_text().replace('src="./level-zero.js"','src="./fixture.js"'))
  (dest/'fixture.js').write_text("""
import {bindBuilder,readProfile,createShowcase,fight} from './level-zero-ui.js';
import {HOWARD} from './level-zero-core.js';
const showcase=createShowcase(),$=id=>document.getElementById(id);
bindBuilder(showcase,HOWARD);
$('enter').addEventListener('click',async()=>{
 $('intro').hidden=true;showcase.pause();
 await fight({level:1,opponent:'Fictional construct',profile:readProfile(),difficulty:'standard',showcase});
 $('intro').hidden=false;document.body.dataset.complete='true';
});
document.body.dataset.ready='true';""")
 handler=lambda *args,**kw:http.server.SimpleHTTPRequestHandler(*args,directory=tmp,**kw)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_port}'
 with sync_playwright() as p:
  executable=os.environ.get('CHROMIUM_EXECUTABLE')
  options={'headless':True,'args':['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}
  if executable:options['executable_path']=executable
  browser=p.chromium.launch(**options)
  rows=[]
  for name in ['before','after']:
   for mode in ['desktop','touch']:
    mob=mode=='touch';ctx=browser.new_context(viewport={'width':390,'height':844} if mob else {'width':1100,'height':800},has_touch=mob,is_mobile=mob,device_scale_factor=1,reduced_motion='reduce')
    errors=[];outside=[]
    def guard(route):
     if route.request.url.startswith(base+'/'):route.continue_()
     else:outside.append(route.request.url);route.abort()
    ctx.route('**/*',guard)
    page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'{base}/{name}/level-zero.html?kit=off'+('&quality=low' if mob else '&quality=high'))
    page.wait_for_selector('body[data-ready=true]');page.wait_for_selector('#lz-preview canvas')
    if mob:page.locator('#enter').tap()
    else:page.locator('#enter').focus();page.keyboard.press('Enter')
    page.wait_for_selector('#lz-combat-stage canvas');page.wait_for_timeout(400)
    page.locator('#lz-combat-stage').screenshot(path=str(output/f'{name}-{mode}-stage.png'))
    # Use the existing rules' displayed intent to drive the existing UI, not simulated key injection.
    from re import search
    for _ in range(20):
     if page.locator('#lz-continue').is_visible():break
     text=page.locator('#lz-intent').inner_text().lower()
     action='focus' if 'focus' in text else 'guard' if 'guard' in text else 'strike'
     item=page.locator(f'[data-action={action}]')
     if mob:item.tap()
     else:item.focus();page.keyboard.press('Enter')
    page.wait_for_selector('#lz-continue:visible',timeout=4000)
    if mob:page.locator('#lz-continue').tap()
    else:page.locator('#lz-continue').focus();page.keyboard.press('Enter')
    page.wait_for_selector('body[data-complete=true]')
    assert not errors and not outside,(errors,outside)
    rows.append({'variant':name,'mode':mode,'complete':True,'pageErrors':errors,'outside':outside})
    ctx.close()
  print(json.dumps(rows,indent=2));(output/'browser-results.json').write_text(json.dumps(rows,indent=2))
  browser.close()
 server.shutdown()

