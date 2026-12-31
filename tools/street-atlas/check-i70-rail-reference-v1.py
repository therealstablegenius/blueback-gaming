#!/usr/bin/python3
"""Recompute public rail source intersections independently. No operational detail."""
import gzip,hashlib,json,sys,zipfile,collections,re
from pathlib import Path
from osgeo import ogr,osr
src,boundary,route,out=map(Path,sys.argv[1:]);g=json.load((out/'gate.json').open())
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def ref(e):
 r=osr.SpatialReference();r.ImportFromEPSG(e);r.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return r
def project(geom,tx):
 r=geom.Clone();assert r.Transform(tx)==0;return r
def line(coords):
 l=ogr.Geometry(ogr.wkbLineString)
 for a,b in coords:l.AddPoint_2D(a,b)
 return l
def parts(g):
 if not g or g.IsEmpty():return []
 if g.GetGeometryName()=='LINESTRING':return [g.Clone()] if g.Length()>0 else []
 if g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION'):return [x for j in range(g.GetGeometryCount()) for x in parts(g.GetGeometryRef(j))]
 return []
def key(c):
 a=tuple(map(tuple,c));return min(a,a[::-1])
ogr.UseExceptions();osr.UseExceptions();w,n,m=map(ref,(4326,4269,26915));w2m=osr.CoordinateTransformation(w,m);n2m=osr.CoordinateTransformation(n,m);m2w=osr.CoordinateTransformation(m,w)
raw=src/'tl_2026_us_rails.zip';assert sha(raw)==g['source_sha256'] and sha(src/'index.html')==g['index_sha256'] and sha(route)==g['route_sha256'] and sha(boundary)==g['county_boundary_sha256']
with zipfile.ZipFile(raw) as z:assert z.testzip() is None
# Read canonical pinned route data independently.
s=route.read_text();body=s.split('export const I70_ROUTE = Object.freeze([',1)[1].split(']);',1)[0];coords=[[float(lon),float(lat)] for _,lon,lat in re.findall(r'\[\s*([\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]',body)]
assert len(coords)==1002
scope=project(line(coords),w2m).Buffer(g['buffer_m']);fps={x['county_fips'] for x in g['chunks']}
ds=ogr.Open('/vsizip/'+str(boundary.resolve()));bounds={f['GEOID']:project(f.GetGeometryRef(),n2m).Intersection(scope) for f in ds.GetLayer() if f['GEOID'] in fps};assert set(bounds)==fps
ds=ogr.Open('/vsizip/'+str(raw.resolve()));l=ds.GetLayer();national=set();sources={};expected={};held_count=0
for f in l:
 id=f['LINEARID'];assert id not in national and f['MTFCC']=='R1011';national.add(id)
 rawline=project(f.GetGeometryRef(),n2m)
 if not rawline.Intersects(scope):continue
 sources[id]=rawline
 for fp,b in sorted(bounds.items()):
  for p in parts(rawline.Intersection(scope).Intersection(b)):
   xy=[[round(x,7),round(y,7)] for x,y in project(p,m2w).GetPoints()]
   if len(set(map(tuple,xy)))<2:held_count+=1;continue
   k=(id,key(xy));expected.setdefault(k,(fp,p.Length()))
assert len(national)==g['national_source_records'] and held_count==len(g['held'])
found=set();ids=set();maxoff=0.;maxlen=0.;total=0.
for c in g['chunks']:
 p=out/c['file'];assert sha(p)==c['sha256'];obj=json.load(gzip.open(p,'rt'));assert len(obj['features'])==c['line_parts']
 for f in obj['features']:
  q=f['properties'];id=q['LINEARID'];xy=f['geometry']['coordinates'];k=(id,key(xy));assert k in expected and k not in found
  found.add(k);ids.add(id);fp,L=expected[k];assert fp==q['county_fips']==c['county_fips'] and q['reference_only'] and abs(L-q['length_m'])<.00051
  shape=project(line(xy),w2m);maxlen=max(maxlen,abs(shape.Length()-L));total+=L
  for x,y in shape.GetPoints():
   a=ogr.Geometry(ogr.wkbPoint);a.AddPoint_2D(x,y);maxoff=max(maxoff,sources[id].Distance(a))
assert found==set(expected) and len(ids)==g['distinct_corridor_source_ids'] and len(found)==g['line_parts']
assert maxoff<.025 and maxlen<.05 and abs(total/1000-g['source_association_length_km'])<.000001
v=dict(passed=True,national_source_records=len(national),corridor_source_ids=len(ids),line_parts=len(found),held_degenerate_parts=held_count,max_projected_source_vertex_offset_m=round(maxoff,8),max_projected_length_error_m=round(maxlen,8),all_source_clips_recomputed=True,runtime_mapped=0,gameplay_verified=0,new_playable_identities=0)
(out/'validation.json').write_text(json.dumps(v,indent=2)+'\n');print(v)
