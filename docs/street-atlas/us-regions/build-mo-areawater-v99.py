#!/usr/bin/env python3
"""Missouri area hydrography source-geometry index, never a playable road or access/terrain claim."""
import collections,csv,gzip,hashlib,json,math,pathlib,sys,zipfile
from osgeo import ogr,osr,gdal
gdal.UseExceptions()
source=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);routepath=pathlib.Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def bounds_touch(a,b):return a[0]<=b[1] and a[1]>=b[0] and a[2]<=b[3] and a[3]>=b[2]
def vertices(g):
 if g.GetGeometryName()=='LINEARRING':return g.GetPointCount()
 return sum(vertices(g.GetGeometryRef(i)) for i in range(g.GetGeometryCount()))
def area_overlap(g,h):
 if not g.Intersects(h):return False
 i=g.Intersection(h);return i and i.GetDimension()==2 and i.GetArea()>0
route=json.load(routepath.open());line=ogr.Geometry(ogr.wkbLineString)
for r in route['rows']:line.AddPoint_2D(r['lon'],r['lat'])
line.AssignSpatialReference(crs(4326));line.TransformTo(crs(26915));band=line.Buffer(1000)
band_geo=band.Clone();band_geo.AssignSpatialReference(crs(26915));band_geo.TransformTo(crs(4326));band_bbox=band_geo.GetEnvelope()
fetch=json.load((source/'fetch.json').open());assert len(fetch)==115
allowed={'H2030','H2040','H2051','H3010','H3020'}
allids=set();acceptedids=set();idcounty=collections.Counter();classes=collections.Counter();total=collections.Counter();county=[];i70=[];holds=[]
for s in sorted(fetch,key=lambda r:r['fips']):
 p=source/'raw'/s['filename'];assert s['status']=='zip-ok' and sha(p)==s['sha256']
 with zipfile.ZipFile(p) as z:assert z.testzip() is None
 d=ogr.Open('/vsizip/'+str(p.resolve()));l=d.GetLayer();r=l.GetSpatialRef();assert r.GetAuthorityCode(None)=='4269';r.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(r,crs(4326))
 c=collections.Counter();ids=set();localclasses=collections.Counter();idx=out/(s['fips']+'.jsonl.gz')
 with idx.open('wb') as raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0) as z:
  for f in l:
   fid=f.GetFID();h=f['HYDROID'];cl=f['MTFCC'];g=f.GetGeometryRef();c['records']+=1;localclasses[cl]+=1;classes[cl]+=1
   if h:allids.add(h)
   reason=None
   if cl not in allowed:reason='excluded class: treatment pond or nonselected class'
   elif not h:reason='missing HYDROID'
   elif not g or g.IsEmpty() or g.GetGeometryName() not in {'POLYGON','MULTIPOLYGON'} or not g.IsValid():reason='invalid/empty/nonpolygon source geometry'
   if reason:
    c['held']+=1;holds.append(dict(county=s['fips'],source_fid=fid,hydroid=h,mtfcc=cl,reason=reason));continue
   w=g.Clone();assert w.Transform(tx)==0
   if not w.IsValid():c['held']+=1;holds.append(dict(county=s['fips'],source_fid=fid,hydroid=h,mtfcc=cl,reason='invalid transformed polygon'));continue
   b=w.GetEnvelope();assert all(math.isfinite(a) for a in b) and -180<=b[0]<=b[1]<=180 and -90<=b[2]<=b[3]<=90
   n=vertices(w);parts=w.GetGeometryCount() if w.GetGeometryName()=='MULTIPOLYGON' else 1
   c['accepted']+=1;c['vertices']+=n;c['polygon_parts']+=parts;ids.add(h);acceptedids.add(h);c['raw_water_area_m2']+=int(f['AWATER'] or 0)
   row=dict(hydroid=h,source_fid=fid,mtfcc=cl,name=f['FULLNAME'],ansicode=f['ANSICODE'],source_awater_m2=int(f['AWATER'] or 0),wgs84_bbox=[b[0],b[2],b[1],b[3]],vertices=n,polygon_parts=parts,source_wkb_sha256=hashlib.sha256(bytes(g.ExportToWkb())).hexdigest(),status='source-geometry-reference-only',runtime_mapped=False,gameplay_verified=False)
   z.write((json.dumps(row,separators=(',',':'),sort_keys=True)+'\n').encode())
   if bounds_touch(b,band_bbox):
    q=w.Clone();q.AssignSpatialReference(crs(4326));q.TransformTo(crs(26915))
    if area_overlap(q,band):i70.append(dict(county=s['fips'],hydroid=h,source_fid=fid,mtfcc=cl,name=f['FULLNAME']))
 assert c['records']==l.GetFeatureCount()==c['accepted']+c['held']
 for h in ids:idcounty[h]+=1
 county.append(dict(fips=s['fips'],source=s,source_crs='EPSG:4269',counts=dict(c),classes=dict(localclasses),distinct_accepted_hydroids=len(ids),file=idx.name,index_sha256=sha(idx),index_bytes=idx.stat().st_size))
 total.update(c);print(s['fips'],c['records'],c['accepted'],c['held'],flush=True)
with (out/'county-coverage.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['county_fips','source_records','accepted_geometry_records','held','distinct_hydroids_in_county','vertices','polygon_parts','new_playable_street_ids','runtime_mapped','gameplay_verified'])
 for r in county:
  c=r['counts'];w.writerow([r['fips'],c.get('records',0),c.get('accepted',0),c.get('held',0),r['distinct_accepted_hydroids'],c.get('vertices',0),c.get('polygon_parts',0),0,0,0])
meta=dict(version=99,source='US Census TIGER/Line 2026 AREAWATER',source_url='https://www2.census.gov/geo/tiger/TIGER2026/AREAWATER/',release_date='2026-10-14',terms='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf',schema='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_F-S.pdf',source_geometry_crs='EPSG:4269',reference_bbox_crs='EPSG:4326',geometry_storage='Original county shapefile ZIPs preserve full source geometry; gzip record index binds each geometry to source FID and exact WKB hash. No runtime terrain/tessellation/water physics.',allowed_mtfcc=sorted(allowed),source_class_counts=dict(classes),summary=dict(total,county_archives=len(county),unique_source_hydroids_all=len(allids),unique_accepted_hydroids=len(acceptedids),hydroids_shared_across_counties=sum(v>1 for v in idcounty.values()),i70_band_geometry_records=len(i70),i70_band_distinct_hydroids=len({r['hydroid'] for r in i70}),new_playable_street_ids=0,runtime_mapped=0,gameplay_verified=0),counties=county,holds=holds,i70=dict(route_evidence_sha256=sha(routepath),projection='EPSG:26915',buffer_m=1000,positive_area_overlaps=i70,limit='Public reference polygon overlap; NOT bridge/flood/route safety or playable water.'),county_coverage_sha256=sha(out/'county-coverage.csv'))
(out/'manifest.json').write_text(json.dumps(meta,indent=2)+'\n');print(meta['summary'],flush=True)
