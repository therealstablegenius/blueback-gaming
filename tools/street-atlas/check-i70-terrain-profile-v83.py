#!/usr/bin/env python3
"""Reconcile cached public bare-earth sample profiles to all inactive route candidates
and compute terrain-only adjacent support quality. Never use as road deck/grade/access."""
import collections,csv,gzip,hashlib,json,math,sys
from pathlib import Path
prior,traces,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def dist(p,q):
 lon,lat=map(math.radians,p);x,y=map(math.radians,q);h=math.sin((y-lat)/2)**2+math.cos(y)*math.cos(lat)*math.sin((x-lon)/2)**2
 return 2*6371008.8*math.asin(min(1,math.sqrt(h)))
starts={r['reference_id']:r for r in json.loads((prior/'starts.json').read_text())}
profiles={};points={};pool={};counts=collections.Counter();hashes={}
for meta_path in sorted((prior/'profiles').glob('*.json')):
 meta=json.loads(meta_path.read_text());data=meta_path.with_suffix('.jsonl.gz');assert sha(data)==meta['profile_sha256'];hashes[data.name]=sha(data);profiles[data.name]=meta
 local=collections.Counter()
 for r in map(json.loads,gzip.open(data,'rt')):
  lon,lat,fp,part,idx,sid,h,c,row=r;assert all(math.isfinite(v) for v in (lon,lat,h,c,row)) and -96<lon<-90 and 38<lat<40
  if fp=='pool':
   assert part in starts and part not in pool
   a=starts[part];assert dist([lon,lat],[a['lon'],a['lat']])<.15
   pool[part]=dict(reference_id=part,coordinates=[lon,lat],mile=a['mile'],east_source_id=a['east_source_id'],west_source_id=a['west_source_id'],ground_elevation_m=h,raster_pixel=[c,row],raster_source_url=meta['url'],raster_source_sha256=meta['source_sha256'],source_last_modified=meta['source_last_modified'],source_review_flags=a['review_flags'],runtime_mapped=False,gameplay_verified=False,safe_spawn_verified=False)
   local['pool']+=1
  else:
   key=(fp,part,idx,sid);assert key not in points
   points[key]=([lon,lat],h,data.name,c,row);local['source_vertices']+=1
 counts.update(local);assert sum(local.values())==meta['count'] and local['pool']==meta['pool'],(meta_path,local,meta['count'])
assert set(pool)==set(starts)
classes=collections.Counter();source_ids=set();edge_count=0;seams=0;short=0;same_pixel=0;steep=0
for (fp,part,idx,sid),p in points.items():
 source_ids.add(sid);q=points.get((fp,part,idx+1,sid))
 if q is None:continue
 d=dist(p[0],q[0]);edge_count+=1
 if p[2]!=q[2]:seams+=1
 if d<20:short+=1
 if p[2:]==q[2:]:same_pixel+=1
 if d>=20 and abs(q[1]-p[1])/d>.10:steep+=1
trace_rows=[]
for r in map(json.loads,traces.open()):
 observed=[]
 for j,e in enumerate(r['source_edges']):
  k=(e['county_fips'],e['feature_index'],e['from_vertex'],e['source_id']);q=(e['county_fips'],e['feature_index'],e['to_vertex'],e['source_id'])
  a,b=points[k],points[q];assert a[0]==r['coordinates'][j] and b[0]==r['coordinates'][j+1]
  assert a[1]==r['terrain_reference_elevations_m'][j] and b[1]==r['terrain_reference_elevations_m'][j+1]
  d=dist(a[0],b[0]);assert d>0
  observed.append(dict(edge_index=j,source_id=e['source_id'],length_m=round(d,3),bare_earth_difference_m=round(b[1]-a[1],3),same_raster_pixel=a[2:]==b[2:],raster_seam=a[2]!=b[2],under_20m_sampling_caution=d<20,over_10pct_terrain_change_review=d>=20 and abs(b[1]-a[1])/d>.10))
 trace_rows.append(dict(county_road_source_id=r['county_road_source_id'],county_road_name=r['county_road_name'],source_edge_samples=observed,safe_spawn_verified=False,runtime_mapped=False,gameplay_verified=False))
def write(p,rows):p.write_text(''.join(json.dumps(r,sort_keys=True,separators=(',',':'))+'\n' for r in rows));return sha(p)
a=write(out/'pool-terrain-references.jsonl',sorted(pool.values(),key=lambda r:r['mile']))
b=write(out/'county-exit-terrain-review.jsonl',trace_rows)
g=dict(version=83,sources='USGS 3DEP public-domain 1/3 arc-second bare earth; prior v81 profile hashes; TIGER/Line 2026 source references',terms='https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits',profile_hashes=hashes,profile_metadata=profiles,source_vertex_samples=counts['source_vertices'],distinct_road_source_ids=len(source_ids),inactive_pool_samples=len(pool),adjacent_source_edges=edge_count,raster_seams=seams,under_20m_edges=short,same_raster_pixel_edges=same_pixel,over_10pct_terrain_change_edges=steep,county_connection_traces=len(trace_rows),county_connection_edges=sum(len(r['source_edge_samples']) for r in trace_rows),output_sha256={'pool-terrain-references.jsonl':a,'county-exit-terrain-review.jsonl':b},source_trace_sha256=sha(traces),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,safe_spawn_verified=0,limitations='20m and 10% are QA flags for raster sampling and terrain variability, not road-design thresholds. Bare earth and sampled raster cells do not establish road deck, bridge heights, safe spawn, clearance, road grade, or access. All candidates remain inactive. No new raw elevation download.')
(out/'gate.json').write_text(json.dumps(g,indent=2,sort_keys=True)+'\n');print({k:v for k,v in g.items() if k not in ('profile_metadata','profile_hashes')})
