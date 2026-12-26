#!/usr/bin/python3
"""2025 Census generalized tract polygons; offline civic references, no runtime activation."""
import csv,gzip,hashlib,json,math,sys,zipfile,collections
from contextlib import ExitStack
from pathlib import Path
from osgeo import ogr,osr
ogr.UseExceptions();osr.UseExceptions()
root=Path(sys.argv[1]);source=root/'source';out=root/'geometry';out.mkdir(exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def srs(code):
 s=osr.SpatialReference();s.ImportFromEPSG(code);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
path=source/'cb_2025_us_tract_500k.zip';assert zipfile.ZipFile(path).testzip() is None
url='https://www2.census.gov/geo/tiger/GENZ2025/shp/'+path.name
d=ogr.Open('/vsizip/'+str(path.resolve()));l=d.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269'
tx=osr.CoordinateTransformation(srs(4269),srs(4326));mx=osr.CoordinateTransformation(srs(4326),srs(26915))
district_evidence=json.loads((source/'district-evidence.json').read_text());district=ogr.CreateGeometryFromJson(json.dumps(district_evidence['district3Geometry']));assert district.IsValid()
district.Transform(mx);district_area=district.GetArea()
seen=set();held=[];rows=[];overlap=[];counts=collections.Counter();chunks={}
with ExitStack() as stack:
 streams={}
 for f in l:
  oid=f['GEOID'];state=f['STUSPS'];assert oid.isdigit() and len(oid)==11 and oid not in seen and oid[:2]==f['STATEFP'];seen.add(oid)
  g=f.GetGeometryRef()
  if not g or g.IsEmpty() or not g.IsValid() or g.GetGeometryName() not in ['POLYGON','MULTIPOLYGON']:
   held.append(dict(id=oid,state=state,reason='invalid or empty source geometry'));continue
  g=g.Clone();g.Transform(tx);b=g.GetEnvelope();assert -180<=b[0]<=b[1]<=180 and -90<=b[2]<=b[3]<=90
  geom=json.loads(g.ExportToJson(options=['COORDINATE_PRECISION=7']))
  properties={k:f[k] for k in ('GEOID','GEOIDFQ','STATEFP','COUNTYFP','TRACTCE','STUSPS','NAMELSAD','NAMELSADCO','ALAND','AWATER')}
  item={'type':'Feature','properties':properties,'geometry':geom}
  if state not in streams:
   file=out/(state+'.geojsonl.gz');raw=stack.enter_context(file.open('wb'));streams[state]=stack.enter_context(gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0,compresslevel=5))
  streams[state].write((json.dumps(item,separators=(',',':'))+'\n').encode());counts[state]+=1
  rows.append(dict(GEOID=oid,state=state,state_fips=f['STATEFP'],county_fips=f['COUNTYFP'],tract=f['TRACTCE'],bbox='|'.join(map(str,[b[0],b[2],b[1],b[3]])),chunk='geometry/'+state+'.geojsonl.gz',status='geometry-ready, generalized statistical reference only'))
  if oid.startswith('29095'):
   m=g.Clone();m.Transform(mx)
   if m.Intersects(district):
    inter=m.Intersection(district);area=inter.GetArea()
    if area>0:overlap.append(dict(GEOID=oid,tract=f['NAMELSAD'],approx_overlap_m2=round(area,2),approx_fraction_of_district=round(area/district_area,8),approx_fraction_of_generalized_tract=round(area/m.GetArea(),8),status='reference overlap only; not legal or service boundary'))
assert len(seen)==l.GetFeatureCount()
for state,n in sorted(counts.items()):
 p=out/(state+'.geojsonl.gz');chunks[state]=dict(features=n,bytes=p.stat().st_size,sha256=sha(p))
def write_csv(p,rows):
 with p.open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(sorted(rows,key=lambda r:r['GEOID']))
write_csv(root/'inventory.csv',rows);write_csv(root/'kc-district3-tract-overlap.csv',overlap)
manifest=dict(version=1,source='US Census Bureau 2025 generalized Census tract boundaries',dataset_id=path.stem,source_url=url,source_date='2025 cartographic boundary vintage; archive index 2026-04-23',retrieved='2026-12-26',metadata='https://www.census.gov/geographies/mapping-files/2025/geo/carto-boundary-file.html',terms='https://www.census.gov/topics/research/research-transparency-public-access/open-data.html',citation='https://www.census.gov/about/policies/citation.html',sourceCRS='EPSG:4269',outputCRS='EPSG:4326 longitude,latitude',districtAnalysisCRS='EPSG:26915',scale='1:500,000',source_sha256=sha(path),source_evidence_sha256={n:sha(source/n) for n in ('index.html','terms.html','metadata.html','citation.html','district-evidence.json')},source_features=len(seen),features=len(rows),held=held,jurisdiction_coverage=dict(sorted(counts.items())),chunks=chunks,inventory_sha256=sha(root/'inventory.csv'),district_source=district_evidence['districtDataset'],district3_overlap_sha256=sha(root/'kc-district3-tract-overlap.csv'),district3_overlap_features=len(overlap),approx_district_area_m2=round(district_area,2),approx_covered_fraction=sum(r['approx_fraction_of_district'] for r in overlap),runtime_integrated=0,gameplay_verified=0,limitations='Generalized 2025 statistical reference polygons, not precise jurisdictional/legal boundaries, real-world navigation, service eligibility, individual records, demographics, or live game geometry. Positive overlap with current District 3 published geometry is approximate; small slivers may reflect generalized source accuracy. No addresses or player location.')
(root/'manifest.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
print('source',len(seen),'geometry-ready',len(rows),'held',len(held),'jurisdictions',len(counts),'MO',counts['MO'],'D3 overlap',len(overlap),'fraction',manifest['approx_covered_fraction'])
