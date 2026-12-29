"""Independent readback of exact source IDs, geometries, projections and stop classification."""
import argparse, json, pathlib
from shapely.geometry import shape, Polygon, Point
from shapely.ops import transform
from pyproj import Transformer

def load(p): return json.loads(p.read_text())
def verify(ref, out):
    source=load(ref/'districts.geojson')
    park=load(ref/'parks.geojson')
    runtime=load(ref/'district-runtime.json')
    district=next(f for f in source['features'] if f['properties']['dist_id']=='3')
    target=load(out/'district3-official.geojson')
    assert district['geometry']==target['geometry']
    official=shape(target['geometry'])
    runtime_poly=Polygon(runtime['ring'])
    assert official.is_valid and runtime_poly.is_valid
    project=Transformer.from_crs('OGC:CRS84','EPSG:26915',always_xy=True).transform
    op=transform(project,official)
    sp=transform(project,runtime_poly)
    actual={f['properties']['objectid']: f for f in park['features']}
    assert len(actual)==len(park['features'])==468
    expect={}
    for key,f in actual.items():
        poly=transform(project, shape(f['geometry']))
        assert poly.is_valid
        area=poly.intersection(op).area
        if area>0: expect[key]=(f,poly,area)
    exported={f['properties']['source_id']:f for f in load(out/'district3-historical-park-overlaps.geojson')['features']}
    ledger={f['source_id']:f for f in load(out/'district3-historical-park-inventory.json')}
    assert len(exported)==len(ledger)==len(expect)==98 and set(exported)==set(ledger)==set(expect)
    for key,(src,poly,area) in expect.items():
        f=exported[key]; p=f['properties']
        assert f['geometry']==src['geometry'] and p==ledger[key]
        assert p['name']==src['properties']['parkname'] and p['source_class']==src['properties']['parktype']
        assert abs(p['overlap_district_m2']-area)<=.00051 and abs(p['area_m2']-poly.area)<=.00051
        assert p['reference_only'] is True
    points={r['id']: r for r in runtime['stops']}
    stops={r['id']:r for r in load(out/'district3-stops-audit.json')}
    assert len(points)==len(stops)==58 and set(points)==set(stops)
    overlap_count=0; edge=[]
    for key,s in stops.items():
        r=points[key]
        assert (s['longitude'],s['latitude'])==(r['lon'],r['lat'])
        p=transform(project,Point(r['lon'],r['lat']))
        assert official.covers(Point(r['lon'],r['lat'])) and runtime_poly.covers(Point(r['lon'],r['lat']))
        assert op.covers(p) and sp.covers(p)
        assert s['inside_official_reference'] and s['inside_runtime_simplified']
        dist=op.boundary.distance(p)
        assert abs(dist-s['official_line_distance_m'])<=.00051 and s['near_boundary_review']==(dist<=40)
        assert s['route_access_or_spawn_verified'] is False
        if dist<=40: edge.append(key)
        ids={i for i,(_,poly,_) in expect.items() if poly.covers(p)}
        assert ids=={i['id'] for i in s['historical_polygon_overlaps']}
        overlap_count+=bool(ids)
    assert edge==['van-brunt-athletic-fields'] and overlap_count==16
    return {'pass':True,'district_source_vertices_exact':True,'all_source_records':len(actual),'full_geometry_and_overlap_records_exact':len(expect),'existing_stops_checked':len(points),'all_stops_inside_both':True,'near_reference_line_review':edge,'stops_overlapping_historical_polygons':overlap_count,'newly_activated':0}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('output',type=pathlib.Path)
    a=p.parse_args(); print(json.dumps(verify(a.source,a.output),indent=2))
