#!/usr/bin/env python3
"""Independent raw replay of every source record, coordinate extent, length and I-70 reference overlap."""
import collections as C,csv,gzip,hashlib,json,math,pathlib as P,sys,zipfile
from osgeo import ogr,osr,gdal
from pyproj import Transformer,Geod
gdal.UseExceptions()
source,out,route=map(P.Path,sys.argv[1:]);m=json.load((out/'manifest.json').open())
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def vertices(g):
 if g.GetGeometryName()=='LINESTRING':return [[g.GetPoint(i)[:2] for i in range(g.GetPointCount())]]
 return [p for i in range(g.GetGeometryCount()) for p in vertices(g.GetGeometryRef(i))]
assert sha(route)==m['i70']['route_evidence_sha256'];assert sha(out/'county-coverage.csv')==m['county_coverage_sha256']
tx=Transformer.from_crs(4269,4326,always_xy=True);geod=Geod(ellps='WGS84')
line=ogr.Geometry(ogr.wkbLineString)
for r in json.load(route.open())['rows']:line.AddPoint_2D(r['lon'],r['lat'])
line.AssignSpatialReference(crs(4326));line.TransformTo(crs(26915));band=line.Buffer(1000);bb=band.Clone();bb.AssignSpatialReference(crs(26915));bb.TransformTo(crs(4269));bb=bb.GetEnvelope()
expected={(r['county'],r['source_fid'],r['linearid']) for r in m['i70']['positive_length_overlaps']};actual=set()
ids=set();allids=set();per=C.Counter();count=C.Counter();classes=C.Counter();flags=C.Counter();max_delta=0;max_len=0
held={(r['county'],r['source_fid']):r for r in m['holds']};assert len(held)==len(m['holds'])
assert len(m['counties'])==115 and len({c['fips'] for c in m['counties']})==115
for c in m['counties']:
 fips=c['fips'];p=source/'raw'/c['source']['filename'];index=out/c['file']
 assert sha(p)==c['source']['sha256'] and sha(index)==c['index_sha256']
 with zipfile.ZipFile(p) as z:assert z.testzip() is None
 d=ogr.Open('/vsizip/'+str(p.resolve()));l=d.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269'
 rs=[json.loads(s) for s in gzip.open(index,'rt')];by={r['source_fid']:r for r in rs};assert len(by)==len(rs)==c['counts']['accepted']
 local=C.Counter();localids=set()
 for f in l:
  fid=f.GetFID();h=f['LINEARID'];g=f.GetGeometryRef();local['records']+=1
  if h:allids.add(h)
  classes[f['MTFCC']]+=1;flags[f['ARTPATH']]+=1
  if fid not in by:
   a=held[(fips,fid)];assert a['linearid']==h and a['mtfcc']==f['MTFCC'] and a['artpath']==f['ARTPATH']
   reason=a['reason']
   if reason=='unselected class or unknown artificial-path flag':assert f['MTFCC'] not in m['allowed_mtfcc'] or f['ARTPATH'] not in m['allowed_artpath']
   elif reason=='missing LINEARID':assert not h
   elif reason=='invalid source geometry':assert not g or g.IsEmpty() or g.GetGeometryName() not in {'LINESTRING','MULTILINESTRING'} or not g.IsValid()
   elif reason=='invalid transformed geometry or zero length':
    raw=vertices(g);v=[p for part in raw for p in part];x,y=tx.transform(*zip(*v));assert not all(math.isfinite(a) for a in x+y) or not (-180<=min(x)<=max(x)<=180 and -90<=min(y)<=max(y)<=90) or all(geod.line_length(*zip(*part))<=0 for part in raw)
   else:raise AssertionError(reason)
   local['held']+=1;continue
  r=by[fid];assert r['linearid']==h and r['mtfcc']==f['MTFCC'] and r['name']==f['FULLNAME'] and r['ansicode']==f['ANSICODE'] and r['artpath']==f['ARTPATH']
  assert r['mtfcc'] in m['allowed_mtfcc'] and r['artpath'] in m['allowed_artpath'] and g.IsValid() and hashlib.sha256(bytes(g.ExportToWkb())).hexdigest()==r['source_wkb_sha256']
  raw=vertices(g);n=sum(map(len,raw));assert n==r['vertices'] and len(raw)==r['line_parts']
  xs=[];ys=[];distance=0.0
  for part in raw:
   x,y=tx.transform(*zip(*part));xs.extend(x);ys.extend(y)
   if len(x)>1:distance+=sum(geod.inv(x[:-1],y[:-1],x[1:],y[1:])[2])
  bbox=[min(xs),min(ys),max(xs),max(ys)];max_delta=max(max_delta,max(abs(a-b) for a,b in zip(bbox,r['wgs84_bbox'])))
  max_len=max(max_len,abs(round(distance*1000)-r['source_length_mm']));assert max_delta<1e-7 and max_len<=1
  assert not r['runtime_mapped'] and not r['gameplay_verified']
  local['accepted']+=1;local['vertices']+=n;local['parts']+=len(raw);local['length_mm']+=r['source_length_mm'];ids.add(h);localids.add(h)
  q=g.GetEnvelope()
  if q[0]<=bb[1] and q[1]>=bb[0] and q[2]<=bb[3] and q[3]>=bb[2]:
   q=g.Clone();q.AssignSpatialReference(crs(4269));q.TransformTo(crs(26915));inter=q.Intersection(band)
   if inter and not inter.IsEmpty() and inter.GetDimension()==1 and inter.Length()>0:actual.add((fips,fid,h))
 for k in ['records','accepted','held','vertices','parts','length_mm']:assert local[k]==c['counts'].get(k,0),(fips,k)
 assert len(localids)==c['distinct_accepted_linearids'];count.update(local)
 for h in localids:per[h]+=1
assert actual==expected,(len(actual),len(expected),sorted(actual-expected)[:5],sorted(expected-actual)[:5])
for k in ['records','accepted','held','vertices','parts','length_mm']:assert count[k]==m['summary'][k]
assert len(ids)==m['summary']['unique_accepted_linearids'] and len(allids)==m['summary']['unique_source_linearids_all'] and sum(v>1 for v in per.values())==m['summary']['linearids_shared_across_counties']
assert dict(classes)==m['source_class_counts'] and dict(flags)==m['source_artificial_path_flags']
print(json.dumps(dict(pass_=True,county_archives=115,source_records=count['records'],indexed_geometry_records=count['accepted'],held=count['held'],wkb_hashes_replayed=count['accepted'],vertices_replayed=count['vertices'],line_parts=count['parts'],unique_linearids=len(ids),association_length_km=count['length_mm']/1e6,max_bbox_delta_deg=max_delta,max_length_delta_mm=max_len,i70_positive_length_records=len(actual),new_playable_credit=0),indent=2))
