"""Scoped candidate UI lifecycle, real Chromium normal-motion, no live networking.
The fixture mounts the actual showcase and fight with the real profile HTML.
The disposal spy records only the newly generated 32/64 px alpha texture.
"""
import os,sys,shutil,tempfile,pathlib,threading,http.server,json
from playwright.sync_api import sync_playwright
source=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2])
with tempfile.TemporaryDirectory() as tmp:
 root=pathlib.Path(tmp)
 floor=root/'floor';floor.mkdir();(root/'media').mkdir()
 shutil.copy2(os.environ['LZ_REFERENCE_PHOTO'],root/'media/dealer-howard.jpg')
 for f in ['level-zero.html','level-zero.css','misfits.css','walk-kit.css','level-zero-ui.js','level-zero-core.js','walk-kit.js','truth-ave-humans.js','three.module.js']:shutil.copy2(source/'axiom0-casino/floor'/f,floor/f)
 p=floor/'level-zero.html';p.write_text(p.read_text().replace('src="./level-zero.js"','src="./fixture.js"'))
 (floor/'fixture.js').write_text("""
import {THREE} from './walk-kit.js';
import {bindBuilder,readProfile,createShowcase,fight} from './level-zero-ui.js';
import {HOWARD} from './level-zero-core.js';
const old=THREE.DataTexture.prototype.dispose,disposed=[];
THREE.DataTexture.prototype.dispose=function(){
 const {width,height,data}=this.image||{};
 if(width===height&&[32,64].includes(width)&&data?.length===width*height*4&&data[3]===0&&data[((width/2)*width+width/2)*4+3]>100)disposed.push(this.uuid);
 return old.call(this);
};
globalThis.stageDisposals=disposed;
const showcase=createShowcase(),$=id=>document.getElementById(id);bindBuilder(showcase,HOWARD);
$('enter').addEventListener('click',async()=>{$('intro').hidden=true;showcase.pause();await fight({level:1,opponent:'Fictional construct',profile:readProfile(),difficulty:'standard',showcase});document.body.dataset.complete='true';});
document.body.dataset.ready='true';
""")
 handler=lambda *a,**k:http.server.SimpleHTTPRequestHandler(*a,directory=tmp,**k)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_port}'
 results=[]
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
  for mode in ['desktop','touch']:
   mob=mode=='touch';ctx=b.new_context(viewport={'width':390,'height':844} if mob else {'width':1100,'height':800},has_touch=mob,is_mobile=mob,device_scale_factor=1,reduced_motion='no-preference');page=ctx.new_page();errs=[];outside=[]
   def route(r):
    if r.request.url.startswith(base+'/'):r.continue_()
    else:outside.append(r.request.url);r.abort()
   ctx.route('**/*',route);page.on('pageerror',lambda e:errs.append(str(e)))
   page.goto(base+'/floor/level-zero.html?kit=off&quality='+('low' if mob else 'medium'))
   page.wait_for_selector('body[data-ready=true]');page.wait_for_selector('#lz-preview canvas')
   page.locator('#lz-mode').select_option('custom')
   assert page.evaluate('stageDisposals.length')==1
   def activate(loc):
    if mob:loc.tap()
    else:loc.focus();page.keyboard.press('Enter')
   activate(page.locator('#enter'));page.wait_for_selector('#lz-combat-stage canvas')
   assert page.evaluate('stageDisposals.length')==2
   for _ in range(20):
    if page.locator('#lz-continue').is_visible():break
    intent=page.locator('#lz-intent').inner_text().lower();action='focus' if 'focus' in intent else 'guard' if 'guard' in intent else 'strike'
    activate(page.locator(f'[data-action={action}]'))
    page.wait_for_timeout(180)
   page.wait_for_selector('#lz-continue:visible');activate(page.locator('#lz-continue'));page.wait_for_selector('body[data-complete=true]')
   ids=page.evaluate('stageDisposals');assert len(ids)==len(set(ids))==3,(ids,mode)
   assert not errs and not outside,(errs,outside)
   results.append({'mode':mode,'quality':'low' if mob else 'medium','uniqueContactTexturesDisposed':len(ids),'complete':True,'errors':errs,'outside':outside})
   ctx.close()
  b.close()
 server.shutdown()
print(json.dumps(results,indent=2));(out/'lifecycle-results.json').write_text(json.dumps(results,indent=2)+'\n')
