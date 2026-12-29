"""Civic boundary reference only. No contact attributes; no addresses, individual or player location."""
import pathlib,json,sys,collections,hashlib,datetime
from shapely.geometry import shape,mapping,Point
from shapely.ops import transform,unary_union
from pyproj import Transformer
p=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True)
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def read(f):return json.loads(f.read_text())
def dump(f,obj):f.write_text(json.dumps(obj,indent=2,sort_keys=True)+'\n')
source=p/'associations.geojson';data=read(source);dfile=out/'district3-official.geojson';d=shape(read(dfile)['geometry'])
assert d.is_valid
proj=Transformer.from_crs(4326,26915,always_xy=True).transform;back=Transformer.from_crs(26915,4326,always_xy=True).transform
dm=transform(proj,d)
rows=[];hits=[];all_geoms={};polys=[];ids=set();stops=read(out/'prior-stops-audit.json')
for f in data['features']:
 a=f['properties'];assert set(a)=={'objectid','organizationid','grouptitle','status','grouptype'}
 i=str(a['objectid']);assert i not in ids;ids.add(i)
 g=shape(f['geometry']);assert g.is_valid and not g.is_empty and g.geom_type in ('Polygon','MultiPolygon')
 assert -95<g.bounds[0]<g.bounds[2]<-93 and 38<g.bounds[1]<g.bounds[3]<40
 gm=transform(proj,g);overlap=gm.intersection(dm);all_geoms[i]=g
 r=dict(source_objectid=i,group_title=a['grouptitle'],source_group_type=a['grouptype'],source_status=a['status'],source_status_not_service_availability=True,source_geometry_area_m2=round(gm.area,3),district3_overlap_m2=round(overlap.area,3),reference_only=True,positive_overlap=overlap.area>0)
 rows.append(r)
 if overlap.area>0:
  hits.append(dict(type='Feature',properties=r,geometry=mapping(transform(back,overlap))));polys.append(overlap)
assert len(ids)==int(read(p/'count.json')[0]['count'])
links=[]
for stop in stops:
 q=Point(stop['longitude'],stop['latitude'])
 linked=sorted([r['source_objectid'] for r in rows if r['positive_overlap'] and all_geoms[r['source_objectid']].covers(q)])
 links.append(dict(stop_id=stop['id'],stop_name=stop['name'],association_reference_ids=linked,reference_only=True,route_verified=False))
union=unary_union(polys)
dump(out/'district3-association-overlaps.geojson',dict(type='FeatureCollection',features=hits))
dump(out/'association-reference-inventory.json',rows)
dump(out/'stop-association-overlaps.json',links)
m=read(p/'metadata.json')
summary=dict(source_dataset_id=m['id'],source_title=m['name'],source_url='https://data.kcmo.org/Neighborhoods/Registered-Neighborhood-Associations/58bj-mewu',terms='https://data.kcmo.org/terms',license=m.get('licenseId'),source_update=datetime.datetime.fromtimestamp(m['rowsUpdatedAt'],datetime.timezone.utc).isoformat(),metadata_update=datetime.datetime.fromtimestamp(m['viewLastModified'],datetime.timezone.utc).isoformat(),source_crs='EPSG:4326 (GeoJSON longitude/latitude)',metric_crs='EPSG:26915',source_geometry_sha256=sha(source),district_geometry_sha256=sha(dfile),total_source_records=len(rows),source_status_counts=dict(collections.Counter(r['source_status'] for r in rows)),district3_positive_overlap_records=len(hits),unique_union_area_m2=round(union.area,3),district_area_m2=round(dm.area,3),district_union_percent=round(100*union.area/dm.area,3),summed_feature_overlap_m2=round(sum(x.area for x in polys),3),prior_stops=len(stops),stops_with_reference_overlap=sum(bool(r['association_reference_ids']) for r in links),new_integrated_resources=0,new_integrated_map_stops=0,scope='Notification polygons as published, not political boundaries, verified membership, route or service availability; overlapping areas counted once only in union.')
dump(out/'summary.json',summary);print(json.dumps(summary,indent=2))
