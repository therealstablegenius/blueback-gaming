"""Future static GTFS civic reference, not a live service or navigation claim."""
import csv,io,json,zipfile,hashlib,pathlib,sys,collections,datetime,math
from shapely.geometry import shape,Point
from pyproj import Geod
feed=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
def load(p):return json.loads(p.read_text())
def dump(p,v):p.write_text(json.dumps(v,sort_keys=True,indent=2)+'\n')
with zipfile.ZipFile(feed) as z:
 assert len(z.namelist())<=20 and sum(x.file_size for x in z.infolist())<100_000_000 and z.testzip() is None
 def rows(name):return list(csv.DictReader(io.TextIOWrapper(z.open(name),encoding='utf-8-sig')))
 def index(name,k):
  r=rows(name);d={x[k]:x for x in r};assert len(r)==len(d);return d
 info=rows('feed_info.txt')[0];stops=index('stops.txt','stop_id');trips=index('trips.txt','trip_id');routes=index('routes.txt','route_id');calendar=index('calendar.txt','service_id')
 assert 'calendar_dates.txt' not in z.namelist(),'exception rules must be incorporated'
 service={x['service_id'] for x in trips.values()};assert service<=set(calendar);assert {x['route_id'] for x in trips.values()}<=set(routes)
 lookup=collections.defaultdict(set);times=0
 for r in rows('stop_times.txt'):
  assert r['trip_id'] in trips and r['stop_id'] in stops
  times+=1;trip=trips[r['trip_id']]
  if r['pickup_type'] in ('','0') or r['drop_off_type'] in ('','0'):lookup[r['stop_id']].add((trip['route_id'],trip['service_id']))
d=shape(load(out/'district3-official.geojson')['geometry']);assert d.is_valid
references=[];public_points={}
for i,r in sorted(stops.items()):
 x,y=float(r['stop_lon']),float(r['stop_lat']);assert math.isfinite(x) and math.isfinite(y) and -96<x<-93 and 38<y<40
 if not d.covers(Point(x,y)):continue
 public_points[i]=(x,y)
 relations=sorted(lookup[i])
 references.append(dict(stop_id=i,stop_name=r['stop_name'],wgs84=[x,y],location_type=r['location_type'] or '0',wheelchair_boarding_source=r['wheelchair_boarding'],scheduled_route_ids=sorted({v[0] for v in relations}),route_service_refs=[dict(route_id=rid,service_id=sid) for rid,sid in relations],source_status='future_schedule_reference_only',live_service_verified=False,route_access_verified=False,integrated=False))
g=Geod(ellps='WGS84');proximity=[]
for s in load(out/'prior-stops-audit.json'):
 x,y=s['longitude'],s['latitude'];dist=sorted((g.inv(x,y,*p)[2],i) for i,p in public_points.items() if lookup[i])
 if not dist:continue
 m,i=dist[0];proximity.append(dict(map_stop_id=s['id'],map_stop_name=s['name'],nearest_gtfs_stop_id=i,direct_geodesic_m=round(m,3),walking_route_or_access_verified=False))
features=[dict(type='Feature',properties={k:v for k,v in r.items() if k!='wgs84'},geometry=dict(type='Point',coordinates=r['wgs84'])) for r in references]
dump(out/'district3-future-gtfs-stops.geojson',dict(type='FeatureCollection',features=features))
dump(out/'existing-tour-proximity.json',proximity)
routeids=sorted({rid for r in references for rid in r['scheduled_route_ids']})
dump(out/'district3-route-reference.json',[{k:routes[rid][k] for k in ('route_id','route_short_name','route_long_name','route_type')} for rid in routeids])
s=dict(source='https://ridekc.org/static-gtfs',terms='https://ridekc.org/open-data/',feed_sha256=hashlib.sha256(feed.read_bytes()).hexdigest(),feed_bytes=feed.stat().st_size,feed=info,timezone='America/Chicago',source_crs='EPSG:4326',district_sha256=hashlib.sha256((out/'district3-official.geojson').read_bytes()).hexdigest(),source_stops=len(stops),source_routes=len(routes),source_trips=len(trips),source_stop_time_rows=times,source_calendar_services=len(calendar),district3_stops=len(references),district3_scheduled_stop_refs=sum(bool(r['scheduled_route_ids']) for r in references),district3_scheduled_route_ids=len(routeids),prior_tour_stops=len(proximity),within_100m=sum(r['direct_geodesic_m']<=100 for r in proximity),within_250m=sum(r['direct_geodesic_m']<=250 for r in proximity),within_500m=sum(r['direct_geodesic_m']<=500 for r in proximity),new_integrated_resources=0,new_integrated_map_stops=0,as_of='2026-12-29',availability='published FUTURE schedule 2027-01-03 to 2027-04-03; not current service on 2026-12-29 and not live telemetry, route or accessibility verification')
dump(out/'summary.json',s);print(json.dumps(s,indent=2))
