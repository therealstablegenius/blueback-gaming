"""Regression: delayed initial anonymous session probe must not hide a first-tap demo table."""
from pathlib import Path
import os
import subprocess
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
SERVER="""
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const core=new MachineCore(openStore()),original=core.fetch.bind(core);
core.fetch=async req=>{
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
    page.on('response',lambda r:print('RES',r.status,r.url,flush=True) if any(r.url.endswith('/casino/'+v) for v in ('me','guest','rooms')) else None)
    with page.expect_response(lambda r:r.url==origin+'/casino/me',timeout=12000) as me:
     page.goto(origin+'/room?game=roulette',wait_until='domcontentloaded')
     with page.expect_response(lambda r:r.url==origin+'/casino/rooms' and r.request.method=='POST') as table:
      page.locator('#solo-table').tap() if width==390 else page.locator('#solo-table').click()
     assert table.value.status==201
     expect(page.locator('#room-play')).to_be_visible(timeout=4000)
    print('late read returned',me.value.status,flush=True)
    page.wait_for_timeout(600)
    expect(page.locator('#room-play')).to_be_visible(timeout=1000)
    expect(page.locator('#signin')).to_contain_text('Guest')
    expect(page.locator('#table-status')).to_have_text('YOU VS THE SYSTEM')
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#room-play')).to_be_visible(timeout=10000)
    print(width,'first-tap guest seat retained after delayed anonymous session probe and reload',flush=True)
    page.close()
   browser.close()
 finally:srv.terminate()
