#!/usr/bin/python3
"""Source-backed generalized civic polygons; not legal districts or current representation."""
import collections,gzip,hashlib,json,math,sys,zipfile
from pathlib import Path
from osgeo import ogr,osr,gdal
src,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
gdal.UseExceptions();ogr.UseExceptions();osr.UseExceptions()
names={'cd119':'congress-119','sldu':'state-upper','sldl':'state-lower'}
seen=set();states=collections.defaultdict(list);counts=collections.Counter();quarantine=[];datasets=[]
for code,kind in names.items():
 p=src/f'cb_2025_us_{code}_500k.zip';url=f'https://www2.census.gov/geo/tiger/GENZ2025/shp/{p.name}'
 assert p.name in (src/'index-2025.html').read_text()
 with zipfile.ZipFile(p) as z:
  assert z.testzip() is None
  members={i.filename:{'size':i.file_size,'crc32':f'{i.CRC:08x}','archiveTimestamp':str(i.date_time)} for i in z.infolist()}
 ds=ogr.Open('/vsizip/'+str(p.resolve()),0);l=ds.GetLayer();crs=l.GetSpatialRef();assert crs.GetAuthorityCode(None)=='4269';crs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 dst=osr.SpatialReference();dst.ImportFromEPSG(4326);dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tr=osr.CoordinateTransformation(crs,dst)
 n=0;ready=0
 gdal.PushErrorHandler('CPLQuietErrorHandler')
 for f in l:
  gid=f['GEOIDFQ'];st=f['STATEFP'];n+=1;counts[(st,kind)]+=1
  assert gid and gid not in seen and f['GEOID'][:2]==st;seen.add(gid)
  g=f.GetGeometryRef()
  if not g or g.IsEmpty() or not g.IsValid():quarantine.append({'id':gid,'stateFIPS':st,'type':kind,'reason':'missing/invalid source polygon'});continue
  g=g.Clone();assert g.Transform(tr)==0
  if not g.IsValid():quarantine.append({'id':gid,'stateFIPS':st,'type':kind,'reason':'invalid transformed polygon'});continue
  e=g.GetEnvelope();assert all(map(math.isfinite,e)) and -180<=e[0]<=e[1]<=180 and -90<=e[2]<=e[3]<=90
  geom=json.loads(g.ExportToJson());assert geom['type'] in ('Polygon','MultiPolygon')
  prop={k:f[k] for k in ('GEOIDFQ','GEOID','STATEFP','NAMELSAD','ALAND','AWATER')}
  prop.update({k:f[k] for k in ('LSAD','CDSESSN','LSY','STUSPS','STATE_NAME') if k in f.keys()});prop.update(sourceDataset=p.stem,districtType=kind,reference_only=True)
  states[st].append({'type':'Feature','id':gid,'properties':prop,'geometry':geom});ready+=1
 gdal.PopErrorHandler()
 assert n==l.GetFeatureCount()
 datasets.append(dict(id=p.stem,url=url,source_sha256=sha(p),source_bytes=p.stat().st_size,source_members=members,observed=n,geometry_ready=ready))
 print(kind,n,ready,flush=True)
regions=[]
for st,features in sorted(states.items()):
 features.sort(key=lambda f:f['id']);p=out/f'{st}.geojson.gz'
 with p.open('wb') as fh,gzip.GzipFile(filename='',fileobj=fh,mode='wb',mtime=0,compresslevel=5) as stream:stream.write(json.dumps({'type':'FeatureCollection','features':features},separators=(',',':'),ensure_ascii=False).encode())
 c=collections.Counter(f['properties']['districtType'] for f in features)
 regions.append(dict(stateFIPS=st,file=p.name,sha256=sha(p),bytes=p.stat().st_size,observed_by_type={k:counts[(st,k)] for k in names.values()},geometry_ready_by_type=dict(c),geometry_ready=len(features),runtime_mapped=0,gameplay_verified=0))
assert sum(r['geometry_ready'] for r in regions)+len(quarantine)==len(seen)
m=dict(version=1,source_vintage='2025',retrieved='2026-12-26',publisher='https://www.census.gov/geographies/mapping-files/2025/geo/carto-boundary-file.html',terms='https://www.census.gov/topics/research/research-transparency-public-access/open-data.html',citation='https://www.census.gov/about/policies/citation.html',publisher_sha256=sha(src/'publisher.html'),terms_sha256=sha(src/'terms.html'),index_sha256=sha(src/'index-2025.html'),source_crs='EPSG:4269',output_crs='EPSG:4326 longitude/latitude',scale='1:500,000 thematic generalization; not legal boundaries, voting eligibility, current representation, parcels or navigation geometry',datasets=datasets,regions=regions,observed=len(seen),geometry_ready=sum(r['geometry_ready'] for r in regions),quarantine=quarantine,new_civic_resources=0,new_playable_streets=0,runtime_mapped=0,gameplay_verified=0)
(out/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');print('total',m['observed'],m['geometry_ready'],len(regions),len(quarantine),flush=True)
