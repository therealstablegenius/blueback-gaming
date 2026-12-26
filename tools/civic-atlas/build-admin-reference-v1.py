#!/usr/bin/python3
"""Build offline 2025 Census generalized administrative/statistical reference boundaries."""
import collections,csv,gzip,hashlib,json,sys,zipfile
from contextlib import ExitStack
from pathlib import Path
from osgeo import ogr,osr
ogr.UseExceptions();osr.UseExceptions()
root=Path(sys.argv[1]);source=root/'source';out=root/'geometry';out.mkdir(exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def srs(epsg):
 s=osr.SpatialReference();s.ImportFromEPSG(epsg);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
tx=osr.CoordinateTransformation(srs(4269),srs(4326));mx=osr.CoordinateTransformation(srs(4326),srs(26915))
evidence=json.loads((source/'district-evidence.json').read_text());district=ogr.CreateGeometryFromJson(json.dumps(evidence['district3Geometry']));assert district.IsValid();district.Transform(mx)
manifest=dict(version=1,source='US Census Bureau 2025 cartographic boundaries',source_date='2025 vintage; archive index 2026-04-23',retrieved='2026-12-26',metadata='https://www.census.gov/geographies/mapping-files/2025/geo/carto-boundary-file.html',terms='https://www.census.gov/topics/research/research-transparency-public-access/open-data.html',citation='https://www.census.gov/about/policies/citation.html',sourceCRS='EPSG:4269',outputCRS='EPSG:4326 longitude,latitude',scale='1:500,000',source_evidence_sha256={n:sha(source/n) for n in ('index.html','terms.html','metadata.html','citation.html','district-evidence.json')},layers={},district_source=evidence['districtDataset'],district_analysis_crs='EPSG:26915',runtime_integrated=0,gameplay_verified=0,limitations='Generalized thematic boundaries, not precise legal or service jurisdictions, survey, navigation, individual records, or game geometry. Layer counts are feature counts, not distinct civic resources or playable areas.')
rows=[];overlaps=[];all_seen=set()
for layer in ('county','state','division','region'):
 path=source/f'cb_2025_us_{layer}_500k.zip';assert zipfile.ZipFile(path).testzip() is None
 ds=ogr.Open('/vsizip/'+str(path.resolve()));l=ds.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269'
 held=[];counts=collections.Counter();seen=set();chunks={}
 properties=[f.GetName() for f in l.schema]
 with ExitStack() as stack:
  streams={}
  for f in l:
   oid=f['GEOID'];key=layer+':'+oid;assert oid.isdigit() and key not in all_seen;all_seen.add(key);seen.add(oid)
   state=f['STUSPS'] if 'STUSPS' in properties else 'US'
   g=f.GetGeometryRef()
   if not g or g.IsEmpty() or not g.IsValid() or g.GetGeometryName() not in ('POLYGON','MULTIPOLYGON'):
    held.append(dict(id=key,reason='invalid or empty source polygon'));continue
   g=g.Clone();g.Transform(tx);b=g.GetEnvelope()
   assert -180.00001<=b[0]<=b[1]<=180.00001 and -90<=b[2]<=b[3]<=90
   geom=json.loads(g.ExportToJson(options=['COORDINATE_PRECISION=7']))
   feature=dict(type='Feature',properties={k:f[k] for k in properties},geometry=geom)
   chunk=f'{layer}-{state}.geojsonl.gz'
   if chunk not in streams:
    raw=stack.enter_context((out/chunk).open('wb'));streams[chunk]=stack.enter_context(gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0,compresslevel=5))
   streams[chunk].write((json.dumps(feature,separators=(',',':'))+'\n').encode());counts[chunk]+=1
   rows.append(dict(id=key,layer=layer,geoid=oid,name=f['NAME'],state=state,bbox='|'.join(str(v) for v in [b[0],b[2],b[1],b[3]]),chunk='geometry/'+chunk,status='geometry-ready reference only'))
   if layer in ('county','state') and state=='MO':
    m=g.Clone();m.Transform(mx)
    if m.Intersects(district):
     area=m.Intersection(district).GetArea()
     if area>0:overlaps.append(dict(id=key,name=f['NAME'],approx_overlap_m2=round(area,2),approx_fraction_of_district=round(area/district.GetArea(),8)))
 assert len(seen)==l.GetFeatureCount()
 for chunk,n in sorted(counts.items()):
  p=out/chunk;chunks[chunk]=dict(features=n,bytes=p.stat().st_size,sha256=sha(p))
 manifest['layers'][layer]=dict(dataset_id=path.stem,source_url='https://www2.census.gov/geo/tiger/GENZ2025/shp/'+path.name,source_sha256=sha(path),source_features=len(seen),geometry_ready=sum(counts.values()),held=held,chunks=chunks)
 print(layer,len(seen),sum(counts.values()),len(held),flush=True)
def csv_write(path,items):
 with path.open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(items[0]));w.writeheader();w.writerows(sorted(items,key=lambda r:r['id']))
csv_write(root/'inventory.csv',rows);csv_write(root/'district3-overlap.csv',overlaps)
manifest.update(total_source_features=len(all_seen),total_geometry_ready=len(rows),inventory_sha256=sha(root/'inventory.csv'),district3_overlap_sha256=sha(root/'district3-overlap.csv'),district3_overlap=overlaps)
(root/'manifest.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
print('Total',len(all_seen),len(rows),'District overlaps',overlaps)
