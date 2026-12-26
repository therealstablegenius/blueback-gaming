"""Reproducible local read-only source bridge/approach checkpoint audit.
Samples distinct named legs of exact shared OSM nodes. Grades/access remain review-only.
No production gameplay or physical player location. Different-level roads are not inferred to connect.
"""
import json,math,os,runpy,subprocess,sys,hashlib,collections
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];SERVER=runpy.run_path(str(ROOT/'deploy/check-audio.py'))['SERVER']
source=ROOT/'docs/street-atlas/sources/london-v60-structure-graph-2026-12-26.json'
g=json.loads(source.read_text());ways={w['id']:w for w in g['ways']};points=[];holds=[]
def dist(a,b):return math.hypot((a[0]-b[0])*69200,(a[1]-b[1])*111132)
for j in g['junctions']:
 if not j['name_change']:continue
 c=j['coordinates']; names=j['names']; node=j['osm_node_id']
 for ident in j['ways']:
  w=ways[ident];name=w['name']; found=set()
  if not name:continue
  for line in w['reference_geometry']['coordinates']:
   for a,b in zip(line,line[1:]):
    if dist(a,c)>.15:
     if dist(b,c)>.15:continue
     a,b=b,a
    length=dist(a,b)
    if length<2:continue
    for metres in (6,12,20):
     if metres>=length*.85:continue
     f=metres/length;p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
     if not (g['play_box'][0]<=p[0]<=g['play_box'][2] and g['play_box'][1]<=p[1]<=g['play_box'][3]):continue
     k=tuple(p)
     if k in found:continue
     found.add(k);points.append(dict(node=node,source_way=ident,source_url=w['source_url'],name=name.upper(),coordinates=p,dist_from_node_m=metres,other_names=[n.upper() for n in names if n!=name],tags=w['tags'],structured=w['structured']))
  if not found:holds.append(dict(node=node,source_way=ident,name=name,reason='no eligible 6m+ source leg within existing offline box'))
assert points and len({p['node'] for p in points})>15

def check(browser,origin,mobile):
 ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
 page=ctx.new_page();page.set_default_timeout(95000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low'+('&touch=1' if mobile else ''),wait_until='domcontentloaded')
 start=page.locator('#btn-start:enabled');start.wait_for();page.evaluate('TruthAve.renderer.setPixelRatio(.3);TruthAve.renderer.setSize(innerWidth,innerHeight)');(start.tap if mobile else start.click)();page.wait_for_function("TruthAve.state.phase==='running'")
 result=page.evaluate('''pts=>{const {atlas:a,core:c}=TruthAve;return pts.map(p=>{const [lon,lat]=p.coordinates,{x,z}=a.latLonToMeters(lat,lon),s=a.getPlayerLocationTelemetry(x,z),rt=a.metersToLatLon(x,z),near=c.spatialIndex.queryRadius(x,z,4,[]);let nameDist=Infinity,sourceDist=Infinity,bestOther=Infinity,other='';const distance=r=>{const dx=r.x2-r.x1,dz=r.z2-r.z1,t=Math.max(0,Math.min(1,((x-r.x1)*dx+(z-r.z1)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-r.x1-t*dx,z-r.z1-t*dz)};for(const r of a.roadSegments){const d=distance(r);if(r.streetName===p.name)nameDist=Math.min(nameDist,d);else if(d<bestOther){bestOther=d;other=r.streetName}if(r.sourceWayId===p.source_way)sourceDist=Math.min(sourceDist,d)}return {...p,street:s.street,cross:s.cross||'',same_name_offset_m:Number.isFinite(nameDist)?nameDist:null,exact_source_offset_m:Number.isFinite(sourceDist)?sourceDist:null,nearest_other_offset_m:bestOther,nearest_other_name:other,blocked:!!c._hitsHorizontal(x,z,1.8,near),roundtrip_deg:Math.hypot(rt.lat-lat,rt.lon-lon)}})}''',points)
 # Any source-way sample with exact geometry, no overlapping road within 8m,
 # and grade/access unambiguous can be considered for a narrowly scoped fix.
 for r in result:
  r['identity_exact']=r['street']==r['name'];r['review_status']='label matches' if r['identity_exact'] else 'hold: ambiguous proximity or missing geometry; not proven correction'
  r['exact_geometry']=r['exact_source_offset_m'] is not None and r['exact_source_offset_m']<.15
  if r['identity_exact'] and not r['blocked'] and r['exact_geometry']:r['review_status']='sampled exact source geometry and name; grade and access unverified'
  if not r['identity_exact'] and r['exact_geometry'] and r['nearest_other_offset_m']>8 and not r['structured']:r['review_status']='candidate isolated surface name-label defect; manual review'
 summary=dict(points=len(result),junctions=len({r['node'] for r in result}),ways=len({r['source_way'] for r in result}),exact_names=sum(r['identity_exact'] for r in result),exact_source_geometry=sum(r['exact_geometry'] for r in result),blocked=sum(r['blocked'] for r in result),roundtrip_failures=sum(r['roundtrip_deg']>=1e-9 for r in result),isolated_surface_defect_candidates=sum(r['review_status'].startswith('candidate') for r in result),page_errors=errors)
 print('touch' if mobile else 'desktop',summary,flush=True);assert summary['roundtrip_failures']==0 and not errors,summary
 # Check actual simulated HUD/GPS on one exact, unblocked name sample.
 r=next(r for r in result if r['identity_exact'] and not r['blocked'] and r['exact_geometry']);page.evaluate('([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}',r['coordinates']);page.wait_for_function("([name,lat,lon])=>document.querySelector('#hud-street').textContent===name&&document.querySelector('#hud-gps').textContent===Math.abs(lat).toFixed(6)+'°N, '+Math.abs(lon).toFixed(6)+'°W'",arg=[r['name'],r['coordinates'][1],r['coordinates'][0]],timeout=45000);summary['actual_hud_sample']=r['source_way'];ctx.close();return dict(summary=summary,results=result)
if __name__=='__main__':
 with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
  try:
   origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:');out={}
   with sync_playwright() as pw:
    for mobile in [False,True]:
     browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
     try:out['touch' if mobile else 'desktop']=check(browser,origin,mobile)
     finally:browser.close()
   assert [r['street'] for r in out['desktop']['results']]==[r['street'] for r in out['touch']['results']]
   result=dict(source=g['source'],source_date=g['source_date'],graph_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),terms=g['terms'],bounds=g['play_box'],held_legs=holds,results=out,limitations='Local simulated flat-plane geometry. No grade, direction, collision clearance beyond sampled moments, route or safe spawn certification. Ambiguous name labels are held, not assumed defects. No new playable identities.')
   Path(sys.argv[1]).write_text(json.dumps(result,indent=2)+'\n')
  finally:server.terminate()
