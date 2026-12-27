#!/usr/bin/env python3
"""Independent source/FID/hash and bbox replay using pyproj and inverse state spatial-filter scan."""
import argparse,csv,json,pathlib,hashlib,collections,math
from osgeo import ogr,gdal
from pyproj import Transformer
gdal.UseExceptions()
p=argparse.ArgumentParser();p.add_argument('cbsa',type=pathlib.Path);p.add_argument('state',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args()
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
m=json.load((a.out/'manifest.json').open());assert sha(a.cbsa)==m['source_sha256'] and sha(a.state)==m['state_source_sha256'] and sha(a.out/'cbsa-index.jsonl')==m['index_sha256'] and sha(a.out/'state-coverage.csv')==m['state_coverage_sha256']
rows=[json.loads(l) for l in (a.out/'cbsa-index.jsonl').open()];byid={r['geoid']:r for r in rows};assert len(rows)==len(byid)==935
d=ogr.Open('/vsizip/'+str(a.cbsa.resolve()));l=d.GetLayer();assert l.GetFeatureCount()==len(rows)
transform=Transformer.from_crs(4269,4326,always_xy=True)
tot=0;delta=0.;parts=0
def vertices(g):
 if g.GetGeometryName()=='LINEARRING':return [g.GetPoint(i)[:2] for i in range(g.GetPointCount())]
 return [pt for i in range(g.GetGeometryCount()) for pt in vertices(g.GetGeometryRef(i))]
for r in rows:
 f=l.GetFeature(r['source_fid']);g=f.GetGeometryRef();assert g.IsValid() and f['GEOID']==r['geoid'] and f['NAMELSAD']==r['name'] and f['MTFCC']==r['mtfcc'] and f['LSAD']==r['lsad'] and f['CSAFP']==r['csafp']
 assert hashlib.sha256(bytes(g.ExportToWkb())).hexdigest()==r['source_geometry_sha256']
 pts=vertices(g);assert len(pts)==r['vertices'];tot+=len(pts)
 x,y=transform.transform(*zip(*pts));bb=[min(x),min(y),max(x),max(y)];delta=max(delta,max(abs(a-b) for a,b in zip(bb,r['wgs84_bbox'])))
 assert delta<1e-7 and r['reference_only'] and not r['runtime_mapped'] and not r['gameplay_verified']
 parts+=g.GetGeometryCount() if g.GetGeometryName()=='MULTIPOLYGON' else 1
assert tot==m['summary']['vertices'] and parts==m['summary']['polygon_parts']
sd=ogr.Open('/vsizip/'+str(a.state.resolve()));sl=sd.GetLayer()
seen=collections.defaultdict(set);n=0
for sf in sl:
 sg=sf.GetGeometryRef();l.SetSpatialFilter(sg);l.ResetReading()
 for f in l:
  ig=f.GetGeometryRef().Intersection(sg)
  if ig and not ig.IsEmpty() and ig.GetDimension()==2 and ig.GetArea()>0:
   seen[sf['STATEFP']].add(f['GEOID']);n+=1
 l.SetSpatialFilter(None)
 assert seen[sf['STATEFP']]=={r['geoid'] for r in rows if sf['STATEFP'] in r['state_fips']},sf['STATEFP']
assert n==m['summary']['associated_state_territory_rows']
for s in csv.DictReader((a.out/'state-coverage.csv').open()):
 assert int(s['cbsa_associations'])==len(seen[s['state_fips']]) and set(filter(None,s['source_geoids'].split('|')))==seen[s['state_fips']]
print(json.dumps(dict(pass_=True,source_records=len(rows),wkb_hashes_checked=len(rows),vertices_replayed=tot,polygon_parts=parts,state_territory_associations_replayed=n,maximum_bbox_difference_degrees=delta,playable_credit=0),indent=2))
