#!/usr/bin/python3
"""Clip official Census hydrography lines to the existing I-70 reference corridor.
Planar intersections with the game spine are review candidates, not bridges,
water depths, crossing permissions, live conditions, or new playable geometry."""
import argparse, collections, gzip, hashlib, importlib.util, json, math, re, zipfile
from pathlib import Path
from osgeo import ogr, osr
spec=importlib.util.spec_from_file_location('corridor',Path(__file__).with_name('build-i70-corridor-pack.py'))
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
def sha(p): return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def points(g):
 if not g or g.IsEmpty():return []
 if g.GetGeometryName()=='POINT': return [list(g.GetPoint_2D())]
 if g.GetGeometryName() in ('MULTIPOINT','GEOMETRYCOLLECTION'):return [x for i in range(g.GetGeometryCount()) for x in points(g.GetGeometryRef(i))]
 return []
def partkey(coords):
 a=tuple(map(tuple,coords));return min(a,a[::-1])
def main():
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('corridor',type=Path);p.add_argument('route',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
 ogr.UseExceptions();osr.UseExceptions();a.output.mkdir(parents=True,exist_ok=True)
 wgs,nad,metric=(c.projection(i) for i in (4326,4269,26915));w2m=osr.CoordinateTransformation(wgs,metric);n2m=osr.CoordinateTransformation(nad,metric);m2w=osr.CoordinateTransformation(metric,wgs)
 route_rows,route,route_hash=c.route_spine(a.route);spine=c.transformed(route,w2m)
 scope=spine.Buffer(1000)
 g=json.loads((a.corridor/'gate.json').read_text());assert route_hash==g['routeSHA256'] and g['bufferMetres']==1000
 fps=sorted(x['file'].split('.')[0] for x in g['chunks']);index=a.source/'index.html'
 dates=dict(re.findall(r'href="(tl_2026_\d{5}_linearwater\.zip)"[^>]*>[^<]+</a></td><td align="right">(\d{4}-\d{2}-\d{2} \d{2}:\d{2})',index.read_text()))
 seen=set();ids=set();shapes=set();names=set();classes=collections.Counter();chunks=[];crosses=[];length_m=0.0;duplicate=0;observed=0;art=collections.Counter();held=[]
 for fp in fps:
  src=a.source/f'tl_2026_{fp}_linearwater.zip'
  with zipfile.ZipFile(src) as z:assert z.testzip() is None
  ds=c.open_archive(src);layer=ds.GetLayer();chunk=[];local=collections.Counter();observed+=layer.GetFeatureCount()
  for f in layer:
   id=f['LINEARID'];code=f['MTFCC'];name=(f['FULLNAME'] or '').strip();ap=f['ARTPATH']
   assert id and code.startswith('H');raw=c.transformed(f.GetGeometryRef(),n2m);clipped=raw.Intersection(scope)
   for l in c.parts(clipped):
    xy=[[round(x,7),round(y,7)] for x,y in c.transformed(l,m2w).GetPoints()]
    if len(set(map(tuple,xy)))<2:held.append([fp,id,'degenerate after coordinate rounding']);continue
    key=(id,partkey(xy))
    if key in seen:duplicate+=1;continue
    seen.add(key);ids.add(id);shapes.add(partkey(xy));classes[code]+=1;local[code]+=1;art[str(ap)]+=1
    if name:names.add(name)
    length=l.Length();length_m+=length
    properties={'LINEARID':id,'FULLNAME':name,'MTFCC':code,'ARTPATH':ap,'county_fips':fp,'source_dataset':src.stem,'source_release':'2026-10-14','length_m':round(length,3),'reference_only':True}
    chunk.append({'type':'Feature','geometry':{'type':'LineString','coordinates':xy},'properties':properties})
    hits=l.Intersection(spine)
    for x,y in points(hits):
     point=ogr.Geometry(ogr.wkbPoint);point.AddPoint_2D(x,y);lon,lat=c.transformed(point,m2w).GetPoint_2D()
     crosses.append({'LINEARID':id,'county_fips':fp,'FULLNAME':name,'MTFCC':code,'ARTPATH':ap,'coordinates':[round(lon,7),round(lat,7)],'status':'planar source-line/game-spine intersection only; grade and bridge status unverified'})
  chunk.sort(key=lambda f:(f['properties']['LINEARID'],f['geometry']['coordinates']))
  dst=a.output/f'{fp}.geojson.gz'
  with dst.open('wb') as f:
   with gzip.GzipFile(fileobj=f,filename='',mode='wb',mtime=0,compresslevel=5) as gz:gz.write(c.json_bytes({'type':'FeatureCollection','features':chunk}))
  chunks.append({'county_fips':fp,'source_url':'https://www2.census.gov/geo/tiger/TIGER2026/LINEARWATER/'+src.name,'source_sha256':sha(src),'source_bytes':src.stat().st_size,'source_features':layer.GetFeatureCount(),'index_modified':dates.get(src.name),'file':dst.name,'geometry_sha256':sha(dst),'line_parts':len(chunk),'classes':dict(local)})
  print(fp,len(chunk),flush=True)
 crosses=sorted({(x['LINEARID'],*x['coordinates']):x for x in crosses}.values(),key=lambda x:(x['LINEARID'],x['coordinates']))
 crossing=a.output/'planar-crossing-review.json';crossing.write_text(json.dumps(crosses,indent=2)+'\n')
 gate={'version':1,'status':'geometry-ready reference only','region':g['region'],'source_release':'2026-10-14','source_terms':g['sourceTerms'],'open_data_terms':'https://www.census.gov/topics/research/research-transparency-public-access/open-data.html','credit':'U.S. Census Bureau, TIGER/Line 2026; processed extract','source_directory':'https://www2.census.gov/geo/tiger/TIGER2026/LINEARWATER/','index_sha256':sha(index),'source_crs':'EPSG:4269','clip_crs':'EPSG:26915','output_crs':'EPSG:4326 longitude,latitude','retrieved':'2026-12-26','scope':'existing game mean I-70 spine 1,000 m buffer; does not enlarge playable bounds','route_sha256':route_hash,'route_mile_range':g['routeMileRange'],'source_archives':len(chunks),'source_observed_features':observed,'distinct_source_ids':len(ids),'exact_distinct_shapes':len(shapes),'line_parts':len(seen),'duplicate_same_id_parts_removed':duplicate,'source_association_length_km':round(length_m/1000,6),'name_labels':len(names),'classes':dict(classes),'artificial_path_flags':dict(art),'planar_crossing_review_count':len(crosses),'crossing_review_sha256':sha(crossing),'held':held,'chunks':chunks,'runtime_mapped':0,'gameplay_verified':0,'new_playable_street_identities':0,'limitations':'Source-observed water lines include artificial paths, canals, intermittent waterways and ditches; no terrain depth, present water, grade, bridge classification, navigation, road access or safe spawn assertion. Crossings are planar evidence only. Source ID and lengths are hydrography records, not distinct streets.'}
 (a.output/'gate.json').write_text(json.dumps(gate,indent=2,sort_keys=True)+'\n')
 print({k:gate[k] for k in ['source_archives','source_observed_features','distinct_source_ids','exact_distinct_shapes','line_parts','source_association_length_km','name_labels','planar_crossing_review_count']})
if __name__=='__main__':main()
