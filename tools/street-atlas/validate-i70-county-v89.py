import json,gzip,hashlib,math,sys
from pathlib import Path
from collections import defaultdict
root,manifest,profiles,prev,traces,out,*prior_paths=map(Path,sys.argv[1:])
def read(p):return [json.loads(l) for l in p.open()]
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
old=read(prev);news=read(traces);g=json.loads(manifest.read_text())
features={}
for c in g['chunks']:
 p=root/c['file'];assert sha(p)==c['sha256']
 for i,f in enumerate(json.load(gzip.open(p))['features']):
  features[(c['countyFips'],i,f['properties']['LINEARID'])]=f
samples={}
for p in profiles.glob('*.json'):
 m=json.loads(p.read_text());f=p.with_suffix('.jsonl.gz');assert sha(f)==m['profile_sha256']
 for lon,lat,fp,part,i,sid,h,c,r in map(json.loads,gzip.open(f,'rt')):
  if fp!='pool':samples[(fp,part,i,sid)]=(lon,lat,h,p.stem,c,r)
exits=defaultdict(set)
for a in old:
 for s in a['end_source_refs']:
  if s['class']=='S1400' and s['name']:
   exits[(s['source_id'],tuple(a['coordinates'][-1]))].add(a['source_id'])
def edges(r):return {(r['source_id'],tuple(sorted((tuple(a),tuple(b))))) for a,b in zip(r['coordinates'],r['coordinates'][1:])}
prev_edges={tuple(sorted((tuple(a),tuple(b)))) for r in [*old,*[r for p in prior_paths for r in read(p)]] for a,b in zip(r['coordinates'],r['coordinates'][1:])}
found=set();found_geom=set()
for r in news:
 key=(r['county_fips'],r['source_part'],r['source_id']);f=features[key]
 assert f['properties']['MTFCC']=='S1400' and f['properties']['FULLNAME']==r['name']
 assert exits[(r['source_id'],tuple(r['coordinates'][0]))]==set(r['prior_road_source_ids'])
 for i,coord,h in zip(r['vertex_indices'],r['coordinates'],r['ground_reference']):
  assert f['geometry']['coordinates'][i]==coord
  q=samples[(key[0],key[1],i,key[2])]
  assert list(q[:2])==coord and q[2]==h['z_m'] and q[3]==h['raster'] and list(q[4:])==h['pixel']
 assert all(abs(a-b)==1 for a,b in zip(r['vertex_indices'],r['vertex_indices'][1:]))
 e=edges(r);geom={pair for _,pair in e};assert not (geom&prev_edges or geom&found_geom or e&found);assert len(geom)==len(r['coordinates'])-1;found|=e;found_geom|=geom
def dist(a,b):
 x,y=map(math.radians,a);u,v=map(math.radians,b)
 return 12742017.6*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
d=dict(passed=True,prior_trace_sha256=sha(prev),new_trace_sha256=sha(traces),source_exact_distinct_edges=len(found),prior_coordinate_edge_count=len(prev_edges),prior_duplicate_edges=0,batch_duplicate_edges=0,new_length_m=round(sum(dist(*pair) for _,pair in found),3),source_vertices_verified=sum(len(r['coordinates']) for r in news),runtime_mapped=0,gameplay_verified=0,safe_spawn_verified=0,limitations='Source geometry and NAVD88 bare-earth references, no road-deck grade or safe driving assertion.')
out.write_text(json.dumps(d,indent=2)+'\n');print(d)
