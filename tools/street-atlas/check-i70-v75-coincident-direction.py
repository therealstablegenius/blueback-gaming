#!/usr/bin/python3
"""Independent OGR geometry-distance and scalar chosen-segment replay."""
import collections,gzip,hashlib,json,math,re,sys
from pathlib import Path
from osgeo import ogr,osr
pool,modot,corridor,report,out=map(Path,sys.argv[1:])
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
g=json.loads(report.read_text());assert sha(pool/'reference-pool.json')==g['source_pool_sha256'] and sha(modot)==g['modot_source_sha256'] and sha(corridor/'gate.json')==g['census_gate_sha256']
pg=json.loads((pool/'gate.json').read_text());cg=json.loads((corridor/'gate.json').read_text());assert pg['road_gate_sha256']==sha(corridor/'gate.json')
src=osr.SpatialReference();src.ImportFromEPSG(4326);src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);dst=osr.SpatialReference();dst.ImportFromEPSG(26915);dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(src,dst);back=osr.CoordinateTransformation(dst,src)
def metric(p):return tx.TransformPoint(*p[:2])[:2]
def geometry(points):
 l=ogr.Geometry(ogr.wkbLineString)
 for p in points:l.AddPoint_2D(*p)
 return l
def point(p):
 l=ogr.Geometry(ogr.wkbPoint);l.AddPoint_2D(*p);return l
def project(p,a,b):
 dx,dy=(b[0]-a[0],b[1]-a[1]);d=dx*dx+dy*dy;assert d>0
 f=max(0.,min(1.,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d));q=(a[0]+f*dx,a[1]+f*dy);return f,q,(dx/math.sqrt(d),dy/math.sqrt(d))
m={}
for f in json.loads(modot.read_text())['features']:
 a=f['attributes'];paths=[[metric(x) for x in path] for path in f['geometry']['paths']];m[a['DIRECTION']]=(a['OBJECTID'],paths,[geometry(path) for path in paths])
t=[]
for c in cg['chunks']:
 p=corridor/c['file'];assert sha(p)==c['sha256']
 for f in json.load(gzip.open(p,'rt'))['features']:
  prop=f['properties']
  if prop['MTFCC']=='S1100' and re.sub(r'[^A-Z0-9]','',str(prop.get('FULLNAME','')).upper())=='I70':
   shape=f['geometry'];ls=[shape['coordinates']] if shape['type']=='LineString' else shape['coordinates'];t.extend([(prop['LINEARID'],c.get('countyFips',p.name[:5]),geometry([metric(v) for v in l])) for l in ls])
refs={r['id']:r for r in json.loads((pool/'reference-pool.json').read_text())};assert set(refs)=={r['id'] for r in g['rows']} and len(g['rows'])==len(refs)==505
count=collections.Counter();flags=collections.Counter()
for r in g['rows']:
 z=refs[r['id']];assert z['mile']==r['mile'] and [z['lon'],z['lat']]==r['reference_lon_lat'] and r['reference_only'] and not r['runtime_mapped'] and not r['gameplay_verified']
 p=metric(r['reference_lon_lat']);pv=point(p);q={};vec={}
 for d,x in r['directions'].items():
  oid,paths,full=m[d];assert x['modot_object_id']==oid
  path=paths[x['modot_path_index']];a,b=path[x['modot_segment_index']:x['modot_segment_index']+2];f,q[d],vec[d]=project(p,a,b)
  assert abs(f-x['modot_fraction'])<1.1e-9
  dist=math.dist(p,q[d]);assert abs(dist-x['reference_offset_m'])<.000002 and abs(dist-min(pv.Distance(l) for l in full))<.000002
  ll=back.TransformPoint(*q[d])[:2];assert max(abs(v-w) for v,w in zip(ll,x['projected_lon_lat']))<1.1e-9
  qv=point(q[d]);near=min(l.Distance(qv) for _,_,l in t)
  same=min(l.Distance(qv) for a,b,l in t if a==x['tiger_id'] and b==x['tiger_county_fips'])
  assert abs(near-same)<.000002 and abs(near-x['tiger_offset_m'])<.000002
 sep=math.dist(q['E'],q['W']);angle=math.degrees(math.acos(max(-1,min(1,sum(a*b for a,b in zip(vec['E'],vec['W']))))))
 assert abs(sep-r['projection_separation_m'])<.000002 and abs(angle-r['direction_tangent_angle_deg'])<.000002
 mm=r['directions'];offs=max(v['tiger_offset_m'] for v in mm.values());distinct=mm['E']['tiger_id']!=mm['W']['tiger_id'];expected=[]
 if sep>=50:expected.append('same-point-projection-separation-ge50m-held')
 if angle<150:expected.append('direction-tangent-angle-lt150deg-held')
 if offs>15:expected.append('tiger-offset-gt15m-held')
 if not distinct:expected.append('same-independent-source-id-held')
 if max(v['reference_offset_m'] for v in mm.values())>50:expected.append('reference-projection-offset-gt50m-held')
 assert expected==r['review_flags'];flags.update(expected);count['screened_reference_points']+=1;count['separation_lt50m']+=sep<50;count['both_tiger_offsets_le15m']+=offs<=15;count['distinct_tiger_ids']+=distinct;count['review_eligible']+=not expected
assert dict(count)==g['counts'] and dict(flags)==g['review_flags']
v=dict(passed=True,counts=dict(count),review_flags=dict(flags),independent_tiger_line_parts=len(t),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
out.write_text(json.dumps(v,indent=2)+'\n');print(v)
