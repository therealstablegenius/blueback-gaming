"""Crosswalk already identified street checkpoints against cached TIGER2026 county geometry. No runtime promotion."""
import csv,gzip,json,math,re,sys,hashlib
from pathlib import Path
a=Path(__file__).resolve().parents[2]/'docs/street-atlas';p=Path(sys.argv[1]);out=Path(sys.argv[2])
gate=json.loads((p/'gate.json').read_text())
short={'street':'st','avenue':'ave','boulevard':'blvd','road':'rd','drive':'dr','lane':'ln','court':'ct','place':'pl','terrace':'ter','parkway':'pkwy','north':'n','south':'s','east':'e','west':'w','way':'way'}
def normalize(n):return ' '.join(short.get(t,t) for t in re.findall(r'[a-z0-9]+',n.lower()))
def nearest(ref,pts):
 lon,lat=ref;lon_scale=111320*math.cos(math.radians(lat));lat_scale=111132
 coords=[((x-lon)*lon_scale,(y-lat)*lat_scale) for x,y in pts];best=(math.inf,None)
 for i,(x,y) in enumerate(coords[:-1]):
  u,v=coords[i+1];dx,dy=u-x,v-y;d=dx*dx+dy*dy
  if not d:continue
  t=max(0,min(1,-(x*dx+y*dy)/d))
  dist=math.hypot(x+t*dx,y+t*dy)
  if dist<best[0]:best=(dist,[pts[i][0]+t*(pts[i+1][0]-pts[i][0]),pts[i][1]+t*(pts[i+1][1]-pts[i][1])])
 return best
results=[]
for city,fp in [('stl','29510'),('como','29019'),('jc','29051')]:
 f=p/f'{fp}.geojsonl.gz';assert hashlib.file_digest(f.open('rb'),'sha256').hexdigest()==gate['counties'][fp]['geometry_sha256']
 source={o['properties']['LINEARID']:o for o in map(json.loads,gzip.open(f,'rt'))}
 for r in csv.DictReader((a/f'{city}.csv').open()):
  if r['mapping']!='Identified only' or 'census.gov' not in r['source_url']:continue
  ref=[float(r['longitude']),float(r['latitude'])];eligible=[];available=[]
  for id in r['all_source_ids'].split(' | '):
   o=source.get(id)
   if not o:continue
   available.append(id)
   if normalize(o['properties']['FULLNAME'] or '')!=normalize(r['street']):continue
   distance,point=min((nearest(ref,pts) for pts in o['geometry']['coordinates']),key=lambda x:x[0])
   if distance<=10:eligible.append((distance,point,id,o))
  record={k:r[k] for k in ('street_key','street','municipality','game_spaces','source_id','source_url','source_date','frame')};record.update(reference_lon_lat=ref,available_exact_source_ids=available,source_2026_archive=gate['counties'][fp]['source_url'],source_2026_archive_sha256=gate['counties'][fp]['source_sha256'])
  if eligible:
   d,pt,id,o=min(eligible,key=lambda x:x[0]);record.update(status='matched exact source ID and normalized name within 10m of established playable checkpoint; reference only',source_2026_id=id,source_2026_name=o['properties']['FULLNAME'],offset_m=round(d,6),nearest_source_lon_lat=pt,source_geometry=o['geometry'])
  else:record.update(status='held: no exact ID/name within 10m')
  results.append(record)
report=dict(reviewed='2026-12-26',source_terms=gate['terms'],source_crs='EPSG:4269',output_crs='EPSG:4326',scope='established playable checkpoint rows only; county geometry is out-of-runtime reference and can extend beyond bounds',new_identities=0,runtime_mapped=0,gameplay_verified=0,examined=len(results),matched=sum(r['status'].startswith('matched') for r in results),rows=results)
out.write_text(json.dumps(report,indent=2)+'\n')
for city in ['stl','como','jc']:
 rs=[r for r in results if r['frame']==city];print(city,len(rs),sum(r['status'].startswith('matched') for r in rs))
print('matched',report['matched'],'max_offset',max((r['offset_m'] for r in results if 'offset_m' in r),default=None))
