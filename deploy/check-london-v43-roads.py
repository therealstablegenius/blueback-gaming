"""Local offline source-way checkpoint regression for reviewed London and Cape Town road batches."""
import json,math,os,runpy,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SERVER=runpy.run_path(str(ROOT/'deploy/check-audio.py'))['SERVER']
city,slug=('cpt','cpt') if any(arg.startswith('--cpt-v') for arg in sys.argv) else ('ldn','london')
batch=next((version for version in ('v61','v60','v58','v56','v55','v53','v52','v51','v48','v47','v46','v45','v44') if '--'+version in sys.argv or '--cpt-'+version in sys.argv),'v43')
source=json.loads((ROOT/f'docs/street-atlas/sources/{slug}-{batch}-road-review-2026-12-{26 if batch in ("v60","v61") else 25}.json').read_text())
baseline='--baseline' in sys.argv
probe='--probe' in sys.argv
existing='--existing' in sys.argv
ids={w['source_id'] for w in source['ways'] if not w['hold']}
if existing:
 ids={w['source_id'] for w in source['ways'] if (w.get('hold') or '').startswith('baseline centerline samples already')}
elif not baseline and not probe:
 ids={w[0] for w in json.loads((ROOT/f'docs/street-atlas/{slug}-{batch}-integrated.json').read_text())['ways']}
ways=[w for w in source['ways'] if w['source_id'] in ids]
points=[]
for w in ways:
 for a,b in zip(w['geometry'],w['geometry'][1:]):
  if math.hypot((a[0]-b[0])*69200,(a[1]-b[1])*111132)<1:continue
  for f in (.1,.3,.5,.7,.9):points.append([w['street'].upper(),w['source_id'],a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])
assert points and len({w['source_id'] for w in ways})==len(ways)

