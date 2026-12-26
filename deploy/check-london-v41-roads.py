"""Local offline source-way checkpoint regression for conservative London v41 roads."""
import json,math,os,runpy,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SERVER=runpy.run_path(str(ROOT/'deploy/check-audio.py'))['SERVER']
source=json.loads((ROOT/'docs/street-atlas/sources/london-v41-road-review-2026-12-24.json').read_text())
baseline='--baseline' in sys.argv
probe='--probe' in sys.argv
names={w['street'] for w in source['ways'] if not w['hold']}
if not baseline and not probe:
 names=set(json.loads((ROOT/'docs/street-atlas/london-v41-integrated.json').read_text())['names'])
ways=[w for w in source['ways'] if w['street'] in names]
points=[]
for w in ways:
 for a,b in zip(w['geometry'],w['geometry'][1:]):
  if math.hypot((a[0]-b[0])*69200,(a[1]-b[1])*111132)<1:continue
  for f in (.1,.3,.5,.7,.9):points.append([w['street'].upper(),w['source_id'],a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])
assert len(points)==490 and len(ways)==19

def check(browser,origin,mobile):
 ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
 page=ctx.new_page();page.set_default_timeout(95000)
 page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low'+('&touch=1' if mobile else ''),wait_until='domcontentloaded')
 start=page.locator('#btn-start:enabled');start.wait_for()
 page.evaluate("TruthAve.renderer.setPixelRatio(.3);TruthAve.renderer.setSize(innerWidth,innerHeight)")
 (start.tap if mobile else start.click)();page.wait_for_function("TruthAve.state.phase==='running'")
 result=page.evaluate("""pts=>{const t=TruthAve,a=t.atlas,c=t.core;return pts.map(([name,id,lon,lat])=>{const {x,z}=a.latLonToMeters(lat,lon),s=a.getPlayerLocationTelemetry(x,z),round=a.metersToLatLon(x,z),near=c.spatialIndex.queryRadius(x,z,4,[]);return{name,id,street:s.street,blocked:!!c._hitsHorizontal(x,z,1.8,near),delta:Math.hypot(round.lat-lat,round.lon-lon)}})}""",points)
 report={}
 for q in result:
  r=report.setdefault(q['name'],{'total':0,'exact':0,'blocked':0,'roundtripFailures':0,'otherNames':set()});r['total']+=1;r['exact']+=q['name']==q['street'];r['blocked']+=q['blocked'];r['roundtripFailures']+=q['delta']>=1e-9
  if q['name']!=q['street']:r['otherNames'].add(q['street'])
 for r in report.values():r['otherNames']=sorted(r['otherNames'])
 print('touch' if mobile else 'desktop',json.dumps(report),flush=True)
 if not baseline and not probe:
  assert all(r['exact']==r['total'] and not r['blocked'] and not r['roundtripFailures'] for r in report.values()),report
  name,_,lon,lat=points[len(points)//2]
  page.evaluate("([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}",[lon,lat])
  page.wait_for_function("([name,lat,lon])=>document.querySelector('#hud-street').textContent===name&&document.querySelector('#hud-gps').textContent===lat.toFixed(6)+'°N, '+Math.abs(lon).toFixed(6)+'°W'",arg=[name,lat,lon])
  way=max([(w['street'].upper(),a,b) for w in ways for a,b in zip(w['geometry'],w['geometry'][1:])],key=lambda item:((item[1][0]-item[2][0])*.62)**2+(item[1][1]-item[2][1])**2)
  moved=page.evaluate("""([name,a,b])=>{const t=TruthAve,c=t.core,v=t.vehicles,m=t.atlas,A=m.latLonToMeters(a[1],a[0]),B=m.latLonToMeters(b[1],b[0]);const x=A.x+(B.x-A.x)*.25,z=A.z+(B.z-A.z)*.25,yaw=Math.atan2(B.x-A.x,B.z-A.z);c.dynamic=[];c.setPosition(x,z);c.yaw=yaw+Math.PI;for(let i=0;i<120;i++)c.step(1/60,{forward:1,right:0},null);const walked=Math.hypot(c.x-x,c.z-z),walkStreet=m.getPlayerLocationTelemetry(c.x,c.z).street;const car=v.add(x,z,yaw,0xff0000);v.enter(car);for(let i=0;i<120;i++)v.drive(1/60,{throttle:1,steer:0,handbrake:false},c.spatialIndex,[],Infinity);return {name,walked,walkStreet,driven:Math.hypot(car.x-x,car.z-z),driveStreet:m.getPlayerLocationTelemetry(car.x,car.z).street};}""",way)
  assert moved['walked']>1 and moved['driven']>1 and moved['name']==moved['walkStreet']==moved['driveStreet'],moved
  print('movement',json.dumps(moved),flush=True)
 ctx.close()
with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
 try:
  origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:')
  with sync_playwright() as p:
   for mobile in ([False] if baseline or probe else [False,True]):
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
    try:check(browser,origin,mobile)
    finally:browser.close()
 finally:server.terminate()
