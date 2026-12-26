#!/usr/bin/python3
"""Same-reference-point nearest MoDOT directional and independent TIGER centerlines."""
import collections,gzip,hashlib,json,math,re,sys
from pathlib import Path
import numpy as np
from pyproj import Transformer
pool,modot,corridor,out=map(Path,sys.argv[1:])
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
pg=json.loads((pool/'gate.json').read_text());cg=json.loads((corridor/'gate.json').read_text());assert json.loads((pool/'validation.json').read_text())['passed'] and sha(corridor/'gate.json')==pg['road_gate_sha256'] and sha(pool/'reference-pool.json')==pg['files_sha256']['reference-pool.json']
assert sha(modot)=='1ac1b067ba173f5bc2f4a6e7c9fa5bf304b1b3a326dc7bf0cb6f431dbfaa888e'
tx=Transformer.from_crs(4326,26915,always_xy=True);back=Transformer.from_crs(26915,4326,always_xy=True)
def segs(lines):
 a=[];b=[];meta=[]
 for key,p in lines:
  ll=np.array(p); x,y=tx.transform(ll[:,0],ll[:,1]); xy=np.array([x,y]).T
  for i,(v,w) in enumerate(zip(xy,xy[1:])):
   if not np.array_equal(v,w):a.append(v);b.append(w);meta.append((key,i))
 a=np.array(a);b=np.array(b);d=b-a;return (a,d,np.sum(d*d,axis=1),meta)
md=json.loads(modot.read_text());assert md['spatialReference']['wkid']==4326
directions={}
for f in md['features']:
 p=f['attributes'];assert p['DIRECTION'] in ('E','W') and p['OBJECTID'] in (387973,388508)
 directions[p['DIRECTION']]=segs([((p['OBJECTID'],j),line) for j,line in enumerate(f['geometry']['paths'])])
assert set(directions)=={'E','W'}
lines=[]
for c in cg['chunks']:
 p=corridor/c['file'];assert sha(p)==c['sha256']
 for f in json.load(gzip.open(p,'rt'))['features']:
  v=f['properties']
  if v['MTFCC']=='S1100' and re.sub(r'[^A-Z0-9]','',str(v.get('FULLNAME','')).upper())=='I70':
   g=f['geometry'];parts=[g['coordinates']] if g['type']=='LineString' else g['coordinates']
   lines.extend([((v['LINEARID'],c.get('countyFips',p.name[:5]),j),part) for j,part in enumerate(parts)])
tiger=segs(lines)
def nearest(p,g):
 a,d,n,meta=g;u=np.clip(np.sum((p-a)*d,axis=1)/n,0.,1.);q=a+d*u[:,None];sq=np.sum((q-p)**2,axis=1);i=int(np.argmin(sq));return q[i],math.sqrt(sq[i]),meta[i],d[i]/math.sqrt(n[i]),u[i]
def loc(p):return [round(v,9) for v in back.transform(*p)]
records=[];counts=collections.Counter();flags=collections.Counter()
for r in json.loads((pool/'reference-pool.json').read_text()):
 p=np.array(tx.transform(r['lon'],r['lat']));m={};v={}
 for direction,g in directions.items():
  q,dist,(key,i),vec,u=nearest(p,g);q2,off,(tid,j),_,_=nearest(q,tiger)
  m[direction]=dict(modot_object_id=key[0],modot_path_index=key[1],modot_segment_index=i,modot_fraction=round(float(u),9),projected_lon_lat=loc(q),reference_offset_m=round(dist,6),tiger_id=tid[0],tiger_county_fips=tid[1],tiger_offset_m=round(off,6));v[direction]=(q,vec)
 sep=float(np.linalg.norm(v['E'][0]-v['W'][0]));angle=math.degrees(math.acos(float(np.clip(np.dot(v['E'][1],v['W'][1]),-1,1))))
 held=[]
 if sep>=50:held.append('same-point-projection-separation-ge50m-held')
 if angle<150:held.append('direction-tangent-angle-lt150deg-held')
 if max(x['tiger_offset_m'] for x in m.values())>15:held.append('tiger-offset-gt15m-held')
 if m['E']['tiger_id']==m['W']['tiger_id']:held.append('same-independent-source-id-held')
 if max(x['reference_offset_m'] for x in m.values())>50:held.append('reference-projection-offset-gt50m-held')
 counts['screened_reference_points']+=1;counts['separation_lt50m']+=sep<50;counts['both_tiger_offsets_le15m']+=max(x['tiger_offset_m'] for x in m.values())<=15;counts['distinct_tiger_ids']+=m['E']['tiger_id']!=m['W']['tiger_id'];counts['review_eligible']+=not held;flags.update(held)
 records.append(dict(id=r['id'],mile=r['mile'],reference_lon_lat=[r['lon'],r['lat']],directions=m,projection_separation_m=round(sep,6),direction_tangent_angle_deg=round(angle,6),review_flags=held,reference_only=True,runtime_mapped=False,gameplay_verified=False))
g=dict(version=1,source_pool_sha256=sha(pool/'reference-pool.json'),modot_source_sha256=sha(modot),census_gate_sha256=sha(corridor/'gate.json'),source_date='2026-12-25',census_source_release=cg['sourceRelease'],source_crs='EPSG:26915',modot_url='https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer/1',census_source='https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html',counts=dict(counts),review_flags=dict(flags),max_projection_separation_m=max(x['projection_separation_m'] for x in records),median_projection_separation_m=float(np.median([x['projection_separation_m'] for x in records])),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Independent nearest projections from the SAME reference point. Separation is neither perpendicular lane width nor proof of carriageway clearance. Local tangent and offset thresholds are conservative review only, not survey, grade, legal access, routing, game activation or safe spawn certification.',rows=records)
out.write_text(json.dumps(g,indent=2)+'\n');print(g['counts'],g['review_flags'],g['median_projection_separation_m'],g['max_projection_separation_m'])
