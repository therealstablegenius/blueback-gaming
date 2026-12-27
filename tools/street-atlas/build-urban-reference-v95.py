#!/usr/bin/env python3
"""Build opt-in Census statistical urban-area polygons; no runtime or street credit."""
import argparse, collections, gzip, hashlib, json, math, pathlib, zipfile
from osgeo import ogr, osr, gdal
gdal.UseExceptions()
p=argparse.ArgumentParser()
p.add_argument('source',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('i70',type=pathlib.Path)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def coords(v):
 if isinstance(v[0],(float,int)):yield v
 else:
  for q in v:yield from coords(q)
def valid(g):return g is not None and not g.IsEmpty() and g.GetGeometryName() in ('POLYGON','MULTIPOLYGON') and bool(g.IsValid())
def overlaps(a,b):return a[0]<=b[1] and a[1]>=b[0] and a[2]<=b[3] and a[3]>=b[2]
sources={}
def load(name,folder):
 path=a.source/f'tl_2026_us_{name}.zip'
 with zipfile.ZipFile(path) as z:assert not z.testzip()
 ds=ogr.Open('/vsizip/'+str(path.resolve()));layer=ds.GetLayer();srs=layer.GetSpatialRef()
 assert srs.GetAuthorityCode(None)=='4269'
 srs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 sources[name]={'url':f'https://www2.census.gov/geo/tiger/TIGER2026/{folder}/{path.name}','filename':path.name,'archive_date':'2026-10-06','sha256':digest(path),'bytes':path.stat().st_size,'source_crs':'EPSG:4269','source_records':layer.GetFeatureCount()}
 return ds,layer,srs
states_ds,states_layer,states_srs=load('state','STATE')
states={}
for f in states_layer:
 g=f.GetGeometryRef().Clone()
 assert valid(g),(f['STATEFP'],f['NAME'])
 states[f['STATEFP']]=(f['STUSPS'],f['NAME'],g,g.GetEnvelope())
route=json.loads(a.i70.read_text());line=ogr.Geometry(ogr.wkbLineString)
for r in route['rows']:line.AddPoint_2D(r['lon'],r['lat'])
line.AssignSpatialReference(crs(4326));line.TransformTo(crs(26915));corridor=line.Buffer(1000)
u_ds,layer,srs=load('uac20','UAC20');tx=osr.CoordinateTransformation(srs,crs(4326))
by_state=collections.defaultdict(list);held=[];seen=set();stats=collections.Counter();i70=[]
out=a.out/'urban-areas.geojsonl.gz'
with out.open('wb') as raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0) as z:
 for f in layer:
  v=f.items();id=v['GEOID20'];g=f.GetGeometryRef()
  reason=None
  if not id or id in seen or not v['NAME20']:reason='missing/duplicate identity'
  elif not valid(g):reason='invalid source polygon'
  if reason:
   held.append({'source_index':f.GetFID(),'geoid20':id,'reason':reason});continue
  # State association is positive area overlap, not shared/touch-only boundary.
  bb=g.GetEnvelope();members=[]
  for sf,(abbr,name,sg,sbb) in states.items():
   if overlaps(bb,sbb) and g.Intersects(sg):
    ig=g.Intersection(sg)
    if ig and ig.GetDimension()==2 and ig.GetArea()>0:members.append(sf)
  if not members:
   held.append({'source_index':f.GetFID(),'geoid20':id,'reason':'no positive-area state or territory overlap'});continue
  geo=g.Clone();assert geo.Transform(tx)==0
  if not valid(geo):
   held.append({'source_index':f.GetFID(),'geoid20':id,'reason':'invalid transformed polygon'});continue
  gj=json.loads(geo.ExportToJson());vertices=list(coords(gj['coordinates']))
  assert all(len(c)==2 and all(math.isfinite(x) for x in c) and -180<=c[0]<=180 and -90<=c[1]<=90 for c in vertices)
  seen.add(id);stats['vertices']+=len(vertices);stats['polygon_parts']+=geo.GetGeometryCount() if geo.GetGeometryName()=='MULTIPOLYGON' else 1
  for sf in members:by_state[sf].append(id)
  if '29' in members and overlaps(geo.GetEnvelope(),(-95,-89,37,40)):
   h=geo.Clone();h.AssignSpatialReference(crs(4326));h.TransformTo(crs(26915))
   if h.Intersects(corridor):i70.append({'geoid20':id,'name20':v['NAME20'],'source_index':f.GetFID()})
  props={k:v[k] for k in ['GEOID20','GEOIDFQ20','UACE20','NAME20','NAMELSAD20','ALAND20','AWATER20','MTFCC20','FUNCSTAT20']}
  props.update(source_index=f.GetFID(),state_fips=sorted(members),source_date='2026-10-06',source_url=sources['uac20']['url'],status='geometry-ready-reference-only',runtime_mapped=False,gameplay_verified=False)
  z.write((json.dumps({'type':'Feature','geometry':gj,'properties':props},sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
  if len(seen)%250==0:print('accepted',len(seen),flush=True)
assert len(seen)+len(held)==sources['uac20']['source_records']
ledger=[{'state_fips':sf,'state':name,'abbr':abbr,'urban_area_ids':sorted(by_state[sf]),'distinct_urban_areas':len(by_state[sf]),'state_or_dc':int(sf)<60} for sf,(abbr,name,_,_) in sorted(states.items())]
result={'version':'v95','sources':sources,'terms':'https://www2.census.gov/geo/tiger/TIGER2026/Documentation/','attribution':'U.S. Census Bureau, 2026 TIGER/Line Shapefiles','classification':'https://www.census.gov/programs-surveys/geography/guidance/geo-areas/urban-rural.html','definition':'2020 Census statistical urban-area geography in 2026 TIGER release, NOT legal municipal boundaries or 2026 observed settlement','geometry_crs':'EPSG:4326','state_join':'positive-area polygon intersection with 2026 STATE source (NAD83); cross-state IDs counted once nationally','output':{'file':out.name,'sha256':digest(out),'bytes':out.stat().st_size},'summary':{'unique_urban_areas':len(seen),'held':len(held),'states_dc_with_geometry':sum(x['state_or_dc'] and x['distinct_urban_areas']>0 for x in ledger),'territories_with_geometry':sum(not x['state_or_dc'] and x['distinct_urban_areas']>0 for x in ledger),'state_territory_associations':sum(x['distinct_urban_areas'] for x in ledger),'mo_distinct_areas':len(by_state['29']),'mo_i70_1km_overlaps':len(i70),**stats,'new_playable_streets':0,'runtime_mapped':0,'gameplay_verified':0},'states':ledger,'holds':held,'i70_corridor':{'route_evidence_sha256':digest(a.i70),'route_source_sha256':route['route_sha256'],'projection':'EPSG:26915','buffer_m':1000,'overlaps':i70,'limitation':'reference intersections with existing route sample buffer, not verified navigation or spawn'}}
(a.out/'manifest.json').write_text(json.dumps(result,indent=2)+'\n')
print(result['summary'],flush=True)
