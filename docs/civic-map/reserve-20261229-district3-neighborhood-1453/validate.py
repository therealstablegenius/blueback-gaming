"""Independent alternate SODA JSON representation and prepared spatial checks."""
import json,pathlib,sys,math
from shapely.geometry import shape,Point
from shapely.ops import transform,unary_union
from pyproj import Transformer
raw,out=map(pathlib.Path,sys.argv[1:3])
def load(p):return json.loads(p.read_text())
a=load(raw/'associations.json');b=load(raw/'associations.geojson');s=load(out/'summary.json')
byid={str(f['properties']['objectid']):f for f in b['features']}
assert len(a)==len(byid)==s['total_source_records']==99
for r in a:
 i=str(r['objectid']);f=byid[i]
 assert r['the_geom']==f['geometry']
 for k in ('grouptitle','status','grouptype','organizationid'):assert r.get(k)==f['properties'][k]
d=shape(load(out/'district3-official.geojson')['geometry']);p=Transformer.from_crs(4326,26915,always_xy=True).transform;dm=transform(p,d)
inter={str(r['objectid']):transform(p,shape(r['the_geom'])).intersection(dm) for r in a}
positive={i:g for i,g in inter.items() if g.area>0}
actual=load(out/'district3-association-overlaps.geojson')['features'];assert set(positive)=={r['properties']['source_objectid'] for r in actual}
for r in actual:
 i=r['properties']['source_objectid'];g=transform(p,shape(r['geometry']));assert g.symmetric_difference(positive[i]).area<.02;assert abs(r['properties']['district3_overlap_m2']-positive[i].area)<.001
union=unary_union(list(positive.values()));assert abs(union.area-s['unique_union_area_m2'])<.001
rows=load(out/'stop-association-overlaps.json');by_stop={r['stop_id']:r for r in rows}
for q in load(out/'prior-stops-audit.json'):
 pt=Point(q['longitude'],q['latitude']);expected=sorted([str(r['objectid']) for r in a if str(r['objectid']) in positive and shape(r['the_geom']).covers(pt)])
 assert expected==by_stop[q['id']]['association_reference_ids']
 assert not by_stop[q['id']]['route_verified']
assert s['new_integrated_resources']==0 and s['new_integrated_map_stops']==0
result=dict(status='pass',alternate_json_geometry_records=len(a),positive_district_overlap_records=len(positive),union_area_m2=round(union.area,3),stop_records=len(rows),integrated_resources=0,integrated_stops=0,negative_disposition='No routes, gameplay, availability or official endorsement verified')
(out/'validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
