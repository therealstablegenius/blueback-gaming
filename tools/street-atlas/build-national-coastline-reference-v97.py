#!/usr/bin/env python3
"""Pinned Census coastline reference geometry, not navigational or runtime data."""
import argparse, collections, gzip, hashlib, json, math, pathlib, zipfile
from osgeo import ogr, osr, gdal
from pyproj import Geod
gdal.UseExceptions()
p=argparse.ArgumentParser()
p.add_argument('coast',type=pathlib.Path);p.add_argument('state',type=pathlib.Path);p.add_argument('out',type=pathlib.Path)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(path,folder):
 with zipfile.ZipFile(path) as z:assert z.testzip() is None
 ds=ogr.Open('/vsizip/'+str(path.resolve()));l=ds.GetLayer();s=l.GetSpatialRef();assert s.GetAuthorityCode(None)=='4269';s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 return ds,l,s,{'url':f'https://www2.census.gov/geo/tiger/TIGER2026/{folder}/{path.name}','filename':path.name,'sha256':sha(path),'bytes':path.stat().st_size,'source_crs':'EPSG:4269','archive_index_date':'2026-10-06','dbf_date':l.GetMetadataItem('DBF_DATE_LAST_UPDATE'),'records':l.GetFeatureCount()}
def overlaps(a,b):return a[0]<=b[1] and a[1]>=b[0] and a[2]<=b[3] and a[3]>=b[2]
sd,sl,ss,sm=load(a.state,'STATE');states={}
for f in sl:
 g=f.GetGeometryRef().Clone();assert g.IsValid()
 states[f['STATEFP']]={'name':f['NAME'],'abbr':f['STUSPS'],'g':g,'prepared':g.CreatePreparedGeometry(),'bb':g.GetEnvelope()}
cd,cl,cs,cm=load(a.coast,'COASTLINE');wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tx=osr.CoordinateTransformation(cs,wgs);geod=Geod(ellps='WGS84')
seen=set();geometry_hashes=set();holds=[];chunks=[];counts=collections.Counter();state_counts=collections.Counter();state_chunks=collections.defaultdict(set);state_length=collections.Counter();unassociated=[];out=raw=chunk=None
def close():
 global out,raw,chunk
 if out is not None:
  out.close();raw.close();f=a.out/chunk['filename'];chunk.update(sha256=sha(f),bytes=f.stat().st_size);chunks.append(chunk);out=raw=chunk=None
for f in cl:
 fid=f.GetFID();g=f.GetGeometryRef();counts['source_records']+=1
 if not g or g.IsEmpty() or not g.IsValid() or g.GetGeometryName()!='LINESTRING' or f['MTFCC']!='L4150':
  holds.append({'fid':fid,'reason':'unsupported/invalid line'});continue
 h=hashlib.sha256(bytes(g.ExportToWkb())).hexdigest()
 if h in geometry_hashes:
  holds.append({'fid':fid,'reason':'duplicate exact source geometry'});continue
 geo=g.Clone();assert geo.Transform(tx)==0
 pts=geo.GetPoints();n=len(pts)
 if n<2 or n>200000 or not all(len(c)==2 and all(math.isfinite(v) for v in c) and -180<=c[0]<=180 and -90<=c[1]<=90 for c in pts) or any(abs(x[0]-y[0])>180 for x,y in zip(pts,pts[1:])):
  holds.append({'fid':fid,'reason':'invalid, oversized or antimeridian-discontinuous source line'});continue
 x,y=zip(*pts);length=geod.line_length(x,y)
 if not math.isfinite(length) or length<=0:
  holds.append({'fid':fid,'reason':'invalid length'});continue
 members=[];bb=g.GetEnvelope()
 for sf,s in states.items():
  if not overlaps(bb,s['bb']) or not s['prepared'].Intersects(g):continue
  if s['prepared'].Contains(g):members.append(sf);continue
  inter=g.Intersection(s['g'])
  if inter and inter.GetDimension()==1 and inter.Length()>0:members.append(sf)
 if not members:unassociated.append(fid)
 if chunk is None or chunk['vertices']+n>200000:
  close();fn=f'coastline-{len(chunks):03d}.geojsonl.gz';raw=(a.out/fn).open('wb');out=gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0);chunk={'filename':fn,'features':0,'vertices':0,'state_territory_associations':0}
 props={'source_record_id':f'{cm["sha256"]}:{fid}','source_fid':fid,'source_geometry_sha256':h,'NAME':f['NAME'],'MTFCC':f['MTFCC'],'source_date':cm['dbf_date'],'source_url':cm['url'],'state_fips':sorted(members),'length_m':round(length,3),'status':'geometry-ready-reference-only','runtime_mapped':False,'gameplay_verified':False}
 out.write((json.dumps({'type':'Feature','geometry':json.loads(geo.ExportToJson()),'properties':props},sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
 seen.add(fid);geometry_hashes.add(h);counts['vertices']+=n;counts['length_m']+=length;counts['associations']+=len(members);chunk['features']+=1;chunk['vertices']+=n;chunk['state_territory_associations']+=len(members)
 for sf in members:state_counts[sf]+=1;state_length[sf]+=length;state_chunks[sf].add(chunk['filename'])
close();assert len(seen)+len(holds)==cm['records']
ledger=[{'fips':sf,'name':s['name'],'abbr':s['abbr'],'state_or_dc':int(sf)<60,'associated_source_records':state_counts[sf],'whole_source_association_length_km':round(state_length[sf]/1000,6),'chunks':sorted(state_chunks[sf])} for sf,s in sorted(states.items())]
summary={'source_records':cm['records'],'geometry_ready_reference_records':len(seen),'held':len(holds),'vertices':counts['vertices'],'national_unique_source_length_km':round(counts['length_m']/1000,6),'state_territory_associations':counts['associations'],'states_dc_with_geometry':sum(x['state_or_dc'] and x['associated_source_records']>0 for x in ledger),'territories_with_geometry':sum(not x['state_or_dc'] and x['associated_source_records']>0 for x in ledger),'unassociated_geometry_records':len(unassociated),'missouri_associated_records':state_counts['29'],'new_playable_streets':0,'runtime_mapped':0,'gameplay_verified':0}
m={'version':'v97','sources':{'coastline':cm,'state':sm},'terms':'https://www2.census.gov/geo/tiger/TIGER2026/Documentation/','license':'U.S. government public domain; U.S. Census Bureau 2026 TIGER/Line Shapefiles','geometry_crs':'EPSG:4326 longitude,latitude','identity':'pinned source archive SHA256:FID; not stable across editions; names not unique','length_method':'WGS84 geodesic line length; state association lengths nonadditive','state_join':'positive line overlap in source NAD83; boundary touch points excluded; unmatched lines retained explicitly without state assignment','summary':summary,'states':ledger,'chunks':chunks,'holds':holds,'unassociated_fids':unassociated,'limitations':'Census coastline reference lines, not hydrographic survey, tidal datum, topology, elevation, safe navigation or gameplay. No inferred state membership, road identity or player location.'}
(a.out/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');print(summary,flush=True)
