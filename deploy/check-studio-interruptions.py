"""No external traffic. Real Chromium Web Audio; mock only wake-lock provider failures."""
import os, subprocess, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
server_code="""
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const server=localServer(new MachineCore(openStore()),{assetsDir:'dist-casino'});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""
# The real browser context is closed to model a broken audio device/context;
# recovered signal is sampled from the replacement master bus.
measure="""async () => {
 const c=BBAudio.unlock(); const a=c.createAnalyser(); a.fftSize=1024;
 BBAudio.output.connect(a); window.__peak=0; window.__samples=0;
 const x=new Float32Array(a.fftSize); const start=performance.now();
 await new Promise(resolve=>{ const t=setInterval(()=>{a.getFloatTimeDomainData(x); window.__samples++;
 for(const v of x)window.__peak=Math.max(window.__peak,Math.abs(v));
 if(performance.now()-start>650){clearInterval(t);resolve()}},12)});
 a.disconnect(); return {peak:window.__peak,samples:window.__samples,state:c.state};
}"""
wake="""Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{
request:async()=>{window._wakeCalls=(window._wakeCalls||0)+1;
 if(!window._wakeAllow)throw new DOMException('fixture denial','NotAllowedError');
 const e=new EventTarget();e.released=false;e.release=async()=>{e.released=true;window._wakeReleased=(window._wakeReleased||0)+1;e.dispatchEvent(new Event('release'))};return e;
}}});
"""
rows=[]
with subprocess.Popen(['node','--input-type=module','-e',server_code],cwd=ROOT,stdout=subprocess.PIPE,text=True) as proc:
 try:
  origin=proc.stdout.readline().strip(); assert origin.startswith('http://127.0.0.1:')
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   for width in [1100,390]:
    context=browser.new_context(viewport={'width':width,'height':844},is_mobile=width==390,has_touch=width==390,service_workers='block',reduced_motion='reduce')
    context.add_init_script(wake)
    context.route_web_socket('**/*',lambda s:s.close())
    context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/casino-floor/#/studio',wait_until='domcontentloaded')
    act=lambda loc: loc.tap() if width==390 else loc.click()
    awake=page.locator('#studioAwake')
    expect(awake).to_have_text('Keep awake · Retry',timeout=10000)
    page.evaluate('window._wakeAllow=true');act(awake);expect(awake).to_have_attribute('aria-pressed','true')
    act(awake);expect(awake).to_have_attribute('aria-pressed','false')
    assert page.evaluate('window._wakeReleased')==1
    page.evaluate('window._wakeAllow=true');act(awake);expect(awake).to_have_attribute('aria-pressed','true')
    # Toggle the overlay and close it by Escape (desktop) or the same button (touch).
    menu=page.locator('#studioMenu');act(menu);expect(menu).to_have_attribute('aria-expanded','true')
    if width==390:act(menu)
    else:page.keyboard.press('Escape')
    expect(menu).to_have_attribute('aria-expanded','false')
    master=page.locator('#studioSoundBtn')
    if master.get_attribute('aria-pressed')!='true':act(master)
    expect(master).to_have_attribute('aria-pressed','true')
    # Wait for readiness/intro sound to finish, then disable voice and close audio.
    page.evaluate('BBAudio.stop()')
    page.wait_for_timeout(500)
    page.evaluate('async()=>await BBAudio.unlock().close()')
    expect(master).to_have_attribute('aria-pressed','false')
    pad=page.locator('#pads button').first
    act(pad)
    expect(master).to_have_attribute('aria-pressed','true')
    # Attach analyzer first, then trigger another genuine click/tap.
    page.evaluate('()=>{window.measurePromise=('+measure+')();return true}')
    act(pad)
    signal=page.evaluate('()=>window.measurePromise')
    assert signal['state']=='running' and signal['peak']>.01,signal
    # Leaving studio releases active wake lock and stops its pattern.
    act(page.locator('#studioPlayBtn'));expect(page.locator('#studioPlayBtn')).to_have_attribute('aria-pressed','true')
    # hash changes through actual room navigation. TV provider requests blocked.
    page.evaluate("location.hash='#/tv'");page.wait_for_function("document.body.dataset.room==='tv'")
    expect(page.locator('#studioPlayBtn')).to_have_attribute('aria-pressed','false')
    assert page.evaluate('window._wakeReleased')==2
    assert not errors, errors
    rows.append({'width':width,'wake_denial_retry_release':True,'menu_escape_or_touch':True,'audio_context_closed_and_recreated':True,'signal':signal,'pattern_stopped_and_wake_released_on_exit':True,'page_errors':errors})
    print(rows[-1],flush=True);context.close()
   browser.close()
 finally:proc.terminate();proc.wait(timeout=10)
if os.environ.get('STUDIO_QA_OUTPUT'):
 Path(os.environ['STUDIO_QA_OUTPUT']).write_text(json.dumps(rows,indent=2)+'\n')
