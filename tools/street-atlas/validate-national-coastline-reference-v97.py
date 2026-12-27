#!/usr/bin/env python3
"""Independent source/FID, geometry, geodesic and state association replay."""
import argparse,collections,gzip,hashlib,json,math,pathlib
from osgeo import ogr,gdal
from pyproj import Transformer,Geod
gdal.UseExceptions()
p=argparse.ArgumentParser();p.add_argument('coast',type=pathlib.Path);p.add_argument('state',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args()
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
m=json.loads((a.out/'manifest.json').read_text());assert sha(a.coast)==m['sources']['coastline']['sha256'];assert sha(a.state)==m['sources']['state']['sha256']
cd=ogr.Open('/vsizip/'+str(a.coast.resolve()));cl=cd.GetLayer();sd=ogr.Open('/vsizip/'+str(a.state.resolve()));sl=sd.GetLayer()
states={f['STATEFP']:f.GetGeometryRef().Clone() for f in sl};boxes={k:g.GetEnvelope() for k,g in states.items()}
def overlap(a,b):return not(a[0]>b[1] or b[0]>a[1] or a[2]>b[3] or b[2]>a[3])
tx=Transformer.from_crs(4269,4326,always_xy=True);geod=Geod(ellps='WGS84');seen=set();geometry_seen=set();state_counts=collections.Counter();unassociated=[];all_vertices=0;length_m=0;maxerr=0;maxlen=0
for c in m['chunks']:
 file=a.out/c['filename'];assert sha(file)==c['sha256'] and file.stat().st_size==c['bytes'];n=v=associations=0
 with gzip.open(file,'rt') as z:
  for line in z:
   r=json.loads(line);q=r['properties'];fid=q['source_fid']
   assert fid not in seen;seen.add(fid);assert q['source_record_id']==f'{m["sources"]["coastline"]["sha256"]}:{fid}'
   f=cl.GetFeature(fid);g=f.GetGeometryRef();gh=hashlib.sha256(bytes(g.ExportToWkb())).hexdigest();assert gh==q['source_geometry_sha256'] and gh not in geometry_seen;geometry_seen.add(gh)
   assert (q['NAME'],q['MTFCC'])==(f['NAME'],f['MTFCC']);assert q['source_date']==m['sources']['coastline']['dbf_date'] and q['source_url']==m['sources']['coastline']['url']
   assert not q['runtime_mapped'] and not q['gameplay_verified'] and r['geometry']['type']=='LineString'
   src=g.GetPoints();pts=r['geometry']['coordinates'];assert len(src)==len(pts);x,y=zip(*src);xx,yy=tx.transform(x,y)
   err=max(max(abs(a-b),abs(c-d)) for (a,c),b,d in zip(pts,xx,yy));maxerr=max(maxerr,err);assert err<1e-9
   lx,ly=zip(*pts);_,_,ds=geod.inv(lx[:-1],ly[:-1],lx[1:],ly[1:]);length=math.fsum(ds);length_m+=length;maxlen=max(maxlen,abs(length-q['length_m']));assert abs(length-q['length_m'])<.00051
   bb=g.GetEnvelope();expected=[]
   for sf,s in states.items():
    if not overlap(bb,boxes[sf]):continue
    # Reverse intersection operand order; intersection of dimension 1 only.
    inter=s.Intersection(g)
    if inter and inter.GetDimension()==1 and inter.Length()>0:expected.append(sf)
   assert sorted(expected)==q['state_fips'],(fid,expected,q['state_fips'])
   if not expected:unassociated.append(fid)
   state_counts.update(expected);n+=1;v+=len(pts);associations+=len(expected)
 assert n==c['features'] and v==c['vertices'] and v<=200000 and associations==c['state_territory_associations'];all_vertices+=v
# Check each held record independently against source and reason (no silent drops).
held={h['fid']:h['reason'] for h in m['holds']};assert not seen.intersection(held)
assert seen|set(held)==set(range(cl.GetFeatureCount()))
for fid,reason in held.items():
 f=cl.GetFeature(fid);g=f.GetGeometryRef()
 if reason=='duplicate exact source geometry':assert hashlib.sha256(bytes(g.ExportToWkb())).hexdigest() in geometry_seen
 elif reason=='invalid, oversized or antimeridian-discontinuous source line':
  pts=g.GetPoints();assert len(pts)<2 or len(pts)>200000 or any(abs(x[0]-y[0])>180 for x,y in zip(pts,pts[1:])) or any(not all(math.isfinite(i) for i in c) for c in pts)
 else:raise AssertionError((fid,reason))
assert sorted(unassociated)==sorted(m['unassociated_fids'])
assert len(seen)==m['summary']['geometry_ready_reference_records'] and all_vertices==m['summary']['vertices'] and abs(length_m/1000-m['summary']['national_unique_source_length_km'])<.00001
assert sum(state_counts.values())==m['summary']['state_territory_associations']
for s in m['states']:assert state_counts[s['fips']]==s['associated_source_records']
r={'passed':True,'source_records_checked':len(seen)+len(held),'features_replayed':len(seen),'held_rechecked':len(held),'vertices_replayed':all_vertices,'state_territory_associations_replayed':sum(state_counts.values()),'unassociated_replayed':len(unassociated),'maximum_vertex_coordinate_difference_degrees':maxerr,'maximum_rounding_length_difference_m':maxlen,'unique_geodesic_length_km':round(length_m/1000,6),'source_files_checked':2,'chunks_checked':len(m['chunks']),'runtime_mapped':0,'gameplay_verified':0}
print(json.dumps(r,indent=2))
