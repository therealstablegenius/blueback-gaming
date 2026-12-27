#!/usr/bin/env python3
"""Produce opt-in public managed park geometry only; not navigable routes/access."""
import argparse, collections, gzip, hashlib, json, math, pathlib, zipfile
from osgeo import ogr, osr, gdal
gdal.UseExceptions()
p=argparse.ArgumentParser()
p.add_argument('source',type=pathlib.Path); p.add_argument('out',type=pathlib.Path); p.add_argument('i70',type=pathlib.Path)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
allowed={'K2181','K2184','K2185','K2186','K2187','K2188'}
hold={'K2180','K2182','K2183','K2189'}
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def geomcoords(v):
 if isinstance(v[0],(int,float)):yield v
 else:
  for q in v:yield from geomcoords(q)
def polygon_ok(g):
 if g is None or g.IsEmpty() or g.GetGeometryName() not in ('POLYGON','MULTIPOLYGON') or not g.IsValid():return False
 return True
route=json.loads(a.i70.read_text())
line=ogr.Geometry(ogr.wkbLineString)
for r in route['rows']:line.AddPoint_2D(r['lon'],r['lat'])
line.AssignSpatialReference(crs(4326));line.TransformTo(crs(26915));corridor=line.Buffer(1000)
ledger=[]; ids=set(); state_ids=set(); mo_corridor=[]
for source in sorted(json.loads((a.source/'fetch.json').read_text()),key=lambda x:x['fips']):
 fips=source['fips'];path=a.source/source['filename'];assert source['status']=='zip-ok' and digest(path)==source['sha256']
 with zipfile.ZipFile(path) as z:assert z.testzip() is None
 ds=ogr.Open('/vsizip/'+str(path.resolve())+'/'+path.stem+'.shp')
 assert ds is not None
 layer=ds.GetLayer();srs=layer.GetSpatialRef();srs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 assert srs.GetAuthorityCode(None)=='4269'
 tx=osr.CoordinateTransformation(srs,crs(4326))
 counts=collections.Counter(); class_counts=collections.Counter(); rejected=collections.Counter(); seen=set(); state_area_ids=set()
 dest=a.out/f'{fips}.geojsonl.gz'
 with dest.open('wb') as raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0) as out:
  for feature in layer:
   counts['source_features']+=1
   fields=feature.items();code=fields['MTFCC'];class_counts[code]+=1
   if code not in allowed:
    counts['held_park_class' if code in hold else 'excluded_other']+=1;continue
   counts['eligible_features']+=1
   if fields['STATEFP']!=fips or not fields['AREAID'] or not fields['FULLNAME']:
    rejected['missing_id_or_name_or_wrong_state']+=1;continue
   geometry=feature.GetGeometryRef()
   if not polygon_ok(geometry):
    rejected['invalid_source_polygon']+=1;continue
   g=geometry.Clone()
   if g.Transform(tx)!=0 or not polygon_ok(g):
    rejected['invalid_transformed_polygon']+=1;continue
   geo=json.loads(g.ExportToJson())
   if not all(len(c)==2 and all(math.isfinite(x) for x in c) and -180<=c[0]<=180 and -90<=c[1]<=90 for c in geomcoords(geo['coordinates'])):
    rejected['out_of_range']+=1;continue
   source_id=str(fields['AREAID']); ref=str(feature.GetFID())
   assert ref not in seen;seen.add(ref);ids.add(source_id);state_area_ids.add(source_id);state_ids.add((fips,source_id))
   props={k:fields[k] for k in ['STATEFP','AREAID','ANSICODE','FULLNAME','MTFCC','PARTFLG']}
   props.update({'source_feature_index':ref,'source_date':source['archive_date'],'source_url':source['url'],'status':'geometry-ready-reference-only','access_verified':False,'runtime_mapped':False,'gameplay_verified':False})
   out.write((json.dumps({'type':'Feature','geometry':geo,'properties':props},sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
   counts['accepted_features']+=1;counts['polygon_parts']+=g.GetGeometryCount() if g.GetGeometryName()=='MULTIPOLYGON' else 1
   if fips=='29':
    g.AssignSpatialReference(crs(4326));g.TransformTo(crs(26915))
    if g.Intersects(corridor):mo_corridor.append({'source_areaid':source_id,'name':fields['FULLNAME'],'source_feature_index':ref,'mtfcc':code,'status':'reference overlap only; no access or route verification'})
 assert counts['eligible_features']==counts['accepted_features']+sum(rejected.values())
 ledger.append({'state_fips':fips,'source':source,'source_crs':'EPSG:4269','geometry_crs':'EPSG:4326','counts':dict(counts),'classes':dict(class_counts),'rejected':dict(rejected),'distinct_state_area_ids':len(state_area_ids),'file':dest.name,'sha256':digest(dest),'bytes':dest.stat().st_size})
 print(fips,counts['accepted_features'],len(state_area_ids),dict(rejected),flush=True)
result={'version':'v94','source_date':'2026-10-06','license':'US government public domain; credit U.S. Census Bureau TIGER/Line Shapefiles, 2026','terms':'https://www2.census.gov/geo/tiger/TIGER2026/Documentation/','classification':'https://www.census.gov/library/reference/code-lists/mt-feature-class-codes.html','allowed_mtfcc':sorted(allowed),'held_mtfcc':sorted(hold),'states':ledger,'summary':{'states_acquired':len(ledger),'states_with_geometry':sum(x['counts'].get('accepted_features',0)>0 for x in ledger),'unique_area_ids':len(ids),'state_area_id_associations':len(state_ids),'accepted_features':sum(x['counts'].get('accepted_features',0) for x in ledger),'polygon_parts':sum(x['counts'].get('polygon_parts',0) for x in ledger),'invalid_or_missing':sum(sum(x['rejected'].values()) for x in ledger),'new_playable_streets':0,'runtime_mapped':0,'gameplay_verified':0,'mo_i70_1km_overlap_features':len(mo_corridor),'mo_i70_1km_overlap_distinct_area_ids':len({x['source_areaid'] for x in mo_corridor})},'i70_corridor':{'route_evidence_sha256':digest(a.i70),'route_source_sha256':route['route_sha256'],'projection':'EPSG:26915','buffer_m':1000,'features':mo_corridor}}
(a.out/'manifest.json').write_text(json.dumps(result,indent=2)+'\n')
