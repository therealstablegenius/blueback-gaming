"""Regression: delayed initial session probe and repeated taps must not duplicate or hide a demo table."""
from pathlib import Path
import os
import subprocess
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
SERVER="""
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const core=new MachineCore(openStore()),original=core.fetch.bind(core);
let failedOnce=false;
core.fetch=async req=>{
  const path=new URL(req.url).pathname;
  if(req.method==='POST' && ['/casino/guest','/casino/rooms'].includes(path)) {
    await new Promise(resolve=>setTimeout(resolve,700));
    if(path==='/casino/rooms' && (await req.clone().json()).game==='blackjack' && !failedOnce) {
      failedOnce=true;
      return Response.json({error:'Temporary demo failure'},{status:503});
    }
  }
  const response=await original(req);
  if (req.method==='GET' && new URL(req.url).pathname==='/casino/me' && response.status===401) {
    await new Promise(resolve=>setTimeout(resolve,5000));
  }
  return response;
}
const server=localServer(core,{assetsDir:'dist-casino'});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""
with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as srv:
 try:
  origin=srv.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:')
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--mute-audio'])
   for width in (390,1100):
    page=browser.new_page(viewport={'width':width,'height':844},has_touch=width==390,is_mobile=width==390,service_workers='block')
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    posts=[]
    page.on('request',lambda r:posts.append(r.url) if r.method=='POST' and r.url in (origin+'/casino/guest',origin+'/casino/rooms') else None)
    page.on('response',lambda r:print('RES',r.status,r.url,flush=True) if any(r.url.endswith('/casino/'+v) for v in ('me','guest','rooms')) else None)
    with page.expect_response(lambda r:r.url==origin+'/casino/me',timeout=12000) as me:
     page.goto(origin+'/room?game=roulette',wait_until='domcontentloaded')
     with page.expect_response(lambda r:r.url==origin+'/casino/rooms' and r.request.method=='POST') as table:
      button=page.locator('#solo-table')
      expect(button).to_be_visible()
      rect=button.bounding_box()
      x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
      click=page.touchscreen.tap if width==390 else page.mouse.click
      click(x,y)
      click(x,y)
      expect(button).to_be_disabled(timeout=500)
      expect(page.locator('#create-table')).to_be_disabled(timeout=500)
      expect(page.locator('#join-table')).to_be_disabled(timeout=500)
      expect(page.locator('#room-setup')).to_have_attribute('aria-busy','true')
     assert table.value.status==201
     expect(page.locator('#room-play')).to_be_visible(timeout=4000)
    print('late read returned',me.value.status,flush=True)
    page.wait_for_timeout(600)
    expect(page.locator('#room-play')).to_be_visible(timeout=1000)
    expect(page.locator('#signin')).to_contain_text('Guest')
    expect(page.locator('#table-status')).to_have_text('YOU VS THE SYSTEM')
    expect(page.locator('#room-setup')).not_to_have_attribute('aria-busy','true')
    assert posts.count(origin+'/casino/guest')==posts.count(origin+'/casino/rooms')==1,posts
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#room-play')).to_be_visible(timeout=10000)
    assert posts.count(origin+'/casino/guest')==posts.count(origin+'/casino/rooms')==1,posts
    print(width,'two taps, exactly one guest and room; seat retained after delayed anonymous probe and reload',flush=True)
    page.close()
   page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block')
   page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
   posts=[]
   page.on('request',lambda r:posts.append(r.url) if r.method=='POST' and r.url in (origin+'/casino/guest',origin+'/casino/rooms') else None)
   page.goto(origin+'/room?game=blackjack',wait_until='domcontentloaded')
   with page.expect_response(lambda r:r.url==origin+'/casino/rooms' and r.request.method=='POST') as failure:
    page.locator('#solo-table').tap()
   assert failure.value.status==503
   expect(page.locator('#solo-table')).to_be_enabled()
   expect(page.locator('#create-table')).to_be_enabled()
   expect(page.locator('#room-setup')).not_to_have_attribute('aria-busy','true')
   expect(page.locator('#setup-message')).to_contain_text('Temporary demo failure')
   with page.expect_response(lambda r:r.url==origin+'/casino/rooms' and r.request.method=='POST') as retry:
    page.locator('#solo-table').tap()
   assert retry.value.status==201
   expect(page.locator('#room-play')).to_be_visible()
   assert posts.count(origin+'/casino/guest')==1 and posts.count(origin+'/casino/rooms')==2,posts
   print('390 transient failure: controls restored; retry created one room with existing guest',flush=True)
   page.close()
   browser.close()
 finally:srv.terminate()
