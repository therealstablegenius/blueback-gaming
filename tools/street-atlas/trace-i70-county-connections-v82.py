#!/usr/bin/env python3
"""Trace prior ramp/service centerline joins with exact source vertices.
Offline reference only: no grade, access, lane direction or driving certification."""
import csv,gzip,hashlib,heapq,json,math,sys
from collections import defaultdict
from pathlib import Path
base,prev,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
gate=json.loads((base/'gate.json').read_text());prior=json.loads((prev/'joins.json').read_text())
elev={}
for p in sorted((prev/'profiles').glob('*.jsonl.gz')):
 for row in map(json.loads,gzip.open(p,'rt')):
  if isinstance(row[2],str) and len(row)==9:
   lon,lat,county,part,index,source,h,*_=row
   if isinstance(part,int) and isinstance(index,int):elev[(county,part,index,source)]=h
features={};graph=defaultdict(list);main=set();dest=defaultdict(set)
mainparts={(p['county_fips'],p['feature_index']) for line in (prev/'i70-reference/mainline-components.jsonl').read_text().splitlines() for p in json.loads(line)['parts']}
def distance(a,b):
 x1,y1=map(math.radians,a);x2,y2=map(math.radians,b)
 q=math.sin((y2-y1)/2)**2+math.cos(y1)*math.cos(y2)*math.sin((x2-x1)/2)**2
 return 2*6371008.8*math.asin(min(1,math.sqrt(q)))
for chunk in gate['chunks']:
 fp=chunk['countyFips'];p=base/chunk['file'];assert sha(p)==chunk['sha256']
 for idx,f in enumerate(json.load(gzip.open(p))['features']):
  props=f['properties'];coords=list(map(tuple,f['geometry']['coordinates']));source=props['LINEARID'];features[fp,idx]=(source,coords,props)
  if (fp,idx) in mainparts:main.update(coords)
  dest[source].update(coords)
  if props['MTFCC'] not in ('S1630','S1640'):continue
  for j,(a,b) in enumerate(zip(coords,coords[1:])):
   d=distance(a,b)
   if d:
    graph[a].append((b,d,fp,idx,j,j+1,source));graph[b].append((a,d,fp,idx,j+1,j,source))
rows=[]
for i,old in sorted(prior['candidates'].items()):
 a,b=tuple(old['mainline_vertex']),tuple(old['county_vertex']);assert a in main and b in dest[i]
 q=[(0,a,[])];visited=set();solution=None
 while q:
  d,p,path=heapq.heappop(q)
  if p in visited:continue
  visited.add(p)
  if p==b:solution=(d,path);break
  for n,dist,fp,idx,j,k,source in graph[p]:
   if source in old['via'] and n not in visited:heapq.heappush(q,(d+dist,n,path+[(fp,idx,j,k,source)]))
 assert solution,(i,a,b)
 d,path=solution;vertices=[list(a)];refs=[];hs=[]
 for fp,idx,j,k,source in path:
  sid,pts,props=features[fp,idx]
  assert sid==source and list(pts[j])==vertices[-1] and abs(j-k)==1
  if not refs:hs.append(elev.get((fp,idx,j,source)))
  hs.append(elev.get((fp,idx,k,source)));vertices.append(list(pts[k]))
  refs.append(dict(county_fips=fp,feature_index=idx,from_vertex=j,to_vertex=k,source_id=source,source_class=props['MTFCC']))
 assert vertices[-1]==list(b) and abs(sum(distance(x,y) for x,y in zip(vertices,vertices[1:]))-d)<1e-6
 rows.append(dict(county_road_source_id=i,county_road_name=old['source']['FULLNAME'],via_source_ids=old['via'],coordinates=vertices,source_edges=refs,length_m=round(d,3),terrain_reference_elevations_m=hs,terrain_datum='NAVD88 bare-earth raster; not road deck elevation',runtime_mapped=False,gameplay_verified=False,safe_spawn_verified=False,hold='No lane direction, grade, turn/access, collision or road-deck validation'))
p=out/'county-connection-traces.jsonl';p.write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows))
result=dict(version=82,source='US Census TIGER/Line 2026, USGS 3DEP v81 prior sampled terrain',source_terms=gate['sourceTerms'],source_date=gate['sourceRelease'],corridor_gate_sha256=sha(base/'gate.json'),prior_join_sha256=sha(prev/'joins.json'),trace_sha256=sha(p),source_id_count=len(rows),distinct_county_road_labels=len({r['county_road_name'] for r in rows}),source_edges=sum(len(r['source_edges']) for r in rows),vertices=sum(len(r['coordinates']) for r in rows),terrain_samples=sum(h is not None for r in rows for h in r['terrain_reference_elevations_m']),length_m=round(sum(r['length_m'] for r in rows),3),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,safe_spawn_verified=0,limitations='Exact source vertex graph only; not playable county-road exits. Coincident 2D vertices do not imply intersection or legal access; lengths include overlapping references.')
(out/'gate.json').write_text(json.dumps(result,indent=2)+'\n');print(result)
