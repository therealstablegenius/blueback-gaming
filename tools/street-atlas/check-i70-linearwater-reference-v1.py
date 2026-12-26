#!/usr/bin/python3
"""Recompute source clipping membership, checksums, scope and planar crossings."""
import sys,json,gzip,hashlib,zipfile,re,collections,math
from pathlib import Path
from osgeo import ogr,osr
src,route,root=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def ref(code):
 r=osr.SpatialReference();r.ImportFromEPSG(code);r.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return r
def line(coords):
 r=ogr.Geometry(ogr.wkbLineString)
 for a,b in coords:r.AddPoint_2D(a,b)
 return r
def metric(g,tx):
 r=g.Clone();assert r.Transform(tx)==0;return r
def pieces(g):
 if g.GetGeometryName()=='LINESTRING' and g.Length()>0:return [g.Clone()]
 if g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION'):return [x for i in range(g.GetGeometryCount()) for x in pieces(g.GetGeometryRef(i))]
 return []
def key(coords):
 z=tuple(map(tuple,coords));return min(z,z[::-1])
def point(x,y):
 p=ogr.Geometry(ogr.wkbPoint);p.AddPoint_2D(x,y);return p
ogr.UseExceptions();osr.UseExceptions()
g=json.load(open(root/'gate.json'));assert sha(route)==g['route_sha256'] and sha(src/'index.html')==g['index_sha256']
wgs,nad,m=map(ref,(4326,4269,26915));w2m=osr.CoordinateTransformation(wgs,m);n2m=osr.CoordinateTransformation(nad,m);m2w=osr.CoordinateTransformation(m,wgs)
samples=[tuple(map(float,x)) for x in re.findall(r'^\s*\[(\d+\.\d+),(-\d+\.\d+),(\d+\.\d+)\],$',route.read_text(),re.M)]
spine=metric(line([(x,y) for _,x,y in samples]),w2m);scope=spine.Buffer(1000);buffer=scope.Buffer(.03)
rows={};expected=set();ids=set();shapes=set();classes=collections.Counter();total_m=0.;max_source_dist=0.;names=set();art=collections.Counter();source_count=0;max_clip_excess=0.;source_lines=collections.defaultdict(list)
for ch in g['chunks']:
 fp=ch['county_fips'];archive=src/f'tl_2026_{fp}_linearwater.zip';assert sha(archive)==ch['source_sha256'];assert ch['index_modified']
 with zipfile.ZipFile(archive) as z:assert z.testzip() is None
 ds=ogr.Open('/vsizip/'+str(archive.resolve()));layer=ds.GetLayer();assert layer.GetSpatialRef().IsSame(nad);assert layer.GetFeatureCount()==ch['source_features'];source_count+=layer.GetFeatureCount()
 raws={}
 for f in layer:
  id=f['LINEARID'];raw=metric(f.GetGeometryRef(),n2m);raws[id]=(raw,f['FULLNAME'] or '',f['MTFCC'],f['ARTPATH'])
  for p in pieces(raw.Intersection(scope)):
   xy=[[round(x,7),round(y,7)] for x,y in metric(p,m2w).GetPoints()]
   if len(set(map(tuple,xy)))>1:expected.add((id,key(xy)))
 file=root/ch['file'];assert sha(file)==ch['geometry_sha256']
 data=json.load(gzip.open(file,'rt'))['features'];assert len(data)==ch['line_parts']
 for f in data:
  p=f['properties'];id=p['LINEARID'];coords=f['geometry']['coordinates'];assert p['reference_only'] and p['county_fips']==fp and f['geometry']['type']=='LineString';assert id in raws
  raw,name,cls,ap=raws[id];assert p['FULLNAME']==name.strip() and p['MTFCC']==cls and p['ARTPATH']==ap
  geom=metric(line(coords),w2m);assert geom.Length()>0 and buffer.Contains(geom)
  assert all(-95<x<-89 and 38<y<40 for x,y in coords)
  for x,y in geom.GetPoints()[:]: # GetPoints on a 2D geometry returns x,y
   d=raw.Distance(point(x,y));max_source_dist=max(max_source_dist,d);assert d<=.03
  ident=(id,key(coords));assert ident not in rows;rows[ident]=fp;ids.add(id);shapes.add(key(coords));classes[cls]+=1;art[str(ap)]+=1;total_m+=p['length_m'];source_lines[id].append(geom)
  if name.strip():names.add(name.strip())
assert set(rows)==expected and len(ids)==g['distinct_source_ids'] and len(shapes)==g['exact_distinct_shapes'] and len(rows)==g['line_parts']
assert dict(classes)==g['classes'] and dict(art)==g['artificial_path_flags'] and len(names)==g['name_labels'] and source_count==g['source_observed_features']
assert abs(total_m/1000-g['source_association_length_km'])<.001
file=root/'planar-crossing-review.json';assert sha(file)==g['crossing_review_sha256'];cross=json.load(open(file));assert len(cross)==g['planar_crossing_review_count']
max_spine=0.;max_water=0.
for rec in cross:
 p=metric(point(*rec['coordinates']),w2m);d=p.Distance(spine);e=min(x.Distance(p) for x in source_lines[rec['LINEARID']]);max_spine=max(max_spine,d);max_water=max(max_water,e);assert d<=.03 and e<=.03 and 'unverified' in rec['status']
v={'passed':True,'source_archives':len(g['chunks']),'distinct_source_ids':len(ids),'exact_distinct_shapes':len(shapes),'line_parts':len(rows),'planar_crossing_candidates':len(cross),'max_source_vertex_offset_metres':round(max_source_dist,6),'max_crossing_spine_offset_metres':round(max_spine,6),'max_crossing_water_offset_metres':round(max_water,6),'all_source_clips_recomputed':True,'runtime_mapped':0,'gameplay_verified':0,'new_playable_streets':0,'limitations':'Source replay precision and planar geometry intersection only. No independent survey, bridge/grade or safe spawn assertion.'}
(root/'validation.json').write_text(json.dumps(v,indent=2)+'\n');print(v)
