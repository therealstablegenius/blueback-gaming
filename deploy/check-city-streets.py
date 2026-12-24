"""Local desktop/touch centerline regression, using public coordinates only.
Run after npm run build:casino. No production gameplay, device GPS or network.
"""
import csv
import json
import os
from pathlib import Path
import runpy
import subprocess
from playwright.sync_api import sync_playwright
from browser_probe import enter_truth_preview, wait_for_probe

ROOT = Path(__file__).resolve().parents[1]
FLOOR = ROOT / 'axiom0-casino/floor'
SERVER = runpy.run_path(str(ROOT / 'deploy/check-audio.py'))['SERVER']
source = (FLOOR / 'truth-ave-atlas.js').read_text()
london = source.split('// v5 source surface streets, London.\n')[1].split('// v4 surface approaches')[0]
local = (FLOOR / 'local-city-streets.js').read_text()
def parse(batch):
    return [json.loads(line.strip().rstrip(',')) for line in batch.splitlines() if line.strip().startswith('[')]
ways = {'ldn': parse(london)}
for city in ('stl','como','jc'):
    ways[city] = parse(local.split('  '+city+': [\n')[1].split('\n  ],')[0])
anchorage = json.loads((ROOT / 'docs/street-atlas/sources/anchorage-tiger2026.geojson').read_text())
ways['anc'] = [(f['properties']['LINEARID'], f['properties']['FULLNAME'].upper(),
                f['geometry']['coordinates']) for f in anchorage['features']
               if f['properties']['LINEARID'] in ('11050888938', '11050888940')]
expected = {'ldn':70,'stl':48,'como':74,'jc':57,'anc':2}
for city, batch in ways.items():
    assert len({name for _,name,_ in batch}) == expected[city], city

