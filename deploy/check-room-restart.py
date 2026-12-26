"""Regression: a late read of a completed table cannot replace a newly restarted table."""
import os,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
from playwright.sync_api import sync_playwright,expect
SERVER="""
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const core=new MachineCore(openStore()),orig=core.fetch.bind(core);
let delayed=false,finishedId=null;
core.fetch=async req=>{
 const path=new URL(req.url).pathname;
 const response=await orig(req);
 if(req.method==='POST'&&path.endsWith('/action')&&response.ok){
   const d=await response.clone().json();
   if(d.game==='roulette'&&d.state?.finished)finishedId=d.id;
 }
 if(req.method==='GET'&&finishedId&&path==='/casino/rooms/'+finishedId&&response.ok&&!delayed){
   delayed=true;await new Promise(resolve=>setTimeout(resolve,3000));
 }
 return response;
};
const offline=async()=>new Response(null,{status:503});
const server=localServer(core,{assetsDir:'dist-casino',todayFetch:offline,kcFetch:offline});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""
for width in (390,1100):
 with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
  try:
   origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:')
   with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--mute-audio','--disable-background-networking'])
    page=browser.new_page(viewport={'width':width,'height':844},has_touch=width==390,is_mobile=width==390,service_workers='block')
    page.set_default_timeout(10000)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') and '/api/kc' not in r.request.url else r.abort())
    page.goto(origin+'/room?game=roulette',wait_until='domcontentloaded')
    with page.expect_response(lambda r:r.url==origin+'/casino/rooms' and r.request.method=='POST') as created:
     getattr(page.locator('#solo-table'),'tap' if width==390 else 'click')()
    old=created.value.json();rurl=origin+'/casino/rooms/'+old['id']
    with page.expect_response(lambda r:r.url==rurl+'/action' and r.request.method=='POST') as picked:
     getattr(page.get_by_role('button',name='RED',exact=True),'tap' if width==390 else 'click')()
    assert picked.value.ok
    final=picked.value.json()
    assert final['state']['finished'],final
    expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE')
    with page.expect_response(lambda r:r.url==rurl and r.request.method=='GET',timeout=9000) as delayed:
     with page.expect_request(lambda r:r.url==rurl and r.method=='GET',timeout=5000):pass
     with page.expect_response(lambda r:r.url==origin+'/casino/rooms' and r.request.method=='POST') as fresh:
      getattr(page.locator('#restart-game'),'tap' if width==390 else 'click')()
     new=fresh.value.json(); assert fresh.value.status==201 and new['id']!=old['id'];print(width,'old/new version',final['version'],new['version'],flush=True)
     expect(page.locator('#table-name')).to_contain_text(new['id'][:8])
    assert delayed.value.ok
    page.wait_for_timeout(3500)
    status=page.locator('#table-status').inner_text()
    shown=page.locator('#table-name').inner_text()
    print(width,'url',page.url,'visible',shown,status,'expected',new['id'][:8],flush=True)
    assert new['id'][:8] in shown and status=='YOU VS THE SYSTEM','Old table overwrote new room!'
    # An action on the fresh table must target its ID and succeed, then reload it.
    newurl=origin+'/casino/rooms/'+new['id']
    with page.expect_response(lambda r:r.url==newurl+'/action' and r.request.method=='POST',timeout=10000) as action:
     getattr(page.get_by_role('button',name='BLACK',exact=True),'tap' if width==390 else 'click')()
    assert action.value.ok and action.value.json()['id']==new['id']
    expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE')
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#table-name')).to_contain_text(new['id'][:8])
    expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE')
    print(width,'fresh practice action targeted the new table; reload restored it',flush=True)
    browser.close()
  finally:server.terminate()
