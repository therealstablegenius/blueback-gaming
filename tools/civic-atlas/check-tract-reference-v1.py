#!/usr/bin/python3
"""Independent source-ID, coordinate, polygon and District 3 overlay audit."""
import collections,csv,gzip,hashlib,json,math,sys,zipfile
from pathlib import Path
from osgeo import ogr,osr
ogr.UseExceptions();osr.UseExceptions()
root=Path(sys.argv[1]);m=json.loads((root/'manifest.json').read_text());source=root/'source';path=source/(m['dataset_id']+'.zip')
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert sha(path)==m['source_sha256'] and zipfile.ZipFile(path).testzip() is None
for n,h in m['source_evidence_sha256'].items():assert sha(source/n)==h,n
assert sha(root/'inventory.csv')==m['inventory_sha256'] and sha(root/'kc-district3-tract-overlap.csv')==m['district3_overlap_sha256']
d=ogr.Open('/vsizip/'+str(path.resolve()));l=d.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269'
original={};held=set()
for f in l:
 k=f['GEOID'];assert k not in original and k not in held
 g=f.GetGeometryRef()
 if not g or g.IsEmpty() or not g.IsValid() or g.GetGeometryName() not in ('POLYGON','MULTIPOLYGON'):held.add(k);continue
 original[k]=(f['STUSPS'],tuple(g.GetEnvelope()),g.GetArea(),f['ALAND'],f['AWATER'])
assert len(original)+len(held)==m['source_features'] and held=={x['id'] for x in m['held']}
def srs(n):
 s=osr.SpatialReference();s.ImportFromEPSG(n);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
tx=osr.CoordinateTransformation(srs(4326),srs(26915))
district=ogr.CreateGeometryFromJson(json.dumps(json.loads((source/'district-evidence.json').read_text())['district3Geometry']));district.Transform(tx)
geoids=set();counts=collections.Counter();max_bbox=0;max_area_abs=0;invalid=[];overlap={}
inv={r['GEOID']:r for r in csv.DictReader((root/'inventory.csv').open())};assert len(inv)==m['features']
for state,chunk in sorted(m['chunks'].items()):
 p=root/'geometry'/(state+'.geojsonl.gz');assert sha(p)==chunk['sha256'] and p.stat().st_size==chunk['bytes']
 with gzip.open(p,'rt') as stream:
  for line in stream:
   row=json.loads(line);props=row['properties'];k=props['GEOID'];assert k not in geoids and k in original and k in inv;geoids.add(k)
   assert props['STUSPS']==state==original[k][0]==inv[k]['state'] and props['ALAND']==original[k][3] and props['AWATER']==original[k][4]
   g=ogr.CreateGeometryFromJson(json.dumps(row['geometry']))
   if not g.IsValid() or g.IsEmpty():invalid.append(k);continue
   b=g.GetEnvelope();assert -180<=b[0]<=b[1]<=180 and -90<=b[2]<=b[3]<=90
   # Source NAD83 and WGS84 are near coincident at the generalized source scale.
   bbox=max(abs(x-y) for x,y in zip(b,original[k][1]));max_bbox=max(max_bbox,bbox);assert bbox<0.00002,(k,bbox)
   delta=abs(g.GetArea()-original[k][2]);max_area_abs=max(max_area_abs,delta);assert delta<0.0001,(k,delta)
   counts[state]+=1
   if k.startswith('29095'):
    g.Transform(tx)
    if g.Intersects(district):
     a=g.Intersection(district).GetArea()
     if a>0:overlap[k]=a
 assert counts[state]==chunk['features']
assert not invalid,invalid[:20]
assert geoids==set(original)==set(inv) and dict(counts)==m['jurisdiction_coverage']
expected={r['GEOID']:float(r['approx_overlap_m2']) for r in csv.DictReader((root/'kc-district3-tract-overlap.csv').open())}
assert set(expected)==set(overlap) and len(expected)==m['district3_overlap_features']
max_overlay=max(abs(expected[k]-overlap[k]) for k in overlap);assert max_overlay<500
result=dict(passed=True,source_count=m['source_features'],validated_features=len(geoids),held=len(held),jurisdictions=len(counts),state_counts=dict(counts),max_source_bbox_delta_degrees=max_bbox,max_source_planar_area_delta_degrees2=max_area_abs,district3_overlaps=len(overlap),max_rounded_overlay_delta_m2=max_overlay,approx_coverage_fraction=sum(overlap.values())/district.GetArea(),runtime_integrated=0,gameplay_verified=0)
(root/'validation.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print(json.dumps(result,indent=2))
