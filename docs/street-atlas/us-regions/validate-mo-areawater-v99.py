#!/usr/bin/env python3
import collections,csv,gzip,hashlib,json,math,pathlib,sys
from osgeo import ogr,gdal,osr
from pyproj import Transformer
gdal.UseExceptions()
source=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);routepath=pathlib.Path(sys.argv[3]);m=json.load((out/'manifest.json').open())
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def points(g):
 if g.GetGeometryName()=='LINEARRING':return [g.GetPoint(i)[:2] for i in range(g.GetPointCount())]
 return [p for i in range(g.GetGeometryCount()) for p in points(g.GetGeometryRef(i))]
assert sha(routepath)==m['i70']['route_evidence_sha256'];assert sha(out/'county-coverage.csv')==m['county_coverage_sha256']
t=Transformer.from_crs(4269,4326,always_xy=True)
line=ogr.Geometry(ogr.wkbLineString)
for r in json.load(routepath.open())['rows']:line.AddPoint_2D(r['lon'],r['lat'])
line.AssignSpatialReference(crs(4326));line.TransformTo(crs(26915));band=line.Buffer(1000);bb=band.Clone();bb.AssignSpatialReference(crs(26915));bb.TransformTo(crs(4269));bb=bb.GetEnvelope()
expected={(r['county'],r['source_fid'],r['hydroid']) for r in m['i70']['positive_area_overlaps']};actual=set();ids=set();allids=set();idcounty=collections.Counter();tot=collections.Counter();maxdelta=0;h={(r['county'],r['source_fid']):r for r in m['holds']}
assert len(h)==len(m['holds'])
for c in m['counties']:
 fips=c['fips'];p=source/'raw'/c['source']['filename'];index=out/c['file'];assert sha(p)==c['source']['sha256'] and sha(index)==c['index_sha256']
 d=ogr.Open('/vsizip/'+str(p.resolve()));l=d.GetLayer();rr=[json.loads(s) for s in gzip.open(index,'rt')];by={r['source_fid']:r for r in rr};assert len(by)==len(rr)==c['counts']['accepted']
 localids=set()
 for f in l:
  fid=f.GetFID();hid=f['HYDROID'];g=f.GetGeometryRef();tot['records']+=1
  if hid:allids.add(hid)
  if fid not in by:
   assert (fips,fid) in h and h[(fips,fid)]['hydroid']==hid;tot['held']+=1;continue
  r=by[fid];assert r['hydroid']==hid and r['mtfcc']==f['MTFCC'] and r['name']==f['FULLNAME'] and r['ansicode']==f['ANSICODE'] and r['source_awater_m2']==int(f['AWATER'] or 0)
  assert r['mtfcc'] in m['allowed_mtfcc'] and g.IsValid() and hashlib.sha256(bytes(g.ExportToWkb())).hexdigest()==r['source_wkb_sha256']
  vs=points(g);assert len(vs)==r['vertices'];x,y=t.transform(*zip(*vs));b=[min(x),min(y),max(x),max(y)];maxdelta=max(maxdelta,max(abs(a-b) for a,b in zip(b,r['wgs84_bbox'])));assert maxdelta<1e-7
  parts=g.GetGeometryCount() if g.GetGeometryName()=='MULTIPOLYGON' else 1;assert parts==r['polygon_parts']
  assert not r['runtime_mapped'] and not r['gameplay_verified']
  tot['accepted']+=1;tot['vertices']+=len(vs);tot['polygon_parts']+=parts;ids.add(hid);localids.add(hid)
  q=g.GetEnvelope()
  if q[0]<=bb[1] and q[1]>=bb[0] and q[2]<=bb[3] and q[3]>=bb[2]:
   q=g.Clone();q.AssignSpatialReference(crs(4269));q.TransformTo(crs(26915));inter=q.Intersection(band)
   if inter and not inter.IsEmpty() and inter.GetDimension()==2 and inter.GetArea()>0:actual.add((fips,fid,hid))
 for h2 in localids:idcounty[h2]+=1
 assert len(localids)==c['distinct_accepted_hydroids']
assert expected==actual,(len(expected),len(actual),sorted(expected-actual)[:5],sorted(actual-expected)[:5])
for k in ['records','accepted','held','vertices','polygon_parts']:assert tot[k]==m['summary'][k]
assert len(ids)==m['summary']['unique_accepted_hydroids'] and len(allids)==m['summary']['unique_source_hydroids_all'] and sum(v>1 for v in idcounty.values())==m['summary']['hydroids_shared_across_counties']
print(json.dumps(dict(pass_=True,county_archives=len(m['counties']),source_records=tot['records'],geometry_records=tot['accepted'],held=tot['held'],wkb_hashes_replayed=tot['accepted'],vertices_replayed=tot['vertices'],polygon_parts=tot['polygon_parts'],unique_hydroids=len(ids),maximum_bbox_difference_degrees=maxdelta,i70_positive_area_records=len(actual),new_playable_credit=0),indent=2))
