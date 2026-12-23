"""v9 full source-centerline and London crossing regression, public coordinates only.
Run after npm run build:casino. No production gameplay, device GPS or network.
"""
import csv
import json
import math
import os
from pathlib import Path
import runpy
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FLOOR = ROOT / 'axiom0-casino/floor'
SERVER = runpy.run_path(str(ROOT / 'deploy/check-audio.py'))['SERVER']
source = (FLOOR / 'truth-ave-atlas.js').read_text()
def parse(batch):
    return [json.loads(line.strip().rstrip(',')) for line in batch.splitlines() if line.strip().startswith('[')]
london = source.split('const londonWays = [')[1].split('\n];')[0]
bridge = (FLOOR/'london-crossings.js').read_text().split('export const sourceLondonCrossings = [')[1].split('\n];')[0]
crossings = [[ident,name,points] for ident,name,width,points in parse(bridge)]
ways = {'ldn': parse(london)+crossings}
local = (FLOOR/'local-city-streets.js').read_text()
for city in ('stl','como','jc'):
    ways[city] = parse(local.split('  '+city+': [\n')[1].split('\n  ],')[0])+parse(local.split('localCityWays.'+city+'.push(\n')[1].split('\n);')[0])
assert len({name for _,name,_ in crossings})==17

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
const result={name,walked,walkStreet,driven:Math.hypot(car.x-x,car.z-z),driveStreet:m.getPlayerLocationTelemetry(car.x,car.z).street};
// Each disposable movement probe must leave no parked test car for the next one.
v.exit(()=>true);v.scene.remove(car.mesh);v.cars.splice(v.cars.indexOf(car),1);
return result;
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
    (start.tap if mobile else start.click)()
    p.wait_for_function("TruthAve.state.phase==='running'")
    if city=='kc':
        # All 89 existing Truth Ave centerline identity reference points.
        rows=[r for r in csv.DictReader(open(ROOT/'docs/street-atlas/kc.csv')) if r['mapping'].startswith('Local TIGER')]
        pts=[[r['street'].upper(),r['source_id'],float(r['longitude']),float(r['latitude'])] for r in rows]
    else:
        batch=ways[city]
        pts=[[name,ident,x+(a-x)*f,y+(b-y)*f] for ident,name,pp,*_ in batch
             for (x,y),(a,b) in zip(pp,pp[1:])
             if math.hypot((a-x)*111320*math.cos(math.radians((y+b)/2)),(b-y)*111320)>=1
             for f in (.1,.3,.5,.7,.9)]
    result=p.evaluate(PROBE,pts)
    correct=sum(r['name']==r['street'] for r in result)
    blocked=sum(r['blocked'] for r in result)
    assert all(r['delta']<1e-9 for r in result)
    print(city,'touch' if mobile else 'desktop',len(result),'samples',correct,'labels',blocked,'blocked',flush=True)
    assert correct==len(result) and blocked==0,(city,[r for r in result if r['name']!=r['street'] or r['blocked']][:10])
    # The source street asset is a real Three.js texture/mesh in the world,
    # dynamically placed at the same centerline coordinates used by telemetry.
    sign_result=p.evaluate("""()=>{const t=TruthAve,a=t.atlas;
      const cells=[...a.streetSignCells.values()];
      const candidates=cells.flatMap(c=>[...c.values()]);
      const candidate=candidates.find(q=>a.getPlayerLocationTelemetry(q.x,q.z).street.toUpperCase()===q.name);
      if(!candidate) return null;
      a.lastSignPoint=null;a.updateStreetSigns(candidate.x,candidate.z);
      const visible=a.streetSignPool.filter(q=>q.sprite.visible);
      return {count:candidates.length,visible:visible.length,limit:a.low?8:14,
        exact:visible.every(q=>a.getPlayerLocationTelemetry(q.sprite.position.x,q.sprite.position.z).street.toUpperCase()===q.sprite.userData.streetName),
        found:visible.some(q=>q.sprite.userData.streetName===candidate.name&&q.tex.image.width===512&&q.tex.image.height===128)};
    }""")
    assert sign_result and sign_result['count']>0 and sign_result['found'] and sign_result['exact'] and 0<sign_result['visible']<=sign_result['limit'],(city,sign_result)
    print(city,'source 3D street signs',sign_result,flush=True)
    storefront=p.evaluate("""()=>{const t=TruthAve,a=t.atlas,c=t.core,g=a.burningSpear;
      const row=c.spatialIndex.queryRadius(g.x,g.z,100,[]).filter(r=>r.tag==='SPEAR_ROW');
      return {count:row.length,road:row.some(r=>a._onRoad(r.minX,r.maxX,r.minZ,r.maxZ)),
      blocked:!!c._hitsHorizontal(g.x,g.z,1.8,c.spatialIndex.queryRadius(g.x,g.z,4,[]))}}""")
    assert storefront=={'count':6,'road':False,'blocked':False},(city,storefront)
    if city != 'kc':
        # Confirm exact simulated HUD position after a known source point and use the real motion kernels.
        name,ident,lon,lat=pts[len(pts)//2]
        p.evaluate("""([lon,lat])=>{const t=TruthAve,g=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(g.x,g.z)}""",[lon,lat])
        p.wait_for_function("""([lat,lon])=>document.querySelector('#hud-gps').textContent===lat.toFixed(6)+'°N, '+Math.abs(lon).toFixed(6)+'°W'""",arg=[lat,lon])
        assert p.locator('#hud-street').text_content()==name
        long_way=max([(name,a,b) for _,name,pp,*_ in batch for a,b in zip(pp,pp[1:])],
                     key=lambda q:((q[1][0]-q[2][0])*.7)**2+(q[1][1]-q[2][1])**2)
        moved=p.evaluate(MOVE,long_way)
        assert moved['walked']>1 and moved['driven']>1 and moved['walkStreet']==moved['driveStreet']==moved['name'],(city,moved)
        print(city,'movement',moved,flush=True)
        if city=='ldn':
            # Repeat the original seven-crossing OSM coordinates. Do not turn
            # obstruction-free samples into surveyed coverage.
            bridge_pts=[[r['street'].upper(),r['source_way_id'],float(r['longitude']),float(r['latitude'])] for r in csv.DictReader(open(ROOT/'docs/street-atlas/v6-bridge-points.csv'))]
            assert len(bridge_pts)==1817
            crossing_result=p.evaluate(PROBE,bridge_pts)
            remaining=[r for r in crossing_result if r['blocked']]
            assert not remaining,remaining[:10]
            print('Seven London crossings:',len(crossing_result),'source points;',len(remaining),'remaining obstructions',flush=True)
            for bridge_name in ('WATERLOO BRIDGE','SOUTHWARK BRIDGE','TOWER BRIDGE','BLACKFRIARS BRIDGE','LONDON BRIDGE','WESTMINSTER BRIDGE'):
                long_way=max([(name,a,b) for _,name,pp in crossings if name==bridge_name for a,b in zip(pp,pp[1:])],key=lambda q:((q[1][0]-q[2][0])*.7)**2+(q[1][1]-q[2][1])**2)
                moved=p.evaluate(MOVE,long_way)
                assert moved['walked']>1 and moved['driven']>1 and moved['walkStreet']==moved['driveStreet']==bridge_name,moved
                print('crossing movement',moved,flush=True)
        assert p.locator('#kc-credit').count()==1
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
                    for city in ('ldn','kc','stl','como','jc'):
                        test_city(b,origin,city,mobile)
                b.close()
        finally: server.terminate()
