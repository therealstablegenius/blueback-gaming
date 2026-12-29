"""Independent raw-feed reconciliation and geometry/proximity assertions."""
import csv,io,json,zipfile,hashlib,sys,pathlib,collections
from shapely.geometry import shape,Point
from pyproj import Geod
g=Geod(ellps="WGS84")
from shapely.ops import unary_union
feed,p=map(pathlib.Path,sys.argv[1:3])
def read(name):return json.loads((p/name).read_text())
report=read('summary.json')
assert hashlib.sha256(feed.read_bytes()).hexdigest()==report['feed_sha256']
assert hashlib.sha256((p/'district3-official.geojson').read_bytes()).hexdigest()==report['district_sha256']
with zipfile.ZipFile(feed) as z:
 def records(n):return list(csv.DictReader(io.StringIO(z.read(n).decode('utf-8-sig'))))
 stops={r['stop_id']:r for r in records('stops.txt')}
 trip={r['trip_id']:(r['route_id'],r['service_id']) for r in records('trips.txt')}
 scheduled={(r['stop_id'],r['trip_id']) for r in records('stop_times.txt') if r['pickup_type'] in ('','0') or r['drop_off_type'] in ('','0')}
 pairs=collections.defaultdict(set)
 for stop,t in scheduled:pairs[stop].add(trip[t])
 polygon=shape(read('district3-official.geojson')['geometry'])
 # Independent point classification via disjoint predicate.
 selected={i:(float(s['stop_lon']),float(s['stop_lat'])) for i,s in stops.items() if not polygon.disjoint(Point(float(s['stop_lon']),float(s['stop_lat'])))}
 features={f['properties']['stop_id']:f for f in read('district3-future-gtfs-stops.geojson')['features']}
 assert set(selected)==set(features) and len(selected)==report['district3_stops']
 for i,f in features.items():
  a=f['properties'];assert tuple(f['geometry']['coordinates'])==selected[i] and a['stop_name']==stops[i]['stop_name']
  assert {(r['route_id'],r['service_id']) for r in a['route_service_refs']}==pairs[i]
  assert set(a['scheduled_route_ids'])=={r[0] for r in pairs[i]}
  assert not a['integrated'] and not a['live_service_verified'] and not a['route_access_verified']
 nearest={r['map_stop_id']:r for r in read('existing-tour-proximity.json')}
 for s in read('prior-stops-audit.json'):
  d,i=min((g.inv(x,y,s["longitude"],s["latitude"])[2],i) for i,(x,y) in selected.items() if pairs[i])
  r=nearest[s['id']];assert r['nearest_gtfs_stop_id']==i and abs(r['direct_geodesic_m']-d)<0.001 and not r['walking_route_or_access_verified']
 assert len(nearest)==58 and report['new_integrated_resources']==report['new_integrated_map_stops']==0
 for n in (100,250,500):assert report[f'within_{n}m']==sum(r['direct_geodesic_m']<=n for r in nearest.values())
 result={'source_stop_ids':len(stops),'district_stop_ids':len(selected),'route_service_reconciled':len(features),'distinct_route_ids':len(set(r[0] for i in selected for r in pairs[i])),'geodesic_nearest_reconciled':len(nearest),'status':'PASS','integration_credit':0}
 print(json.dumps(result,indent=2))
