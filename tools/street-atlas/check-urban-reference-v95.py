#!/usr/bin/env python3
"""Replay all source records and vertex coordinates using separate pyproj pipeline."""
import argparse, collections, gzip, hashlib, json, math, pathlib, zipfile
from osgeo import ogr
from pyproj import Transformer
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('report',type=pathlib.Path);a=p.parse_args()
m=json.loads((a.out/'manifest.json').read_text())
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
for s in m['sources'].values():
 f=a.source/s['filename'];assert digest(f)==s['sha256']
 with zipfile.ZipFile(f) as z:assert not z.testzip()
dest=a.out/m['output']['file'];assert digest(dest)==m['output']['sha256']
ds=ogr.Open('/vsizip/'+str((a.source/m['sources']['uac20']['filename']).resolve()))
layer=ds.GetLayer();assert layer.GetSpatialRef().GetAuthorityCode(None)=='4269'
sd=ogr.Open('/vsizip/'+str((a.source/m['sources']['state']['filename']).resolve()));sl=sd.GetLayer()
states={f['STATEFP']:f.GetGeometryRef().Clone() for f in sl}
bounds={k:g.GetEnvelope() for k,g in states.items()}
tx=Transformer.from_crs(4269,4326,always_xy=True)
def flat(v):
 if isinstance(v[0],(int,float)):yield v
 else:
  for q in v:yield from flat(q)
def shape(v):
 if isinstance(v[0],(int,float)):return len(v)
 if isinstance(v[0][0],(int,float)):return len(v)
 return [shape(q) for q in v]
def intersects_bbox(a,b):return a[0]<=b[1] and a[1]>=b[0] and a[2]<=b[3] and a[3]>=b[2]
holds={r['source_index']:r for r in m['holds']};seen=set(); memberships=collections.defaultdict(set);vertices=0;maxerr=0;parts=0
with gzip.open(dest,'rt') as f:
 for src in layer:
  fid=src.GetFID()
  if fid in holds:continue
  o=json.loads(next(f));p=o['properties'];g=src.GetGeometryRef()
  assert p['source_index']==fid and p['GEOID20'] not in seen and o['type']=='Feature'
  for key in ['GEOID20','GEOIDFQ20','UACE20','NAME20','NAMELSAD20','ALAND20','AWATER20','MTFCC20','FUNCSTAT20']:assert p[key]==src[key]
  assert p['source_url']==m['sources']['uac20']['url'] and p['source_date']==m['sources']['uac20']['archive_date']
  assert not p['runtime_mapped'] and not p['gameplay_verified'] and p['status']=='geometry-ready-reference-only'
  raw=json.loads(g.ExportToJson());actual=o['geometry'];assert raw['type']==actual['type'] and shape(raw['coordinates'])==shape(actual['coordinates'])
  src_coords=list(flat(raw['coordinates']));dst_coords=list(flat(actual['coordinates']));assert len(src_coords)==len(dst_coords)
  xx,yy=tx.transform(*zip(*src_coords));err=max(max(abs(x-x2),abs(y-y2)) for x,y,(x2,y2) in zip(xx,yy,dst_coords));assert math.isfinite(err) and err<1e-8
  assert ogr.CreateGeometryFromJson(json.dumps(actual)).IsValid()
  bb=g.GetEnvelope();members=set()
  for sf,sg in states.items():
   if intersects_bbox(bb,bounds[sf]) and sg.Intersects(g):
    ig=sg.Intersection(g)
    if ig and ig.GetDimension()==2 and ig.GetArea()>0:members.add(sf)
  assert members==set(p['state_fips']),(fid,p['state_fips'],members)
  for sf in members:memberships[sf].add(p['GEOID20'])
  seen.add(p['GEOID20']);vertices+=len(src_coords);maxerr=max(maxerr,err);parts+=len(actual['coordinates']) if actual['type']=='MultiPolygon' else 1
  if len(seen)%250==0:print(len(seen),vertices,flush=True)
 assert not f.readline()
assert len(seen)+len(holds)==layer.GetFeatureCount()==m['sources']['uac20']['source_records']
assert len(seen)==m['summary']['unique_urban_areas'] and vertices==m['summary']['vertices'] and parts==m['summary']['polygon_parts']
for s in m['states']:assert memberships[s['state_fips']]==set(s['urban_area_ids'])
assert sum(len(x) for x in memberships.values())==m['summary']['state_territory_associations']
a.report.write_text(json.dumps({'verified_features':len(seen),'held':len(holds),'vertices':vertices,'polygon_parts':parts,'max_abs_coordinate_error_deg':maxerr,'state_territory_associations':sum(len(x) for x in memberships.values()),'source_hashes_crc_and_identity':'pass','state_membership_replay':'pass','status':'source verification only, not survey accuracy, municipal jurisdiction, runtime or gameplay'},indent=2)+'\n')
