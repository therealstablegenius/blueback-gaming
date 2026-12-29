"""Offline reference validation. All geographical comparisons in EPSG:26915."""
import argparse,json,hashlib,collections,math,pathlib
from shapely.geometry import shape,Polygon,Point,mapping
from shapely.ops import transform
from shapely import hausdorff_distance
from pyproj import Transformer
def read(p):return json.loads(p.read_text())
def write(p,v):p.write_text(json.dumps(v,indent=2,sort_keys=True)+'\n')
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def require(v,m):
    if not v:raise ValueError(m)
FWD=Transformer.from_crs(4326,26915,always_xy=True).transform
def build(root,out):
    d=root/'districts.geojson';p=root/'parks.geojson';r=root/'district-runtime.json'
    dm=read(root/'districts-metadata.json');pm=read(root/'parks-metadata.json');dd=read(d);pp=read(p);rr=read(r)
    require(dm['id']=='5qar-bf4m' and pm['id']=='6mtg-8522','source ID')
    require(dd['crs']['properties']['name']=='urn:ogc:def:crs:OGC:1.3:CRS84' and pp['crs']==dd['crs'],'WGS84 lon lat CRS')
    require({x['properties']['dist_id'] for x in dd['features']}=={'1','2','3','4','5','6'},'six unique district IDs')
    require(int(read(root/'parks-count.json')[0]['count'])==len(pp['features']),'source count')
    district=next(f for f in dd['features'] if f['properties']['dist_id']=='3')
    exact=shape(district['geometry']);simplified=Polygon(rr['ring'])
    require(exact.is_valid and simplified.is_valid,'district polygon validity')
    g=transform(FWD,exact);s=transform(FWD,simplified)
    bound=hausdorff_distance(g.boundary,s.boundary,densify=.1)
    rows=[];kept=[];geometry=[];seen=set();classes=collections.Counter();all_valid=0
    for feature in pp['features']:
        a=feature['properties'];i=a['objectid'];require(i not in seen,'source ID duplicate');seen.add(i)
        poly=shape(feature['geometry']);require(poly.is_valid and poly.geom_type in ('Polygon','MultiPolygon'),'source polygon valid')
        all_valid+=1
        geo=transform(FWD,poly);inter=geo.intersection(g)
        if inter.area<=0:continue
        cls=a['parktype'];classes[cls]+=1;name=a['parkname']
        row=dict(source_id=i,name=name,source_class=cls,source_url='https://data.kcmo.org/d/6mtg-8522',source_rows_date='2016-05-26',area_m2=round(geo.area,3),overlap_district_m2=round(inter.area,3),fraction=round(inter.area/geo.area,9),reference_only=True,access_status='not verified; historical polygon')
        rows.append(row);kept.append((row,geo));geometry.append(dict(type='Feature',properties=row,geometry=feature['geometry']))
    stops=[];ids=set();points=set()
    for v in rr['stops']:
        i=v['id'];pt=(v['lon'],v['lat']);require(i not in ids and pt not in points,'duplicate existing map stop');ids.add(i);points.add(pt)
        pos=transform(FWD,Point(*pt));dist=g.boundary.distance(pos)
        stops.append(dict(id=i,name=v['name'],source=v.get('source'),longitude=pt[0],latitude=pt[1],inside_official_reference=g.covers(pos),inside_runtime_simplified=s.covers(pos),official_line_distance_m=round(dist,3),near_boundary_review=dist<=max(40,bound),historical_polygon_overlaps=[dict(id=q['source_id'],name=q['name'],source_class=q['source_class']) for q,sh in kept if sh.covers(pos)],point_only=True,route_access_or_spawn_verified=False))
    out.mkdir(parents=True,exist_ok=True)
    write(out/'district3-official.geojson',dict(type='Feature',properties={'dist_id':'3','source_id':'5qar-bf4m','reference_only':True},geometry=district['geometry']))
    write(out/'district3-historical-park-overlaps.geojson',dict(type='FeatureCollection',features=sorted(geometry,key=lambda x:x['properties']['source_id'])))
    write(out/'district3-stops-audit.json',stops)
    write(out/'district3-historical-park-inventory.json',sorted(rows,key=lambda x:x['source_id']))
    summary=dict(district_source=dict(id=dm['id'],date='effective 2023; last data update 2025-04-03',sha256=sha(d),metadata_sha256=sha(root/'districts-metadata.json'),url='https://data.kcmo.org/resource/5qar-bf4m.geojson?$limit=10',terms='https://data.kcmo.org/terms'),park_source=dict(id=pm['id'],date='2016-05-26 rows; 2024-04-10 metadata update',sha256=sha(p),metadata_sha256=sha(root/'parks-metadata.json'),url='https://data.kcmo.org/resource/6mtg-8522.geojson?$limit=1000',count_url='https://data.kcmo.org/resource/6mtg-8522.json?$select=count(*)',terms='https://data.kcmo.org/terms'),crs='OGC CRS84, EPSG:26915 projected analysis',runtime_ring_vertices=len(rr['ring']),exact_reference_area_m2=round(g.area,3),runtime_area_m2=round(s.area,3),difference_area_m2=round(g.symmetric_difference(s).area,3),boundary_hausdorff_m=round(bound,3),boundary_measure='Shapely discrete Hausdorff densify=0.1; approximate projected reference, not a survey',source_records=len(pp['features']),valid_records=all_valid,overlapping_source_polygons=len(rows),named_source_polygons=sum(bool(x['name']) for x in rows),unnamed_source_polygons=sum(not x['name'] for x in rows),overlap_by_class=dict(classes),stops=len(stops),official_inside=sum(x['inside_official_reference'] for x in stops),runtime_inside=sum(x['inside_runtime_simplified'] for x in stops),near_boundary=[x['id'] for x in stops if x['near_boundary_review']],stops_with_historical_polygon_overlap=sum(bool(x['historical_polygon_overlaps']) for x in stops),new_activated_links=0,new_activated_stops=0,gameplay_verified_new=0,scope='No legal boundary, current park status, opening, access, entry point, travel route, collision or spawn claims. No runtime activation.')
    write(out/'district3-reference-summary.json',summary);print(json.dumps(summary,indent=2))
if __name__=='__main__':
    q=argparse.ArgumentParser();q.add_argument('root',type=pathlib.Path);q.add_argument('out',type=pathlib.Path);a=q.parse_args();build(a.root,a.out)
