"""Reserve independent non-radio controls. Actual browser signals, not speaker output.
Does not replace the full deploy/check-audio.py gate and never reaches production.
Uses the same disposable loopback demo server as room matrix.
"""
import importlib.util, json, subprocess, traceback, pathlib, re
from urllib.parse import urlsplit
from playwright.sync_api import expect,sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'casino-ten-room-evidence'
OUT.mkdir(exist_ok=True)
spec=importlib.util.spec_from_file_location('existing_audio_checks',ROOT/'deploy/check-audio.py')
checks=importlib.util.module_from_spec(spec);spec.loader.exec_module(checks)
SERVER="""import {localServer,openStore} from './local.mjs';import {MachineCore} from './src/machine.ts';const server=localServer(new MachineCore(openStore(':memory:')),{assetsDir:'dist-casino'});server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));"""
def studio(browser,origin,mobile):
    page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},has_touch=mobile,is_mobile=mobile,service_workers='block')
    page.set_default_timeout(15000)
    errors=[];blocked=[]
    page.on('pageerror',lambda e:errors.append({'message':str(e),'stack':e.stack}))
    def route(r):
        if r.request.url.startswith(origin+'/'):r.continue_()
        else: blocked.append(urlsplit(r.request.url).hostname);r.abort()
    page.route('**/*',route)
    page.add_init_script(checks.PROBE)
    # Playwright invokes init scripts in child frames too. Blocked third-party/error
    # documents can have opaque origins; seed only the intended top-level local page.
    page.add_init_script("if(window.top===window && location.origin==="+json.dumps(origin)+"){localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false}));localStorage.setItem('blueback-host-v1','off');}")
    def act(selector):
        b=page.locator(selector)
        (b.tap if mobile else b.click)()
    def measure(selector,delay=450,silence=False):
        page.evaluate('window.peak=0');act(selector)
        if silence:
            page.wait_for_timeout(220);page.evaluate('window.peak=0')
        page.wait_for_timeout(delay);p=page.evaluate('window.peak')
        if (silence and p>0.0001) or (not silence and p<0.001):
            raise AssertionError((selector,p,silence))
        return round(p,6)
    out={'mobile_emulated':mobile,'pad_peaks':[]}
    try:
        page.goto(origin+'/casino-floor/#/studio',wait_until='domcontentloaded')
        assert page.evaluate("localStorage.getItem('blueback-host-v1') === 'off' && JSON.parse(localStorage.getItem('bb-sexchun8-v1')).on === false"), "Top-level local preference seed did not take effect"
        expect(page.locator('#studioSoundBtn')).to_have_text('Enable sound')
        expect(page.locator('#pads button')).to_have_count(16)
        out['first_tap_peak']=measure('#studioSoundBtn',650)
        expect(page.locator('#studioSoundBtn')).to_have_attribute('aria-pressed','true')
        # First tap is measured; narration already off; each pad measured separately.
        page.wait_for_timeout(500)
        for i in range(1,17):out['pad_peaks'].append(measure('#pads button:nth-child('+str(i)+')'))
        out['play_peak']=measure('#studioPlayBtn',700)
        expect(page.locator('#studioPlayBtn')).to_have_attribute('aria-pressed','true')
        out['menu_open_peak']=measure('#studioMenu',700)
        expect(page.locator('#roomMenu')).to_be_visible()
        expect(page.locator('#studioMenu')).to_have_attribute('aria-expanded','true')
        out['menu_close_peak']=measure('#studioMenu',700)
        expect(page.locator('#roomMenu')).to_be_hidden()
        out['stop_peak']=measure('#studioStopBtn',650,True)
        expect(page.locator('#studioPlayBtn')).to_have_attribute('aria-pressed','false')
        out['play_restart_peak']=measure('#studioPlayBtn',700)
        out['mute_peak']=measure('#studioSoundBtn',700,True)
        expect(page.locator('#studioSoundBtn')).to_have_attribute('aria-pressed','false')
        expect(page.locator('#studioPlayBtn')).to_have_attribute('aria-pressed','false')
        print('STUDIO_SIGNAL_EVIDENCE',json.dumps(out),flush=True)
        act('#studioMenu');act('#roomMenu [data-room="hallway"]')
        expect(page.locator('body')).to_have_attribute('data-view','hallway')
        # Hallway hides the room-tab menu; use the actual visible Studio door.
        act('.fp-door.door-studio')
        expect(page.locator('body')).to_have_attribute('data-room','studio')
        expect(page.locator('#studioSoundBtn')).to_have_attribute('aria-pressed','false')
        expect(page.locator('#studioPlayBtn')).to_have_attribute('aria-pressed','false')
        out['mute_persisted_on_room_return']=True
        out['errors']=errors;out['external_hosts_blocked']=sorted(set(blocked))
        assert not errors,errors
        page.screenshot(path=str(OUT/('studio-mobile.png' if mobile else 'studio-desktop.png')))
        return out
    except Exception:
        page.screenshot(path=str(OUT/('studio-mobile-held.png' if mobile else 'studio-desktop-held.png')))
        raise
    finally:page.close()
def main():
    assert (ROOT/'dist-casino/build.json').exists()
    report={'cases':[],'failures':[],'scope':'Independent local non-radio controls. No replacement for full audio gate, no physical speaker output claim.'}
    with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
        try:
            origin=server.stdout.readline().strip()
            assert re.fullmatch(r'http://127\.0\.0\.1:\d+',origin)
            with sync_playwright() as pw:
                browser=pw.chromium.launch()
                cases=[('welcome_signal',lambda:checks.check_welcome_signal(browser,origin)),('machine_switch',lambda:checks.check_machine_switch(browser,origin)),('verified_result_replay',lambda:checks.check_result_replay(browser,origin)),('floor_receipt_refusal',lambda:checks.check_floor_replay(browser,origin)),('studio_desktop',lambda:studio(browser,origin,False)),('studio_mobile',lambda:studio(browser,origin,True))]
                for name,fn in cases:
                    try:
                        out={'case':name,'passed':True,'result':fn()}
                        report['cases'].append(out);print('NONRADIO_CASE',json.dumps(out),flush=True)
                    except Exception as e:
                        out={'case':name,'error':str(e),'trace':traceback.format_exc()}
                        report['failures'].append(out);print('NONRADIO_FAILURE',json.dumps(out),flush=True)
                browser.close()
        finally:
            server.terminate()
            (OUT/'nonradio.json').write_text(json.dumps(report,indent=2))
    if report['failures']:raise SystemExit(1)
if __name__=='__main__':main()
