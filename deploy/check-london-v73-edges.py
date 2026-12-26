"""Reproducible local read-only source bridge/approach checkpoint audit.
Samples previously unchecked structure/name-change node legs from v73 source edges. Grades/access remain review-only.
No production gameplay or physical player location. Different-level roads are not inferred to connect.
"""
import json,math,os,runpy,subprocess,sys,hashlib,collections
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];SERVER=runpy.run_path(str(ROOT/'deploy/check-audio.py'))['SERVER']
pack=Path(sys.argv[2]);source=Path(sys.argv[3]);prior_audit=Path(sys.argv[4]);g=json.loads((pack/'gate.json').read_text());junction=json.loads(source.read_text());old=json.loads(prior_audit.read_text());old_nodes={p['node'] for p in old['results']['desktop']['results']}
ways={w['source_id']:w for w in map(json.loads,(pack/'ways.jsonl').open())};nodes={r['node_id']:r['coordinates'] for r in map(json.loads,(pack/'nodes.jsonl').open())};adj=collections.defaultdict(list)
for e in map(json.loads,(pack/'edges.jsonl').open()):
 if e['offline']:
  adj[e['from_node']].append((e,e['to_node']));adj[e['to_node']].append((e,e['from_node']))
points=[];holds=[]
for j in junction['junctions']:
 if not j['offline'] or not j['structure'] or not j['name_change'] or j['node_id'] in old_nodes:continue
 n=j['node_id'];a=nodes[n];seen=set()
 for e,bid in sorted(adj[n],key=lambda row:(-row[0]['length_m'],row[0]['way_id'])):
  w=ways[e['way_id']];name=w['tags']['name'];L=e['length_m'];key=e['way_id']
  if key in seen or L<6:continue
  seen.add(key);b=nodes[bid];m=min(12,L*.7);f=m/L;p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
  points.append(dict(node=n,source_way=key,source_url=w['source_url'],name=name.upper(),coordinates=p,dist_from_node_m=m,other_names=[x.upper() for x in j['normalized_names'] if x!=w['normalized_name']],tags=w['tags'],structured=e['structure_tagged'],mixed_tagged_grade=not j['same_tagged_grade']))
 if not seen:holds.append({'node':n,'reason':'no 6m complete source leg inside offline box'})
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
  if not r['identity_exact'] and r['exact_geometry'] and r['nearest_other_offset_m']>8 and not r['structured'] and not r['mixed_tagged_grade']:r['review_status']='candidate isolated surface name-label defect; manual review'
 summary=dict(points=len(result),junctions=len({r['node'] for r in result}),ways=len({r['source_way'] for r in result}),exact_names=sum(r['identity_exact'] for r in result),exact_source_geometry=sum(r['exact_geometry'] for r in result),blocked=sum(r['blocked'] for r in result),roundtrip_failures=sum(r['roundtrip_deg']>=1e-9 for r in result),isolated_surface_defect_candidates=sum(r['review_status'].startswith('candidate') for r in result),page_errors=errors)
 print('touch' if mobile else 'desktop',summary,flush=True);assert summary['roundtrip_failures']==0 and not errors,summary
 # Persist diagnostic evidence even if the renderer crashes during the isolated HUD movement.
 evidence=Path(sys.argv[1]+('.touch' if mobile else '.desktop')+'.partial.json');evidence.write_text(json.dumps(dict(summary=summary,results=result),indent=2)+'\n')
 # Check actual simulated HUD/GPS on one exact, unblocked name sample.
 r=next(r for r in result if r['identity_exact'] and not r['blocked'] and r['exact_geometry']);page.evaluate('([lon,lat])=>{const t=TruthAve,p=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(p.x,p.z)}',r['coordinates']);page.wait_for_function("([name,lat,lon])=>document.querySelector('#hud-street').textContent===name&&document.querySelector('#hud-gps').textContent===Math.abs(lat).toFixed(6)+'°N, '+Math.abs(lon).toFixed(6)+'°W'",arg=[r['name'],r['coordinates'][1],r['coordinates'][0]],timeout=45000);summary['actual_hud_sample']=r['source_way'];ctx.close();return dict(summary=summary,results=result)
if __name__=='__main__':
 with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
  try:
   origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:');out={}
   with sync_playwright() as pw:
    for mobile in ([False] if os.getenv('ATLAS_DEVICE')=='desktop' else [True] if os.getenv('ATLAS_DEVICE')=='touch' else [False,True]):
     browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
     try:out['touch' if mobile else 'desktop']=check(browser,origin,mobile)
     finally:browser.close()
   if len(out)==2:assert [r['street'] for r in out['desktop']['results']]==[r['street'] for r in out['touch']['results']]
   result=dict(source=g['source'],source_date=g['source_date'],graph_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),terms=g['terms'],bounds=g['offline_box'],held_legs=holds,results=out,limitations='Local simulated flat-plane geometry. No grade, direction, collision clearance beyond sampled moments, route or safe spawn certification. Ambiguous name labels are held, not assumed defects. No new playable identities.')
   Path(sys.argv[1]).write_text(json.dumps(result,indent=2)+'\n')
  finally:server.terminate()
