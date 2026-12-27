#!/usr/bin/env python3
"""Build a county-chunk source index; no runtime map, water simulation or street credit."""
import collections as C,csv,gzip,hashlib,json,math,pathlib as P,sys,zipfile
from osgeo import ogr,osr,gdal
from pyproj import Geod
gdal.UseExceptions()
source,out,route=map(P.Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def parts(g):return [g] if g.GetGeometryName()=='LINESTRING' else [g.GetGeometryRef(i) for i in range(g.GetGeometryCount())]
def pts(g):return [[g.GetPoint(i)[:2] for i in range(g.GetPointCount())] for g in parts(g)]
def touches(a,b):return a[0]<=b[1] and a[1]>=b[0] and a[2]<=b[3] and a[3]>=b[2]
line=ogr.Geometry(ogr.wkbLineString)
for r in json.load(route.open())['rows']:line.AddPoint_2D(r['lon'],r['lat'])
line.AssignSpatialReference(crs(4326));line.TransformTo(crs(26915));band=line.Buffer(1000);bb=band.Clone();bb.AssignSpatialReference(crs(26915));bb.TransformTo(crs(4326));bb=bb.GetEnvelope()
geo=Geod(ellps='WGS84');fetch=json.load((source/'fetch.json').open());assert len(fetch)==115 and len({r['fips'] for r in fetch})==115
allowed={'H3010','H3020'};flags={'N','C','U'};allids=set();ids=set();idcounty=C.Counter();classes=C.Counter();art=C.Counter();tot=C.Counter();county=[];holds=[];hits=[]
for s in sorted(fetch,key=lambda r:r['fips']):
 p=source/'raw'/s['filename'];assert s['status']=='zip-ok' and sha(p)==s['sha256']
 with zipfile.ZipFile(p) as z:assert z.testzip() is None
 d=ogr.Open('/vsizip/'+str(p.resolve()));l=d.GetLayer();r=l.GetSpatialRef();assert r.GetAuthorityCode(None)=='4269';r.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(r,crs(4326))
 c=C.Counter();localids=set();clc=C.Counter();afc=C.Counter();idx=out/(s['fips']+'.jsonl.gz')
 with idx.open('wb') as raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0) as z:
  for f in l:
   fid=f.GetFID();h=f['LINEARID'];cl=f['MTFCC'];a=f['ARTPATH'];g=f.GetGeometryRef();c['records']+=1;clc[cl]+=1;afc[a]+=1;classes[cl]+=1;art[a]+=1
   if h:allids.add(h)
   reason=None
   if cl not in allowed or a not in flags:reason='unselected class or unknown artificial-path flag'
   elif not h:reason='missing LINEARID'
   elif not g or g.IsEmpty() or g.GetGeometryName() not in {'LINESTRING','MULTILINESTRING'} or not g.IsValid():reason='invalid source geometry'
   if not reason:
    w=g.Clone();assert w.Transform(tx)==0
    cs=pts(w);b=w.GetEnvelope();length=sum(geo.line_length(*zip(*q)) for q in cs if len(q)>=2)
    if not w.IsValid() or not all(math.isfinite(v) for v in b) or not (-180<=b[0]<=b[1]<=180 and -90<=b[2]<=b[3]<=90) or not math.isfinite(length) or length<=0:reason='invalid transformed geometry or zero length'
   if reason:
    c['held']+=1;holds.append(dict(county=s['fips'],source_fid=fid,linearid=h,mtfcc=cl,artpath=a,reason=reason));continue
   n=sum(map(len,cs));c['accepted']+=1;c['vertices']+=n;c['parts']+=len(cs);c['length_mm']+=round(length*1000);localids.add(h);ids.add(h)
   row=dict(linearid=h,source_fid=fid,mtfcc=cl,name=f['FULLNAME'],ansicode=f['ANSICODE'],artpath=a,wgs84_bbox=[b[0],b[2],b[1],b[3]],vertices=n,line_parts=len(cs),source_length_mm=round(length*1000),source_wkb_sha256=hashlib.sha256(bytes(g.ExportToWkb())).hexdigest(),status='source-geometry-reference-only',runtime_mapped=False,gameplay_verified=False)
   z.write((json.dumps(row,separators=(',',':'),sort_keys=True)+'\n').encode())
   if touches(b,bb):
    q=w.Clone();q.AssignSpatialReference(crs(4326));q.TransformTo(crs(26915))
    if q.Intersects(band):
     i=q.Intersection(band)
     if i and i.GetDimension()==1 and i.Length()>0:hits.append(dict(county=s['fips'],source_fid=fid,linearid=h,mtfcc=cl,artpath=a))
 assert c['records']==l.GetFeatureCount()==c['accepted']+c['held']
 for h in localids:idcounty[h]+=1
 county.append(dict(fips=s['fips'],source=s,source_crs='EPSG:4269',counts=dict(c),classes=dict(clc),artificial_path_flags=dict(afc),distinct_accepted_linearids=len(localids),file=idx.name,index_sha256=sha(idx),index_bytes=idx.stat().st_size))
 tot.update(c);print(s['fips'],c['records'],c['accepted'],c['held'],flush=True)
with (out/'county-coverage.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['county_fips','records','accepted','held','distinct_linearids','vertices','parts','length_mm','new_playable_streets','runtime_mapped','gameplay_verified'])
 for r in county:
  c=r['counts'];w.writerow([r['fips'],c.get('records',0),c.get('accepted',0),c.get('held',0),r['distinct_accepted_linearids'],c.get('vertices',0),c.get('parts',0),c.get('length_mm',0),0,0,0])
summary=dict(tot,county_archives=len(county),unique_source_linearids_all=len(allids),unique_accepted_linearids=len(ids),linearids_shared_across_counties=sum(v>1 for v in idcounty.values()),i70_band_geometry_records=len(hits),i70_band_distinct_linearids=len({x['linearid'] for x in hits}),new_playable_streets=0,runtime_mapped=0,gameplay_verified=0)
m=dict(version=100,source='US Census TIGER/Line 2026 LINEARWATER',source_url='https://www2.census.gov/geo/tiger/TIGER2026/LINEARWATER/',release_date='2026-10-14',terms='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf',schema='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_F-S.pdf',source_geometry_crs='EPSG:4269',reference_bbox_crs='EPSG:4326',geometry_storage='Original raw county ZIPs and deterministic per-county gzip source index; no runtime surface or water simulation.',allowed_mtfcc=sorted(allowed),allowed_artpath=sorted(flags),source_class_counts=dict(classes),source_artificial_path_flags=dict(art),summary=summary,counties=county,holds=holds,i70=dict(route_evidence_sha256=sha(route),projection='EPSG:26915',buffer_m=1000,positive_length_overlaps=hits,limit='Planar reference overlap only; NOT bridge, grade, flood, water depth or driving safety.'),county_coverage_sha256=sha(out/'county-coverage.csv'))
(out/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');print(summary,flush=True)
