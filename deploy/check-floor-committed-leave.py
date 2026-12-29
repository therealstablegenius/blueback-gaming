"""Paired real-browser committed-spin leave regression; loopback-only and disposable.
Uses original signed local settlement gate, no network account or wagers. The
one animation timer is deliberately parked to make the reachable user race
deterministic, not to emulate physical timing or browser audio playback."""
import json, pathlib, re, subprocess
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'casino-floor-leave-evidence';OUT.mkdir(exist_ok=True)
BASE='a5f7d533f463c7d5369b0a731778f9340c81fb5c'
PATH='axiom0-casino/floor/floor.js'
SERVER="""import {localServer,openStore} from './local.mjs';import {MachineCore} from './src/machine.ts';const server=localServer(new MachineCore(openStore(':memory:')),{assetsDir:'dist-casino'});server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));"""
base_src=subprocess.check_output(['git','show',BASE+':'+PATH],cwd=ROOT,text=True)
current_src=(ROOT/PATH).read_text()
built=(ROOT/'dist-casino/casino-floor/floor.js').read_text()
assert built.count(current_src)==1, 'cannot locate exact browser floor source in bundle'
old_built=built.replace(current_src,base_src,1)
assert old_built!=built and old_built.count(base_src)==1
INIT="""() => {
 if (window.top!==window) return;
 window.__parkSpin=false;
 window.__releaseSpin=null;
 const later=window.setTimeout.bind(window);
 window.setTimeout=function(fn,ms,...args){
   if(window.__parkSpin && ms===850){
     window.__parkSpin=false;
     window.__releaseSpin=()=>{window.__releaseSpin=null;fn(...args);};
     return -1;
   }
   return later(fn,ms,...args);
 };
}"""
def run_case(browser,origin,mobile,old=False,refuse=False):
    page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},
      has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='no-preference',accept_downloads=True)
    page.set_default_timeout(15000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        if not r.request.url.startswith(origin+'/'): return r.abort()
        if old and urlsplit(r.request.url).path=='/casino-floor/floor.js':
            return r.fulfill(status=200,body=old_built,content_type='application/javascript')
        return r.continue_()
    page.route('**/*',route)
    page.add_init_script('('+INIT+')()')
    page.add_init_script("if(window.top===window && location.origin==="+json.dumps(origin)+"){localStorage.setItem('blueback-sound-v1','off');localStorage.setItem('blueback-host-v1','off');localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false}));}")
    action=lambda loc: (loc.tap if mobile else loc.click)()
    def text(sel):return page.locator(sel).text_content()
    try:
        page.goto(origin+'/casino-floor/#/floor',wait_until='domcontentloaded')
        expect(page.locator('#spinBtn')).to_be_visible()
        expect(page.locator('#spinCount')).to_have_text('0')
        if refuse:
            page.evaluate("""() => {
               const proto=Axiom0Floor.CasinoFloor.prototype;
               const settle=proto.revealAndSettle;
               proto.revealAndSettle=function(id){return settle.call(this,id,{payout:-1});};
            }""")
        page.evaluate('window.__parkSpin=true')
        action(page.locator('#spinBtn'))
        page.wait_for_function("typeof window.__releaseSpin==='function'")
        expect(page.locator('#proofCommit')).to_contain_text('escrowed')
        expect(page.locator('#balance')).to_have_text('990')
        action(page.locator('#leaveBtn'))
        expect(page.locator('#spinBtn')).to_be_disabled()
        if old:
            expect(page.locator('#newSessionBtn')).to_be_visible()
            expect(page.locator('#netResult')).to_contain_text('Session closed: 0 spins')
            action(page.locator('#newSessionBtn'))
            page.evaluate('window.__releaseSpin()')
            expect(page.locator('#netResult')).to_contain_text('unknown or already-resolved spin')
            expect(page.locator('#receipt-kind')).to_have_text('No spin recorded')
            evidence={'variant':'original','mobile_emulated':mobile,'confirmed_failure':text('#netResult'),'receipt':text('#receipt-kind'),'new_session_visible_while_pending':True}
        else:
            expect(page.locator('#netResult')).to_contain_text('Leave requested')
            expect(page.locator('#newSessionBtn')).to_be_hidden()
            expect(page.locator('#leaveBtn')).to_be_hidden()
            # Even an injected reset click cannot replace the original floor.
            page.evaluate("document.getElementById('newSessionBtn').click()")
            expect(page.locator('#balance')).to_have_text('990')
            page.evaluate('window.__releaseSpin()')
            expect(page.locator('#newSessionBtn')).to_be_visible()
            expect(page.locator('#netResult')).to_contain_text('Session closed: 1 spins')
            expect(page.locator('#spinCount')).to_have_text('1')
            expect(page.locator('#spinBtn')).to_be_disabled()
            expect(page.locator('#realityCheck')).to_be_hidden()
            expect(page.locator('#proofSettle')).to_contain_text('REFUSED' if refuse else 'paid')
            if refuse:
                expect(page.locator('#receipt-kind')).to_have_text('No spin recorded')
                expect(page.locator('#balance')).to_have_text('1000')
            else:
                expect(page.locator('#receipt-kind')).not_to_have_text('No spin recorded')
            # Export via actual UI; inspect exported records, not a fabricated receipt.
            action(page.locator('#detailsBtn'))
            with page.expect_download() as dl:
                action(page.locator('#exportBtn'))
            exported=json.loads(pathlib.Path(dl.value.path()).read_text())
            types=[rec['type'] for rec in exported['records']]
            assert types==['SESSION_OPEN','COMMIT','REVEAL','REFUSAL' if refuse else 'SETTLEMENT'],types
            witness=page.evaluate('(x)=>Axiom0Floor.witness(x)',exported)
            assert witness['state']=='SINGS',witness
            assert witness['checked']['settlements']==(0 if refuse else 1),witness
            assert witness['checked']['refusals']==(1 if refuse else 0),witness
            assert int(text('#balance'))==witness['checked']['finalBalance'],witness
            action(page.locator('#detailsBtn'))
            action(page.locator('#newSessionBtn'))
            expect(page.locator('#balance')).to_have_text('1000')
            expect(page.locator('#spinCount')).to_have_text('0')
            expect(page.locator('#receipt-kind')).to_have_text('No spin recorded')
            expect(page.locator('#spinBtn')).to_be_enabled()
            page.wait_for_timeout(900)
            expect(page.locator('#netResult')).to_contain_text('New session:')
            # Reuse the normal leave action after reset; no injected data persists.
            action(page.locator('#leaveBtn'))
            expect(page.locator('#netResult')).to_contain_text('Session closed: 0 spins')
            evidence={'variant':'candidate','mobile_emulated':mobile,'injected_claim_refusal':refuse,'records':types,'witness':witness['state'],'checked':witness['checked'],'fresh_session_reset':True,'one_tap_leave':True}
        assert not errors,errors
        print('FLOOR_LEAVE_EVIDENCE',json.dumps(evidence),flush=True)
        page.screenshot(path=str(OUT/(('original' if old else 'refusal' if refuse else 'candidate')+('-mobile.png' if mobile else '-desktop.png'))))
        return evidence
    finally:page.close()
def main():
    server=subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True)
    result=[]
    try:
        origin=server.stdout.readline().strip()
        assert re.fullmatch(r'http://127\.0\.0\.1:\d+',origin),origin
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            for mobile in (False,True):
                result.append(run_case(browser,origin,mobile,old=True))
                result.append(run_case(browser,origin,mobile))
                result.append(run_case(browser,origin,mobile,refuse=True))
            browser.close()
    finally:
        server.terminate();server.wait(timeout=20)
        (OUT/'paired.json').write_text(json.dumps(result,indent=2)+'\n')
    print('FLOOR_LEAVE_SUMMARY',len(result),'paired rows',flush=True)
if __name__=='__main__':main()
