#!/usr/bin/python3
"""Generalized Census county subdivisions for offline civic context only."""
import collections,gzip,hashlib,json,math,sys,zipfile
from pathlib import Path
from osgeo import ogr,osr,gdal
src,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
p=src/'cb_2025_us_cousub_500k.zip';assert p.name in (src/'index.html').read_text()
with zipfile.ZipFile(p) as z:
 assert z.testzip() is None
 members={x.filename:{'crc32':f'{x.CRC:08x}','bytes':x.file_size} for x in z.infolist()}
gdal.UseExceptions();ogr.UseExceptions();osr.UseExceptions()
d=ogr.Open('/vsizip/'+str(p.resolve()));l=d.GetLayer();fr=l.GetSpatialRef();assert fr.GetAuthorityCode(None)=='4269';fr.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
to=osr.SpatialReference();to.ImportFromEPSG(4326);to.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(fr,to)
seen=set();states=collections.Counter();ready=collections.Counter();holds=[];handles={}
gdal.PushErrorHandler('CPLQuietErrorHandler')
try:
 for f in l:
  gid=f['GEOIDFQ'];st=f['STATEFP'];assert gid not in seen and f['GEOID'][:2]==st and f['GEOID'][2:5]==f['COUNTYFP'];seen.add(gid);states[st]+=1
  g=f.GetGeometryRef()
  if not g or g.IsEmpty() or not g.IsValid():holds.append(dict(id=gid,state=st,reason='invalid source polygon'));continue
  g=g.Clone();assert g.Transform(tx)==0
  if not g.IsValid():holds.append(dict(id=gid,state=st,reason='invalid transformed polygon'));continue
  x,X,y,Y=g.GetEnvelope();assert all(map(math.isfinite,(x,X,y,Y))) and -180<=x<=X<=180 and -90<=y<=Y<=90
  geo=json.loads(g.ExportToJson());assert geo['type'] in ('Polygon','MultiPolygon')
  prop={k:f[k] for k in ('GEOIDFQ','GEOID','STATEFP','COUNTYFP','COUSUBFP','NAMELSAD','NAMELSADCO','STUSPS','STATE_NAME','LSAD','ALAND','AWATER')}
  prop.update(source_dataset=p.stem,reference_only=True)
  if st not in handles:
   raw=(out/f'{st}.geojsonl.gz').open('wb');handles[st]=(raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0,compresslevel=5))
  handles[st][1].write((json.dumps({'type':'Feature','id':gid,'properties':prop,'geometry':geo},ensure_ascii=False,separators=(',',':'))+'\n').encode());ready[st]+=1
finally:
 for raw,stream in handles.values():stream.close();raw.close()
 gdal.PopErrorHandler()
assert len(seen)==l.GetFeatureCount()==36360 and sum(ready.values())+len(holds)==len(seen)
manifest=dict(version=1,source_vintage='2025',archive_index_date='2026-04-23',retrieved='2026-12-26',dataset=p.stem,source_url='https://www2.census.gov/geo/tiger/GENZ2025/shp/'+p.name,source_sha256=sha(p),source_bytes=p.stat().st_size,source_members=members,publisher='https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html',publisher_sha256=sha(src/'publisher.html'),index_sha256=sha(src/'index.html'),terms='https://www.census.gov/topics/research/research-transparency-public-access/open-data.html',terms_sha256=sha(src/'terms.html'),source_crs='EPSG:4269',output_crs='EPSG:4326 longitude,latitude',scale='1:500,000 generalized, statistical and administrative units mixed; not legal boundaries, service areas or road routing',observed=len(seen),geometry_ready=sum(ready.values()),quarantine=holds,regions=[dict(state_fips=s,observed=states[s],geometry_ready=ready[s],file=f'{s}.geojsonl.gz',sha256=sha(out/f'{s}.geojsonl.gz'),runtime_mapped=0,gameplay_verified=0) for s in sorted(states) if ready[s]],new_civic_resources=0,new_playable_streets=0,runtime_mapped=0,gameplay_verified=0)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(manifest['observed'],manifest['geometry_ready'],len(manifest['regions']),len(holds))
