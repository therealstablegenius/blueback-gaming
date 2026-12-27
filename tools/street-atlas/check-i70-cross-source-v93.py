"""Read-only comparison of MoDOT route samples with bounded TIGER/Line 2026 I-70 reference ways."""
from pathlib import Path
import re,math,json,gzip,sys,collections,hashlib
route,root,out=map(Path,sys.argv[1:])
coords=[tuple(map(float,x)) for x in re.findall(r'^\s*\[([\d.]+),(-[\d.]+),([\d.]+)\],?\s*$',route.read_text(),re.M)]
assert len(coords)==1002
ways=[];named=collections.Counter()
for p in root.glob('*.geojson.gz'):
 for f in json.load(gzip.open(p))['features']:
  t=f['properties'];name=t.get('FULLNAME') or '';cls=t.get('MTFCC');namekey=re.sub(r'[^a-z0-9]','',name.lower())
  if cls=='S1100':named[name]+=1
  if cls!='S1100' or namekey not in ('i70','interstate70'):continue
  g=f['geometry'];parts=[g['coordinates']] if g['type']=='LineString' else g['coordinates']
  for part in parts:
   for a,b in zip(part,part[1:]):
    ways.append((t['LINEARID'],a,b))
assert ways
# Geographic comparison per-sample in local tangent approximation. Excludes ramps and alternative highway labels.
def distance(a,b,lat,lon):
 k=111320*math.cos(math.radians(lat))
 x,z=(a[0]-lon)*k,(a[1]-lat)*111132
 dx,dz=(b[0]-a[0])*k,(b[1]-a[1])*111132
 den=dx*dx+dz*dz;t=0 if den==0 else min(1,max(0,-(x*dx+z*dz)/den))
 return math.hypot(x+t*dx,z+t*dz)
rows=[]
for mi,lon,lat in coords:
 # Centerlines may be paired carriageways; choose closest edge from explicitly named primary geometry only.
 d,id_=min((distance(a,b,lat,lon),i) for i,a,b in ways)
 rows.append(dict(mile=mi,lon=lon,lat=lat,nearest_tiger_source_id=id_,nearest_offset_m=round(d,3)))
a=sorted(r['nearest_offset_m'] for r in rows)
out.write_text(json.dumps(dict(route_sha256=hashlib.file_digest(route.open('rb'),'sha256').hexdigest(),source_gate_sha256=hashlib.file_digest((root/'gate.json').open('rb'),'sha256').hexdigest(),route_samples=len(rows),tiger_named_primary_ways=len({i for i,a,b in ways}),tiger_primary_edges=len(ways),offsets_m=dict(p50=a[int(.5*(len(a)-1))],p95=a[int(.95*(len(a)-1))],max=max(a)),within_25m=sum(x<=25 for x in a),within_50m=sum(x<=50 for x in a),within_100m=sum(x<=100 for x in a),above100m=[r for r in rows if r['nearest_offset_m']>100],rows=rows,limits='MoDOT averaged route samples vs nearest explicitly named TIGER primary edge in previously bounded reference corridor. Different vintages/geometry representations, no survey, drivable route, grade, or safe spawn claim. Large offsets may indicate source/name/corridor gaps; no speculative edits.'),indent=2)+'\n')
print(len(rows),len(ways),a[int(.5*(len(a)-1))],a[int(.95*(len(a)-1))],max(a),sum(x<=100 for x in a))
