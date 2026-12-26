#!/usr/bin/python3
"""Independently check packaged IDs, source geometry membership, bounds, and CRS."""
import csv,gzip,hashlib,json,sys,zipfile,collections
from pathlib import Path
from osgeo import ogr,osr
ogr.UseExceptions();osr.UseExceptions()
root=Path(sys.argv[1]);source=root/'source'
m=json.loads((root/'manifest.json').read_text())
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def srs(n):
 s=osr.SpatialReference();s.ImportFromEPSG(n);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
tx=osr.CoordinateTransformation(srs(4269),srs(4326))
assert sha(root/'inventory.csv')==m['inventory_sha256']
assert sha(root/'district3-overlap.csv')==m['district3_overlap_sha256']
inventory={r['id']:r for r in csv.DictReader((root/'inventory.csv').open())}
assert len(inventory)==m['total_geometry_ready']
out={};seen=set();maxdelta=0
for layer,metadata in m['layers'].items():
 file=source/(metadata['dataset_id']+'.zip');assert sha(file)==metadata['source_sha256'] and zipfile.ZipFile(file).testzip() is None
 ds=ogr.Open('/vsizip/'+str(file.resolve()));l=ds.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269'
 expected={};held=set()
 for f in l:
  key=layer+':'+f['GEOID'];g=f.GetGeometryRef()
  if not g or g.IsEmpty() or not g.IsValid() or g.GetGeometryName() not in ('POLYGON','MULTIPOLYGON'):
   held.add(key);continue
  clone=g.Clone();clone.Transform(tx)
  expected[key]=(clone.GetEnvelope(),f['NAME'],json.loads(clone.ExportToJson(options=['COORDINATE_PRECISION=7'])))
 assert len(expected)+len(held)==metadata['source_features'] and held=={r['id'] for r in metadata['held']}
 emitted=set();states=collections.Counter()
 for chunk,v in metadata['chunks'].items():
  p=root/'geometry'/chunk; assert p.stat().st_size==v['bytes'] and sha(p)==v['sha256']
  n=0
  with gzip.open(p,'rt') as stream:
   for line in stream:
    f=json.loads(line);props=f['properties'];key=layer+':'+props['GEOID'];assert key in expected and key not in seen
    b,name,source_geometry=expected[key];assert f['geometry']==source_geometry and props['NAME']==name
    g=ogr.CreateGeometryFromJson(json.dumps(f['geometry']));assert g and not g.IsEmpty()
    b2=g.GetEnvelope();delta=max(abs(a-b) for a,b in zip(b,b2));maxdelta=max(maxdelta,delta);assert delta<1e-6
    row=inventory[key];assert row['chunk']=='geometry/'+chunk and row['name']==name and row['state']==props.get('STUSPS','US')
    seen.add(key);emitted.add(key);n+=1;states[row['state']]+=1
  assert n==v['features']
 assert emitted==set(expected) and len(emitted)==metadata['geometry_ready']
 out[layer]={'source':len(expected)+len(held),'geometry_ready':len(emitted),'held':len(held),'jurisdictions':dict(sorted(states.items()))}
assert seen==set(inventory)
assert set(out['state']['jurisdictions'])==set(out['county']['jurisdictions'])
assert len(out['state']['jurisdictions'])==56 and out['region']['geometry_ready']==4 and out['division']['geometry_ready']==9
validation=dict(status='pass',layers=out,unique_reference_ids=len(seen),max_source_bbox_delta_degrees=maxdelta,runtime_integrated=0,gameplay_verified=0,check='Every complete rounded source coordinate array compared; source validity, duplicate IDs, CRC/SHA256, per chunk count and inventory membership checked; no activation.')
(root/'validation.json').write_text(json.dumps(validation,indent=2,sort_keys=True)+'\n');print(json.dumps(validation))