def check(browser,origin,mobile):
 ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
 page=ctx.new_page();page.set_default_timeout(95000)
 page.goto(origin+'/casino-floor/truth-ave.html?city='+city+'&osm=0&quality=low'+('&touch=1' if mobile else ''),wait_until='domcontentloaded')
 start=page.locator('#btn-start:enabled');start.wait_for()
 page.evaluate("TruthAve.renderer.setPixelRatio(.3);TruthAve.renderer.setSize(innerWidth,innerHeight)")
 (start.tap if mobile else start.click)();page.wait_for_function("TruthAve.state.phase==='running'")
 result=page.evaluate("""pts=>{const t=TruthAve,a=t.atlas,c=t.core;return pts.map(([name,id,lon,lat])=>{const {x,z}=a.latLonToMeters(lat,lon),s=a.getPlayerLocationTelemetry(x,z),round=a.metersToLatLon(x,z),near=c.spatialIndex.queryRadius(x,z,4,[]);return{name,id,street:s.street,blocked:!!c._hitsHorizontal(x,z,1.8,near),delta:Math.hypot(round.lat-lat,round.lon-lon)}})}""",points)
 report={}
 for q in result:
  r=report.setdefault(str(q['id']),{'name':q['name'],'total':0,'exact':0,'blocked':0,'roundtripFailures':0,'otherNames':set()});r['total']+=1;r['exact']+=q['name']==q['street'];r['blocked']+=q['blocked'];r['roundtripFailures']+=q['delta']>=1e-9
  if q['name']!=q['street']:r['otherNames'].add(q['street'])
 for r in report.values():r['otherNames']=sorted(r['otherNames'])
 print('touch' if mobile else 'desktop',json.dumps(report),flush=True)
 if existing:
  assert all(r['exact']==r['total'] and not r['blocked'] and not r['roundtripFailures'] for r in report.values()),report
  if batch=='v56':
   for ident in (494886934,680253229):
    matches=[point for point in points if point[1]==ident]
    name,_,lon,lat=matches[len(matches)//2]
    page.evaluate("([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}",[lon,lat])
    page.wait_for_function("""([name,lat,lon])=>document.querySelector('#hud-street').textContent===name&&document.querySelector('#hud-gps').textContent===Math.abs(lat).toFixed(6)+(lat>=0?'°N, ':'°S, ')+Math.abs(lon).toFixed(6)+(lon>=0?'°E':'°W')""",arg=[name,lat,lon])
    print('corrected HUD',ident,name,flush=True)
 elif not baseline and not probe:
  assert all(r['exact']==r['total'] and not r['blocked'] and not r['roundtripFailures'] for r in report.values()),report
  name,_,lon,lat=points[len(points)//2]
  page.evaluate("([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}",[lon,lat])
  page.wait_for_function("""([name,lat,lon])=>document.querySelector('#hud-street').textContent===name&&document.querySelector('#hud-gps').textContent===Math.abs(lat).toFixed(6)+(lat>=0?'°N, ':'°S, ')+Math.abs(lon).toFixed(6)+(lon>=0?'°E':'°W')""",arg=[name,lat,lon])
  if batch in ('v46', 'v47', 'v48', 'v51', 'v52', 'v53', 'v55', 'v56', 'v58', 'v60', 'v61'):
   # Each pair shares a source vertex. Sample the named legs on either side.
   if city == 'ldn':
    junction = [-.1261098, 51.4993648]
    legs = [('OLD PALACE YARD', [-.1260681, 51.4992517]),
            ('ST. MARGARET STREET', [-.1261435, 51.4994569])]
   elif batch == 'v47':
    junction = [18.4182719, -33.9172612]
    legs = [('CHIAPPINI STREET', [18.4176938, -33.9177837]),
            ('WATERKANT STREET', [18.4188563, -33.9177051])]
   else:
    junction = [18.4118486, -33.9207184]
    legs = [('PENTZ STREET', [18.4131741, -33.9205405]),
            ('UPPER LEEUWEN STREET', [18.4127152, -33.92136])]
   for (street, endpoint), (cross, _) in (legs, legs[::-1]):
    fraction = .65 if city == 'ldn' else .08
    lon,lat=[a+fraction*(b-a) for a,b in zip(junction,endpoint)]
    page.evaluate("([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}",[lon,lat])
    print('junction probe',json.dumps(page.evaluate("""()=>{const {atlas,core}=TruthAve;return atlas.getPlayerLocationTelemetry(core.x,core.z)}""")),flush=True)
    try:
     page.wait_for_function("""([street,cross])=>document.querySelector('#hud-street').textContent===street
        &&document.querySelector('#kc-cross').textContent.startsWith('NEAREST CROSS ST · '+cross+' · ')""",arg=[street,cross],timeout=45000)
    except Exception:
     print('junction timeout',page.evaluate("""()=>({street:document.querySelector('#hud-street').textContent,cross:document.querySelector('#kc-cross').textContent,phase:TruthAve.state.phase,telemetry:TruthAve.atlas.getPlayerLocationTelemetry(TruthAve.core.x,TruthAve.core.z)})"""),flush=True)
     raise
   print('junction',json.dumps([name for name,_ in legs]),flush=True)
  if batch in ('v58','v60','v61') and city=='ldn':
   # All three street names share an exact source vertex (OSM 406750219,
   # 982369058, 982369059). Check all approach labels and cross names locally.
   junction=[-.1045713,51.5022339]
   approach=[('BOUNDARY ROW',[-.1046217,51.5022321],.85),('SURREY ROW',[-.1044842,51.5022385],.85),('BLACKFRIARS ROAD',[-.1045552,51.5027477],.135)]
   for street,end,frac in approach:
    lon,lat=[a+frac*(b-a) for a,b in zip(junction,end)]
    cross=' / '.join(sorted(n for n,_,_ in approach if n!=street))
    page.evaluate("([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}",[lon,lat])
    page.wait_for_function("([street,cross])=>document.querySelector('#hud-street').textContent===street&&document.querySelector('#kc-cross').textContent.startsWith('NEAREST CROSS ST · '+cross+' · ')",arg=[street,cross],timeout=45000)
   print('three-name junction all HUD approaches PASS',flush=True)
  way=max([(w['street'].upper(),a,b) for w in ways for a,b in zip(w['geometry'],w['geometry'][1:])],key=lambda item:((item[1][0]-item[2][0])*.62)**2+(item[1][1]-item[2][1])**2)
  moved=page.evaluate("""([name,a,b])=>{const t=TruthAve,c=t.core,v=t.vehicles,m=t.atlas,A=m.latLonToMeters(a[1],a[0]),B=m.latLonToMeters(b[1],b[0]);const x=A.x+(B.x-A.x)*.25,z=A.z+(B.z-A.z)*.25,yaw=Math.atan2(B.x-A.x,B.z-A.z);c.dynamic=[];c.setPosition(x,z);c.yaw=yaw+Math.PI;for(let i=0;i<120;i++)c.step(1/60,{forward:1,right:0},null);const walked=Math.hypot(c.x-x,c.z-z),walkStreet=m.getPlayerLocationTelemetry(c.x,c.z).street;const car=v.add(x,z,yaw,0xff0000);v.enter(car);for(let i=0;i<120;i++)v.drive(1/60,{throttle:1,steer:0,handbrake:false},c.spatialIndex,[],Infinity);return {name,walked,walkStreet,driven:Math.hypot(car.x-x,car.z-z),driveStreet:m.getPlayerLocationTelemetry(car.x,car.z).street};}""",way)
  assert moved['walked']>1 and moved['driven']>1 and moved['name']==moved['walkStreet']==moved['driveStreet'],moved
  print('movement',json.dumps(moved),flush=True)
  evidence_dir=os.getenv('BLUEBACK_STREET_SCREENSHOTS')
  if evidence_dir:
   page.screenshot(path=str(Path(evidence_dir)/f'{slug}-{batch}-{"touch" if mobile else "desktop"}.jpg'),type='jpeg',quality=80)
  # Exercise the actual online filter using an in-memory payload. These test
  # ways are synthetic, never exported as GIS evidence. All network stays local.
  # A legacy approximation suppresses all same-name online ways by design.
  # Test the complementary-way behavior using a newly bundled partial street.
  fixture_name={"v53":"George Yard","v58":"Adelphi Terrace"}.get(batch)
  w=next(w for w in ways if w["street"]==fixture_name) if fixture_name else ways[0]
  added=page.evaluate("""w=>{
    const {atlas}=TruthAve,begin=atlas.roadSegments.length,original=window.fetch;
    const [lon,lat]=w.geometry[0],name=w.street;
    const elements=[{type:'node',id:1,lon,lat},{type:'node',id:2,lon:lon+.0002,lat}];
    const add=(id,tags)=>elements.push({type:'way',id,nodes:[1,2],tags:{name,highway:'residential',...tags}});
    add(w.source_id,{});add(991,{});add(992,{motorcar:'private'});
    add(993,{oneway:'yes'});add(994,{bridge:'yes'});
    add(995,{name:'Fixture Conditional Street','motor_vehicle:forward:conditional':'no @ (Mo-Fr 07:00-19:00)'});
    window.fetch=async()=>({ok:true,json:async()=>({elements})});
    return atlas._streamLiveOpenStreetMapData().catch(e=>{
      if(!String(e).includes('too few buildings'))throw e;
    }).then(()=>atlas.roadSegments.slice(begin).map(r=>[r.streetName,r.namedLiveSource])).finally(()=>window.fetch=original);
  }""", w)
  assert added==[[w['street'],True]],added
  print('online filter: same-name continuation kept; bundled, private, one-way, elevated and conditional ways suppressed',flush=True)

 ctx.close()
with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
 try:
  origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:')
  with sync_playwright() as p:
   for mobile in ([True] if "--touch-only" in sys.argv else [False] if baseline or probe else [False,True]):
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
    try:check(browser,origin,mobile)
    finally:browser.close()
 finally:server.terminate()
