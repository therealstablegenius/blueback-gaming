"""Disposable Cape Town offline source-centerline and street-name handoff check."""
import json
import os
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright
from browser_probe import enter_truth_preview, wait_for_probe

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
import { localServer, openStore } from './local.mjs';
import { MachineCore } from './src/machine.ts';
const offline = async () => new Response(null, {status: 503});
const server = localServer(new MachineCore(openStore()), {
    assetsDir:'dist-casino', kcFetch:offline, todayFetch:offline
});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""
ways = json.loads((ROOT/'docs/street-atlas/cpt-v45-integrated.json').read_text())['ways']
points = [[name, a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f]
          for _,name,coords,_ in ways for a,b in zip(coords,coords[1:]) for f in (.1,.3,.5,.7,.9)]
baseline = '--baseline' in sys.argv

def check(browser, origin, mobile):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': 1280, 'height': 720},
                              has_touch=mobile, is_mobile=mobile, service_workers='block', reduced_motion='reduce')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(95000)
    page.goto(origin+'/casino-floor/truth-ave.html?city=cpt&osm=0&quality=low'+('&touch=1' if mobile else ''), wait_until='domcontentloaded')
    start = page.locator('#btn-start:enabled')
    start.wait_for()
    page.evaluate('TruthAve.renderer.setPixelRatio(.3); TruthAve.renderer.setSize(innerWidth,innerHeight)')
    enter_truth_preview(page, start, mobile)
    report = page.evaluate("""pts => {
      const {atlas, core}=TruthAve;
      return pts.map(([name,lon,lat]) => {
        const {x,z}=atlas.latLonToMeters(lat,lon), g=atlas.metersToLatLon(x,z);
        return {name, street:atlas.getPlayerLocationTelemetry(x,z).street,
          gpsError:Math.hypot(g.lat-lat,g.lon-lon),
          blocked:!!core._hitsHorizontal(x,z,1.8,core.spatialIndex.queryRadius(x,z,4,[]))};
      });
    }""",points)
    exact = sum(r['name']==r['street'] for r in report)
    blocked = sum(r['blocked'] for r in report)
    print('touch' if mobile else 'desktop', len(report), 'samples', exact, 'exact', blocked, 'blocked', flush=True)
    if not baseline:
        assert exact==len(report) and blocked==0, [r for r in report if r['blocked'] or r['name']!=r['street']]
        assert max(r['gpsError'] for r in report)<1e-9
        end = ways[0][2][-1]
        assert end==ways[1][2][0]
        movement = page.evaluate("""([a,b]) => {
          const {atlas,core,vehicles}=TruthAve;
          const A=atlas.latLonToMeters(a[1],a[0]),B=atlas.latLonToMeters(b[1],b[0]);
          const length=Math.hypot(B.x-A.x,B.z-A.z), t=(length-3)/length;
          const x=A.x+(B.x-A.x)*t,z=A.z+(B.z-A.z)*t;
          const yaw=Math.atan2(B.x-A.x,B.z-A.z);
          const before=atlas.getPlayerLocationTelemetry(x,z);
          core.dynamic=[]; core.setPosition(x,z); core.yaw=yaw+Math.PI;
          for(let i=0;i<72;i++)core.step(1/60,{forward:1,right:0},null);
          const walk=atlas.getPlayerLocationTelemetry(core.x,core.z);
          const car=vehicles.add(x,z,yaw,0xff0000); vehicles.enter(car);
          for(let i=0;i<120;i++)vehicles.drive(1/60,{throttle:1,steer:0,handbrake:false},core.spatialIndex,[],Infinity);
          const drive=atlas.getPlayerLocationTelemetry(car.x,car.z);
          return {before,walk,drive,walked:Math.hypot(core.x-x,core.z-z),driven:Math.hypot(car.x-x,car.z-z)};
        }""",ways[0][2][-2:])
        print(json.dumps(movement), flush=True)
        assert movement['before']['street']=='SACHS STREET'
        assert movement['before']['cross']=='UPPER BLOEM STREET · 3 m'
        assert movement['walk']['street']==movement['drive']['street']=='UPPER BLOEM STREET'
        assert movement['walked']>3 and movement['driven']>3
        _,lon,lat=points[2]
        page.evaluate("""([lon,lat])=>{const {atlas,core,vehicles}=TruthAve;
          if(vehicles.driving)vehicles.exit(()=>true);const g=atlas.latLonToMeters(lat,lon);core.setPosition(g.x,g.z)}""",[lon,lat])
        wait_for_probe(page,"""([lat,lon])=>document.querySelector('#hud-street').textContent==='SACHS STREET'
          && document.querySelector('#hud-gps').textContent===Math.abs(lat).toFixed(6)+'°S, '+lon.toFixed(6)+'°E'""",arg=[lat,lon])
        assert not page.locator('#osm-credit').evaluate('element => element.hidden')
    assert not errors,errors
    ctx.close()

with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
    try:
        origin=server.stdout.readline().strip()
        assert origin.startswith('http://127.0.0.1:')
        with sync_playwright() as p:
            for mobile in ([False] if baseline else [False,True]):
                browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
                try: check(browser,origin,mobile)
                finally: browser.close()
    finally: server.terminate()