PROBE = """pts=>{const t=TruthAve,a=t.atlas,c=t.core;
return pts.map(([name,id,lon,lat])=>{
  const {x,z}=a.latLonToMeters(lat,lon), s=a.getPlayerLocationTelemetry(x,z),
        round=a.metersToLatLon(x,z), near=c.spatialIndex.queryRadius(x,z,4,[]);
  return {name,id,street:s.street,blocked:!!c._hitsHorizontal(x,z,1.8,near),
    delta:Math.hypot(round.lat-lat,round.lon-lon)};
})}"""
MOVE = """([name,a,b])=>{
const t=TruthAve,c=t.core,v=t.vehicles,m=t.atlas;
const A=m.latLonToMeters(a[1],a[0]),B=m.latLonToMeters(b[1],b[0]);
const x=A.x+(B.x-A.x)*.25,z=A.z+(B.z-A.z)*.25,yaw=Math.atan2(B.x-A.x,B.z-A.z);
c.dynamic=[];c.setPosition(x,z);c.yaw=yaw+Math.PI;
for(let i=0;i<120;i++)c.step(1/60,{forward:1,right:0},null);
const walked=Math.hypot(c.x-x,c.z-z),walkStreet=m.getPlayerLocationTelemetry(c.x,c.z).street;
const car=v.add(x,z,yaw,0xff0000);v.enter(car);
for(let i=0;i<120;i++)v.drive(1/60,{throttle:1,steer:0,handbrake:false},c.spatialIndex,[],Infinity);
return {name,walked,walkStreet,driven:Math.hypot(car.x-x,car.z-z),driveStreet:m.getPlayerLocationTelemetry(car.x,car.z).street};
}"""
def test_city(browser, origin, city, mobile):
    c=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},
                          has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
    c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    p=c.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(95000)
    p.goto(origin+'/casino-floor/truth-ave.html?city='+city+'&quality=low&osm=0'+('&touch=1' if mobile else ''),wait_until='domcontentloaded')
    start=p.locator('#btn-start:enabled');start.wait_for()
    p.evaluate('TruthAve.renderer.setPixelRatio(.3);TruthAve.renderer.setSize(innerWidth,innerHeight)')
    enter_truth_preview(p, start, mobile)
    if city=='kc':
        # All 89 existing Truth Ave centerline identity reference points.
        rows=[r for r in csv.DictReader(open(ROOT/'docs/street-atlas/kc.csv')) if r['mapping'].startswith('Local TIGER')]
        pts=[[r['street'].upper(),r['source_id'],float(r['longitude']),float(r['latitude'])] for r in rows]
    else:
        batch=ways[city]
        pts=[[name,ident,x+(a-x)*f,y+(b-y)*f] for ident,name,pp in batch
             for (x,y),(a,b) in zip(pp,pp[1:]) for f in (.1,.3,.5,.7,.9)]
    result=p.evaluate(PROBE,pts)
    correct=sum(r['name']==r['street'] for r in result)
    blocked=sum(r['blocked'] for r in result)
    assert all(r['delta']<1e-9 for r in result)
    print(city,'touch' if mobile else 'desktop',len(result),'samples',correct,'labels',blocked,'blocked',flush=True)
    assert correct==len(result) and blocked==0,(city,[r for r in result if r['name']!=r['street'] or r['blocked']][:10])
    if city != 'kc':
        # Confirm exact simulated HUD position after a known source point and use the real motion kernels.
        name,ident,lon,lat=pts[len(pts)//2]
        p.evaluate("""([lon,lat])=>{const t=TruthAve,g=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(g.x,g.z)}""",[lon,lat])
        wait_for_probe(p, """([lat,lon])=>document.querySelector('#hud-gps').textContent===lat.toFixed(6)+'°N, '+Math.abs(lon).toFixed(6)+'°W'""",arg=[lat,lon])
        assert p.locator('#hud-street').text_content()==name
        long_way=max([(name,a,b) for _,name,pp in batch for a,b in zip(pp,pp[1:])],
                     key=lambda q:((q[1][0]-q[2][0])*.7)**2+(q[1][1]-q[2][1])**2)
        moved=p.evaluate(MOVE,long_way)
        assert moved['walked']>1 and moved['driven']>1 and moved['walkStreet']==moved['driveStreet']==moved['name'],(city,moved)
        print(city,'movement',moved,flush=True)
        assert p.locator('#kc-credit').count()==1
    if city == 'anc':
        shared = batch[0][2][0]
        assert shared == batch[1][2][0]
        handoff = p.evaluate("""([lon,lat])=>{
          const {atlas,core,vehicles}=TruthAve;
          const {x,z}=atlas.latLonToMeters(lat,lon);
          const street=(px,pz)=>atlas.getPlayerLocationTelemetry(px,pz).street;
          const start=x-3, yaw=Math.PI/2;
          core.dynamic=[];core.setPosition(start,z);core.yaw=yaw+Math.PI;
          for(let i=0;i<120;i++)core.step(1/60,{forward:1,right:0},null);
          const car=vehicles.add(start,z,yaw,0xff0000);vehicles.enter(car);
          for(let i=0;i<120;i++)vehicles.drive(1/60,{throttle:1,steer:0,handbrake:false},
            core.spatialIndex,[],Infinity);
          return [street(start,z),street(core.x,core.z),street(car.x,car.z)];
        }""", shared)
        assert handoff == ['W 9TH AVE', 'E 9TH AVE', 'E 9TH AVE'], handoff
        assert 'TIGER/Line 2026' in p.locator('#kc-credit').text_content()
        print('anc', 'walk and drive W 9th Ave → E 9th Ave', flush=True)
    assert not errors,errors
    c.close()

if __name__=='__main__':
    with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
        try:
            origin=server.stdout.readline().strip()
            assert origin.startswith('http://127.0.0.1:')
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader'])
                for mobile in (False,True):
                    for city in ('ldn','kc','stl','como','jc','anc'):
                        test_city(b,origin,city,mobile)
                b.close()
        finally: server.terminate()
