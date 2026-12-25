"""Disposable restart failure regression: second table creation fails before any write."""
from playwright.sync_api import sync_playwright,expect
import os,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SERVER="""
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const core=new MachineCore(openStore()), orig=core.fetch.bind(core);
let creates=0;
core.fetch=async req=>{
 if(req.method==='POST'&&new URL(req.url).pathname==='/casino/rooms'){
  creates++;
  if(creates>1)await new Promise(resolve=>setTimeout(resolve,600));
  if(creates===2)return Response.json({error:'Temporary demo failure'},{status:503});
 }
 return orig(req);
};
const offline=async()=>new Response(null,{status:503});
const server=localServer(core,{assetsDir:'dist-casino',todayFetch:offline,kcFetch:offline});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""
def run(browser,width,active):
 with subprocess.Popen(['node','--input-type=module','-e',SERVER],stdout=subprocess.PIPE,text=True,cwd=ROOT) as server:
  try:
   origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:')
   page=browser.new_page(viewport={'width':width,'height':844},has_touch=width==390,is_mobile=width==390,service_workers='block',reduced_motion='reduce')
   page.set_default_timeout(10000)
   page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') and '/api/kc' not in r.request.url else r.abort())
   posts=[];page.on('request',lambda r:posts.append(r.url) if r.method=='POST' and r.url==origin+'/casino/rooms' else None)
   page.on('dialog',lambda dialog:dialog.accept())
   page.goto(origin+'/room?game=roulette',wait_until='domcontentloaded')
   tap='tap' if width==390 else 'click'
   def press(el):getattr(el,tap)()
   def created(r):return r.url==origin+'/casino/rooms' and r.request.method=='POST'
   with page.expect_response(created) as first:press(page.locator('#solo-table'))
   old=first.value.json();assert first.value.status==201
   if not active:
    with page.expect_response(lambda r:r.url==origin+'/casino/rooms/'+old['id']+'/action' and r.request.method=='POST') as pick:press(page.get_by_role('button',name='RED',exact=True))
    assert pick.value.ok and pick.value.json()['state']['finished']
    expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE')
   else:expect(page.locator('#table-status')).to_have_text('YOU VS THE SYSTEM')
   with page.expect_response(created) as refused:press(page.locator('#restart-game'))
   assert refused.value.status==503
   page.wait_for_timeout(1600)
   print(width,'failed create:',page.url,page.locator('#table-name').inner_text(),page.locator('#game-status').inner_text(), 'hidden setup:',page.locator('#setup-message').text_content(),flush=True)
   expect(page.locator('#game-status')).to_be_visible()
   expect(page.locator('#game-status')).to_contain_text('Temporary demo failure')
   expect(page.locator('#table-name')).to_contain_text(old['id'][:8])
   assert old['id'] in page.url
   expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE')
   expect(page.locator('#restart-game')).to_be_enabled()
   # Two actual pointer events during the pending retry cannot create two rooms.
   restart=page.locator('#restart-game');restart.scroll_into_view_if_needed();box=restart.bounding_box();assert box
   x=box['x']+box['width']/2;y=box['y']+box['height']/2
   click_at=page.touchscreen.tap if width==390 else page.mouse.click
   with page.expect_response(created) as fresh:
    click_at(x,y);click_at(x,y)
   new=fresh.value.json();assert fresh.value.status==201 and new['id']!=old['id']
   expect(page.locator('#table-name')).to_contain_text(new['id'][:8])
   assert new['id'] in page.url
   expect(page.locator('#table-status')).to_have_text('YOU VS THE SYSTEM')
   assert len(posts)==3,posts
   with page.expect_response(lambda r:r.url==origin+'/casino/rooms/'+new['id']+'/action' and r.request.method=='POST') as action:press(page.get_by_role('button',name='BLACK',exact=True))
   assert action.value.ok and action.value.json()['id']==new['id']
   page.reload(wait_until='domcontentloaded');expect(page.locator('#table-name')).to_contain_text(new['id'][:8])
   expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE')
   print(width,'active' if active else 'completed','retry created exactly one fresh table; practice action and reload restored it',flush=True)
   page.close()
  finally:server.terminate()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--mute-audio','--disable-background-networking'])
 for width in (390,1100):
  for active in (False,True):run(browser,width,active)
 browser.close()
