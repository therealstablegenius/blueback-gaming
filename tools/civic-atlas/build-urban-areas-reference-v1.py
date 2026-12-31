#!/usr/bin/python3
"""Corrected 2020 Census urban-area polygons, generalized reference only."""
import csv,gzip,hashlib,json,re,sys,zipfile,collections,math
from pathlib import Path
from osgeo import ogr,osr,gdal
root=Path(sys.argv[1]);src=root/'source';out=root/'geometry';out.mkdir(exist_ok=True)
gdal.UseExceptions();ogr.UseExceptions();osr.UseExceptions()
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
url='https://www2.census.gov/geo/tiger/GENZ2020/shp/'
state=src/'cb_2020_us_state_500k.zip';urban=src/'cb_2020_us_ua20_corrected_500k.zip'
for p in (state,urban):assert zipfile.ZipFile(p).testzip() is None
ds=ogr.Open('/vsizip/'+str(state.resolve()));l=ds.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269'
states={f['STUSPS']:(f['STATEFP'],f.GetGeometryRef().Clone()) for f in l};assert len(states)==56
nad=osr.SpatialReference();nad.ImportFromEPSG(4269);nad.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(nad,wgs)
d=ogr.Open('/vsizip/'+str(urban.resolve()));l=d.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269';expected=l.GetFeatureCount();assert expected==2644
records=[];seen=set();held=[];flags=[];coverage=collections.Counter()
path=out/'urban-areas.geojsonl.gz'
with path.open('wb') as raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0,compresslevel=6) as stream:
 for f in l:
  oid=f['UACE20'];assert oid and oid not in seen;seen.add(oid);g=f.GetGeometryRef().Clone();name=f['NAME20']
  if not g.IsValid() or g.IsEmpty() or g.GetGeometryName() not in ('POLYGON','MULTIPOLYGON'):held.append(dict(id=oid,name=name,reason='invalid or empty source geometry'));continue
  match=re.search(r',\s*([A-Z]{2}(?:-{1,2}[A-Z]{2})*)$',name);declared=re.split(r'-+',match.group(1)) if match else []
  if not declared or any(s not in states for s in declared):flags.append(dict(id=oid,name=name,flag='source name has unresolved state suffix',declared=declared));declared=[]
  positive=[]
  for s in declared:
   poly=states[s][1]
   if g.Intersects(poly):
    inter=g.Intersection(poly)
    if not inter.IsEmpty() and inter.GetArea()>0:positive.append(s)
  if set(positive)!=set(declared):flags.append(dict(id=oid,name=name,flag='declared state not corroborated by generalized shape overlap',declared=declared,verified=positive))
  g.Transform(tx);assert g.IsValid() and not g.IsEmpty();b=g.GetEnvelope();assert all(math.isfinite(n) for n in b) and -180<=b[0]<=b[1]<=180 and -90<=b[2]<=b[3]<=90
  props={k:v for k,v in f.items().items() if v is not None};props.update(dataset=urban.stem,source_url=url+urban.name,source_date='Corrected 2020 delineation for 2022 and later data years',reference_only=True,source_name_state_codes=declared,state_overlap_confirmed=positive)
  stream.write((json.dumps(dict(type='Feature',properties=props,geometry=json.loads(g.ExportToJson())),separators=(',',':'),sort_keys=True)+'\n').encode())
  records.append(dict(UACE20=oid,NAME20=name,source_url=url+urban.name,state_codes='|'.join(positive),state_fips='|'.join(states[s][0] for s in positive),bbox='|'.join(map(str,[b[0],b[2],b[1],b[3]])),status='geometry-ready, statistical reference only'))
  coverage.update(positive)
with (root/'inventory.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(records[0]));w.writeheader();w.writerows(sorted(records,key=lambda r:r['UACE20']))
manifest=dict(version=1,source='US Census Bureau Corrected 2020 Urban Areas 1:500,000',dataset_id=urban.stem,metadata='https://www.census.gov/geographies/mapping-files/2020/geo/carto-boundary-file.html',terms='https://www.census.gov/topics/research/research-transparency-public-access/open-data.html',citation='https://www.census.gov/about/policies/citation.html',retrieved='2026-12-26',sourceCRS='EPSG:4269',outputCRS='EPSG:4326 longitude latitude',scale='1:500,000',source_url=url+urban.name,source_sha256=sha(urban),state_source_url=url+state.name,state_source_sha256=sha(state),expected_count=expected,feature_count=len(records),held=held,quality_flags=flags,state_coverage=dict(coverage),inventory_sha256=sha(root/'inventory.csv'),geometry_sha256=sha(path),runtime_integrated=0,gameplay_verified=0,limitations='Generalized statistical urban footprint, corrected 2020 vintage for 2022 onward reference, not legal boundaries or parcels, live urban conditions, service availability, street/route geometry, or game boundaries. State associations corroborate declared name codes, not precise jurisdiction. No player or private information.')
if (root/'source-review.json').exists():manifest.update(json.loads((root/'source-review.json').read_text()))
(root/'manifest.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
print('features',len(records),'held',len(held),'quality flags',len(flags),'state codes',len(coverage),'MO',coverage['MO'],'KC',[r for r in records if 'Kansas City' in r['NAME20']]);print('flags',flags[:10])
