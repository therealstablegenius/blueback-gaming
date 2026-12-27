#!/usr/bin/env python3
"""Public Census national rail *reference* geometry. Not active rail operations, road or crossing permission."""
import argparse,collections,gzip,hashlib,json,math,pathlib,zipfile
from osgeo import ogr,osr,gdal
from pyproj import Geod
gdal.UseExceptions()
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('i70',type=pathlib.Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def lines(g):
 if g.GetGeometryName()=='LINESTRING':yield g
 elif g.GetGeometryName()=='MULTILINESTRING':
  for i in range(g.GetGeometryCount()):yield g.GetGeometryRef(i)
def overlap(x,y):return x[0]<=y[1] and x[1]>=y[0] and x[2]<=y[3] and x[3]>=y[2]
def load(name,dir):
 f=a.source/f'tl_2026_us_{name}.zip'
 with zipfile.ZipFile(f) as z:assert not z.testzip()
 d=ogr.Open('/vsizip/'+str(f.resolve()));l=d.GetLayer();s=l.GetSpatialRef();assert s.GetAuthorityCode(None)=='4269';s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 return d,l,s,{'url':f'https://www2.census.gov/geo/tiger/TIGER2026/{dir}/{f.name}','filename':f.name,'sha256':digest(f),'bytes':f.stat().st_size,'source_crs':'EPSG:4269','archive_index_date':'2026-10-06','dbf_date':l.GetMetadataItem('DBF_DATE_LAST_UPDATE'),'records':l.GetFeatureCount()}
sd,sl,srs,sm=load('state','STATE');states={}
for f in sl:
 g=f.GetGeometryRef().Clone();assert g.IsValid()
 states[f['STATEFP']]={'name':f['NAME'],'abbr':f['STUSPS'],'g':g,'prep':g.CreatePreparedGeometry(),'bb':g.GetEnvelope()}
rd,rl,srs,rm=load('rails','RAILS');tx=osr.CoordinateTransformation(srs,crs(4326));geod=Geod(ellps='WGS84')
route=json.loads(a.i70.read_text());ln=ogr.Geometry(ogr.wkbLineString)
for r in route['rows']:ln.AddPoint_2D(r['lon'],r['lat'])
ln.AssignSpatialReference(crs(4326));ln.TransformTo(crs(26915));corridor=ln.Buffer(1000);mo_bbox=(-95,-89,37,40)
seen=set();holds=[];chunks=[];counts=collections.Counter();state_counts=collections.Counter();state_km=collections.Counter();state_chunks=collections.defaultdict(set);i70=[];out=None;raw=None;chunk=None
def close():
 global out,raw,chunk
 if out is not None:
  out.close();raw.close();f=a.out/chunk['filename'];chunk['sha256']=digest(f);chunk['bytes']=f.stat().st_size;chunks.append(chunk)
for f in rl:
 fid=f.GetFID();id=f['LINEARID'];g=f.GetGeometryRef();counts['source_records']+=1
 if not id or id in seen or f['MTFCC']!='R1011' or not g or g.IsEmpty() or not g.IsValid() or not list(lines(g)):
  holds.append({'source_index':fid,'linearid':id,'reason':'missing/duplicate ID, unsupported class, or invalid geometry'});continue
 # Positive line overlap; boundary-touch-only points do not confer state membership.
 bb=g.GetEnvelope();member=[]
 for sf,r in states.items():
  if not overlap(bb,r['bb']) or not r['prep'].Intersects(g):continue
  if r['prep'].Contains(g):member.append(sf);continue
  ig=g.Intersection(r['g'])
  if ig and ig.GetDimension()==1 and ig.Length()>0:member.append(sf)
 if not member:
  holds.append({'source_index':fid,'linearid':id,'reason':'no positive-length state/territory association'});continue
 geo=g.Clone();assert geo.Transform(tx)==0
 if not geo.IsValid():holds.append({'source_index':fid,'linearid':id,'reason':'invalid transformed geometry'});continue
 length=0.;vertices=0;parts=0;edge_ok=True
 for q in lines(geo):
  pts=q.GetPoints();vertices+=len(pts);parts+=1
  if len(pts)<2 or not all(len(c)==2 and all(math.isfinite(v) for v in c) and -180<=c[0]<=180 and -90<=c[1]<=90 for c in pts):edge_ok=False;break
  x,y=zip(*pts);length+=geod.line_length(x,y)
 if not edge_ok or not math.isfinite(length) or length<=0:
  holds.append({'source_index':fid,'linearid':id,'reason':'invalid or degenerate finite coordinates'});continue
 if chunk is None or fid//5000!=chunk['block']:
  close();fn=f'rail-{fid//5000:03d}.geojsonl.gz';raw=(a.out/fn).open('wb');out=gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0);chunk={'block':fid//5000,'filename':fn,'features':0,'vertices':0,'distinct_state_memberships':0}
 props={'LINEARID':id,'FULLNAME':f['FULLNAME'],'MTFCC':f['MTFCC'],'source_index':fid,'state_fips':sorted(member),'source_date':'2026-10-06','source_url':rm['url'],'length_m':round(length,3),'status':'geometry-ready-reference-only','runtime_mapped':False,'gameplay_verified':False}
 out.write((json.dumps({'type':'Feature','geometry':json.loads(geo.ExportToJson()),'properties':props},sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
 seen.add(id);counts['vertices']+=vertices;counts['line_parts']+=parts;counts['length_m']+=length;counts['state_territory_associations']+=len(member)
 chunk['features']+=1;chunk['vertices']+=vertices;chunk['distinct_state_memberships']+=len(member)
 for sf in member:state_counts[sf]+=1;state_km[sf]+=length/1000;state_chunks[sf].add(chunk['filename'])
 if '29' in member and overlap(geo.GetEnvelope(),mo_bbox):
  h=geo.Clone();h.AssignSpatialReference(crs(4326));h.TransformTo(crs(26915));inter=h.Intersection(corridor)
  if inter and inter.GetDimension()==1 and inter.Length()>0:i70.append(id)
 if len(seen)%10000==0:print('accepted',len(seen),flush=True)
close();assert len(seen)+len(holds)==rm['records']
ledger=[{'fips':sf,'name':r['name'],'abbr':r['abbr'],'state_or_dc':int(sf)<60,'associated_source_ids':state_counts[sf],'whole_source_association_length_km':round(state_km[sf],6),'chunks':sorted(state_chunks[sf])} for sf,r in sorted(states.items())]
summary={'source_records':rm['records'],'distinct_geometry_ready_rail_ids':len(seen),'held':len(holds),'line_parts':counts['line_parts'],'vertices':counts['vertices'],'national_unique_source_length_km':round(counts['length_m']/1000,6),'state_territory_associations':counts['state_territory_associations'],'states_dc_with_geometry':sum(x['state_or_dc'] and x['associated_source_ids']>0 for x in ledger),'territories_with_geometry':sum(not x['state_or_dc'] and x['associated_source_ids']>0 for x in ledger),'missouri_associated_ids':state_counts['29'],'mo_i70_1km_overlap_unique_ids':len(i70),'new_playable_streets':0,'runtime_mapped':0,'gameplay_verified':0}
m={'version':'v96','sources':{'rail':rm,'state':sm},'terms':'https://www2.census.gov/geo/tiger/TIGER2026/Documentation/','license':'US government public domain; U.S. Census Bureau 2026 TIGER/Line Shapefiles','geometry_crs':'EPSG:4326 longitude,latitude','length_method':'WGS84 geodesic centerline length; full-source associations overlap across states; do not sum state lengths nationally','state_join':'positive length overlap in source NAD83; boundary point-only excluded; full line stored once by source FID block','summary':summary,'states':ledger,'chunks':chunks,'holds':holds,'i70':{'reference_route_evidence_sha256':digest(a.i70),'route_source_sha256':route['route_sha256'],'buffer_m':1000,'overlap_source_ids':sorted(i70),'limitation':'reference overlap only, not grade-separated crossing, access, rail traffic, operations or safe spawn'},'limitations':'Public Census rail centerlines only, no current operational, facility, access, grade, active traffic, railroad-routing or gameplay claims. No street or player coordinates.'}
(a.out/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');print(summary,flush=True)
