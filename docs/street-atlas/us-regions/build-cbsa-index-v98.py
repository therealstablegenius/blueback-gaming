#!/usr/bin/env python3
"""Strictly reference-only CBSA source polygon index; no road or playable credit."""
import argparse,csv,json,math,hashlib,collections,pathlib,zipfile
from osgeo import gdal,ogr,osr
gdal.UseExceptions()
p=argparse.ArgumentParser();p.add_argument('cbsa',type=pathlib.Path);p.add_argument('state',type=pathlib.Path);p.add_argument('route',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args()
a.out.mkdir(exist_ok=True,parents=True)
def sha(path):
 with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(path):
 with zipfile.ZipFile(path) as z:assert z.testzip() is None
 ds=ogr.Open('/vsizip/'+str(path.resolve()));l=ds.GetLayer();s=l.GetSpatialRef()
 assert s.GetAuthorityCode(None)=='4269';s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 return ds,l,s
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def points(g):
 if g.GetGeometryName()=='LINEARRING':
  yield from (g.GetPoint(i)[:2] for i in range(g.GetPointCount()))
 else:
  for i in range(g.GetGeometryCount()):yield from points(g.GetGeometryRef(i))
def bbox_touch(b,c):return b[0]<=c[1] and b[1]>=c[0] and b[2]<=c[3] and b[3]>=c[2]
def area_overlap(g,h):
 if not g.Intersects(h):return False
 i=g.Intersection(h)
 return i and i.GetDimension()==2 and i.GetArea()>0
sd,sl,ss=read(a.state);states={}
for f in sl:
 g=f.GetGeometryRef().Clone();assert g.IsValid()
 states[f['STATEFP']]=(f['NAME'],f['STUSPS'],g,g.GetEnvelope())
cd,cl,cs=read(a.cbsa);tx=osr.CoordinateTransformation(cs,crs(4326))
route=json.load(a.route.open());line=ogr.Geometry(ogr.wkbLineString)
for r in route['rows']:line.AddPoint_2D(r['lon'],r['lat'])
line.AssignSpatialReference(crs(4326));line.TransformTo(crs(26915));band=line.Buffer(1000)
summary=collections.Counter();by_state=collections.defaultdict(list);seen=set();holds=[];i70=[];rows=[];maxvertices=0
for f in cl:
 g=f.GetGeometryRef();geoid=f['GEOID'];fid=f.GetFID()
 if not geoid or geoid in seen or g is None or not g.IsValid():
  holds.append(dict(source_fid=fid,geoid=geoid,reason='missing/duplicate ID or invalid source geometry'));continue
 seen.add(geoid);bb=g.GetEnvelope()
 members=sorted(s for s,(_,_,h,hbb) in states.items() if bbox_touch(bb,hbb) and area_overlap(g,h))
 w=g.Clone();assert w.Transform(tx)==0 and w.IsValid()
 W=w.GetEnvelope();v=list(points(w));assert all(math.isfinite(x) and -180<=x<=180 and math.isfinite(y) and -90<=y<=90 for x,y in v)
 if not members:holds.append(dict(source_fid=fid,geoid=geoid,reason='no positive area state association'));continue
 maxvertices=max(maxvertices,len(v))
 kind={'M1':'metropolitan','M2':'micropolitan'}.get(f['LSAD'],f['LSAD'])
 props=dict(geoid=geoid,name=f['NAMELSAD'],lsad=f['LSAD'],kind=kind,csafp=f['CSAFP'],source_fid=fid,mtfcc=f['MTFCC'],state_fips=members,vertices=len(v),polygon_parts=w.GetGeometryCount() if w.GetGeometryName()=='MULTIPOLYGON' else 1,wgs84_bbox=[W[0],W[2],W[1],W[3]],source_geometry_sha256=hashlib.sha256(bytes(g.ExportToWkb())).hexdigest(),reference_only=True,runtime_mapped=False,gameplay_verified=False)
 rows.append(props)
 summary['vertices']+=len(v);summary['polygon_parts']+=props['polygon_parts'];summary['associated_state_territory_rows']+=len(members);summary[kind]+=1
 for s in members:by_state[s].append(geoid)
 if '29' in members:
  h=w.Clone();h.AssignSpatialReference(crs(4326));h.TransformTo(crs(26915))
  if area_overlap(h,band):i70.append({'geoid':geoid,'name':props['name'],'source_fid':fid})
rows.sort(key=lambda r:r['geoid'])
with (a.out/'cbsa-index.jsonl').open('w') as f:
 for r in rows:f.write(json.dumps(r,separators=(',',':'),sort_keys=True)+'\n')
with (a.out/'state-coverage.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['state_fips','state','abbr','cbsa_associations','source_geoids','new_playable_street_ids','runtime_mapped','gameplay_verified'])
 for s,(name,abbr,_,_) in sorted(states.items()):w.writerow([s,name,abbr,len(by_state[s]),'|'.join(sorted(by_state[s])),0,0,0])
manifest=dict(version=98,source_url='https://www2.census.gov/geo/tiger/TIGER2026/CBSA/tl_2026_us_cbsa.zip',source_archive_date='2026-10-06',source_public_release_date='2026-10-14',source_terms='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf',source_crs='EPSG:4269',reference_bbox_crs='EPSG:4326',attribution='U.S. Census Bureau; TIGER/Line is a registered mark. Statistical geography, not a legal land description.',source_sha256=sha(a.cbsa),source_bytes=a.cbsa.stat().st_size,state_source_sha256=sha(a.state),source_records=cl.GetFeatureCount(),geometry_storage='Unmodified source shapefile with per-feature FID and WKB hash; full polygons retained in source ZIP. Index only, no runtime tiles.',summary=dict(summary,geometry_reference_areas=len(rows),held=len(holds),states_dc_associated=sum(1 for s in by_state if int(s)<60),territories_associated=sum(1 for s in by_state if int(s)>=60),mo_areas=len(by_state['29']),mo_i70_band_areas=len(i70),max_feature_vertices=maxvertices),holds=holds,i70={'route_evidence_sha256':sha(a.route),'projection':'EPSG:26915','buffer_m':1000,'positive_area_overlaps':i70,'limitation':'Reference centerline band, not a verified drive route.'},index_sha256=sha(a.out/'cbsa-index.jsonl'),state_coverage_sha256=sha(a.out/'state-coverage.csv'),playable_additions=0,runtime_mapped=0,gameplay_verified=0)
(a.out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(manifest['summary']);print(i70)
