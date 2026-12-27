"""Reference-only continuation from v85 endpoints, excluding ALL previously retained traces.
No road-deck, grade, lane, legal access, routing or spawn assertion."""
import json,gzip,hashlib,math,sys
from collections import defaultdict
from pathlib import Path
root,manifest,traces,profiles,out,*prior_paths=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
gate=json.loads(manifest.read_text());features={};nodes=defaultdict(set);terrain={}

for c in gate['chunks']:
 p=root/c['file'];assert sha(p)==c['sha256']
 for i,f in enumerate(json.load(gzip.open(p))['features']):
  prop=f['properties'];pts=[tuple(x) for x in f['geometry']['coordinates']]
  key=(c['countyFips'],i,prop['LINEARID']);features[key]=(prop,pts)
  for v in pts:nodes[v].add((prop['LINEARID'],prop.get('FULLNAME',''),prop['MTFCC']))
for p in profiles.glob('*.json'):
 m=json.loads(p.read_text());f=p.with_suffix('.jsonl.gz');assert sha(f)==m['profile_sha256']
 for lon,lat,fp,part,i,sid,h,c,r in map(json.loads,gzip.open(f,'rt')):
  if fp!='pool':
   k=(fp,part,i,sid);assert k not in terrain;terrain[k]=(lon,lat,h,p.stem,c,r)
def dist(a,b):
 x,y=map(math.radians,a);u,v=map(math.radians,b)
 return 2*6371008.8*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
rows=[];held=[]
requests={}
for t in map(json.loads,traces.open()):
 for ref in t['end_source_refs']:
  if ref['class']=='S1400' and ref['name'] and ref['source_id']!=t['source_id']:
   k=(ref['source_id'],tuple(t['coordinates'][-1]))
   requests.setdefault(k,set()).add(t['source_id'])
all_seen=set()
def edge(a,b):return tuple(sorted((tuple(a),tuple(b))))
prior_edges={edge(a,b) for p in [*prior_paths,traces] for r in map(json.loads,p.open()) for a,b in zip(r['coordinates'],r['coordinates'][1:])}
used_edges=set(prior_edges)
duplicate_stops=0
for (sid,anchor),origin in sorted(requests.items()):
 seen=set()
 for (fp,part,iid),(p,pts) in features.items():
  if iid!=sid or anchor not in pts:continue
  if p['MTFCC']!='S1400':continue
  for i,q in enumerate(pts):
   if q!=anchor:continue
   for step in [-1,1]:
    if not 0<=i+step<len(pts):continue
    coords=[anchor];indices=[i];length=0
    j=i+step;reason='source part endpoint; no inferred continuation'
    while 0<=j<len(pts):
     q=pts[j];d=dist(coords[-1],q)
     if d==0:reason='zero-length source edge';break
     if edge(coords[-1],q) in used_edges:
      reason='prior retained or batch geometry edge; no duplicate';duplicate_stops+=1;break
     if length+d>1000:reason='bounded reference walk of 1km';break
     coords.append(q);indices.append(j);length+=d
     # A shared source vertex is a review point, never an asserted drivable intersection.
     others=[a for a in nodes[q] if a[0]!=sid and a[2] in ('S1100','S1200','S1400','S1630','S1640')]
     if others:reason='first different road source at exact shared vertex';break
     j+=step
    if len(coords)<2:continue
    identity=tuple(coords)
    if identity in all_seen or tuple(reversed(identity)) in all_seen:continue
    seen.add(identity);all_seen.add(identity);used_edges.update(edge(a,b) for a,b in zip(coords,coords[1:]))
    elevations=[];edges=[]
    for k,q in zip(indices,coords):
     obs=terrain[(fp,part,k,sid)];assert tuple(obs[:2])==q
     elevations.append({'z_m':obs[2],'raster':obs[3],'pixel':[obs[4],obs[5]]})
    for a,b in zip(indices,indices[1:]):
     assert abs(a-b)==1 and pts[a]!=pts[b]
    end_refs=[{'source_id':a[0],'name':a[1],'class':a[2]} for a in sorted(nodes[coords[-1]]) if a[0]!=sid]
    rows.append(dict(source_id=sid,name=p['FULLNAME'],prior_road_source_ids=sorted(origin),county_fips=fp,source_url=f'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_{fp}_roads.zip',source_part=part,vertex_indices=indices,coordinates=coords,ground_reference=elevations,length_m=round(length,3),end_reason=reason,end_source_refs=end_refs,runtime_mapped=False,gameplay_verified=False,safe_spawn_verified=False))
 if not seen:held.append([sid,list(anchor)])
p=out/'county-road-continuation.jsonl';p.write_text(''.join(json.dumps(x,separators=(',',':'))+'\n' for x in rows))
g=dict(version=86,source='TIGER/Line 2026 existing 1km corridor geometry, retained USGS 3DEP bare-earth pixel samples',source_gate_sha256=sha(manifest),prior_traces_sha256=sha(traces),prior_geometry_files={str(p):sha(p) for p in [*prior_paths,traces]},prior_unique_coordinate_edges=len(prior_edges),duplicate_stops=duplicate_stops,source_requests=len(requests),source_count=len(set(r['source_id'] for r in rows)),traces=len(rows),vertices=sum(len(r['coordinates']) for r in rows),edges=sum(len(r['coordinates'])-1 for r in rows),length_m=round(sum(r['length_m'] for r in rows),3),first_other_road_source_vertex=sum(r['end_reason'].startswith('first') for r in rows),held=held,output_sha256=sha(p),runtime_mapped=0,gameplay_verified=0,safe_spawn_verified=0,limitations='Exact source-subsequence centreline and bare-earth sample references only. Shared coordinate does not certify grade or intersection. Both geometric directions are not permissions to travel. Paths clipped by existing 1km reference corridor.')
(out/'gate.json').write_text(json.dumps(g,indent=2)+'\n');print(g)
