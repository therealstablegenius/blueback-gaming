"""Independent adjacency-edge enumeration and geometric replay of bridge contact records."""
import sys,pathlib,json,gzip,hashlib,collections,math
from pyproj import Geod
src,prev,out=map(pathlib.Path,sys.argv[1:4]);load=lambda p:json.loads(p.read_text())
with gzip.open(src/'london121-all-source-ways.jsonl.gz','rt') as f:ways={r['id']:r for r in map(json.loads,f)}
prior={(r['bridge_way'],r['contact_way'],r['node']):r for r in load(prev/'london123-endpoint-contacts.json')}
dest=out/'london124-contact-orientation.json';rows=load(dest);summary=load(out/'london124-summary.json')
assert hashlib.sha256(dest.read_bytes()).hexdigest()==summary['output_sha256']
assert len(rows)==len(prior)==555
G=Geod(ellps='WGS84')
def directed(w,n):
 ns=w['nodes'];tag=w['tags'].get('oneway')
 if ns.count(n)!=1:return None
 if tag not in {'yes','no','-1'}:return None
 f=set(zip(ns,ns[1:]));rev={(b,a) for a,b in f}
 ds=f if tag=='yes' else rev if tag=='-1' else f|rev
 return ({a for a,b in ds if b==n},{b for a,b in ds if a==n})
def expect(a,b):
 return None if a is None or b is None else bool(a[0] and b[1])
states=collections.Counter();angles=0;legs=0
for r in rows:
 i,j,n=r['bridge_way'],r['contact_way'],r['node'];old=prior.pop((i,j,n));assert old['source_urls']==r['source_urls'] and old['wgs84']==r['wgs84'] and old['name_change']==r['name_change']
 a,b=directed(ways[i],n),directed(ways[j],n);x,y=expect(a,b),expect(b,a)
 assert r['bridge_to_contact']==x and r['contact_to_bridge']==y
 state='held_unknown' if x is None else 'tag_compatible_some_direction' if x or y else 'tag_opposed_both_directions'
 assert r['orientation_state']==state;states[state]+=1
 for k,id in [('bridge',i),('contact',j)]:
  w=ways[id];ns=w['nodes'];cs=w['coordinates'];data=r[k];assert data['tag']==w['tags'].get('oneway') and data['node_occurrences']==ns.count(n)
  if ns.count(n)!=1:assert not data['legs'];continue
  z=ns.index(n);expected=[t for t in range(len(ns)) if abs(t-z)==1]
  assert [ns[t] for t in expected]==[l['neighbor_node'] for l in data['legs']]
  for t,l in zip(expected,data['legs']):
   assert cs[t]==l['neighbor_wgs84']
   forward,back,d=G.inv(*cs[t],*cs[z]);assert abs(l['segment_length_m']-d)<.000001
   if d>0:
    assert abs((back%360)-l['away_bearing_deg'])<.000001;legs+=1
   else:assert l['away_bearing_deg'] is None
  if directed(w,n) is not None:
   inc,ou=directed(w,n);assert {l['neighbor_node'] for l in data['legs'] if l['incoming']}==inc and {l['neighbor_node'] for l in data['legs'] if l['outgoing']}==ou
  else:assert all(l['incoming'] is None and l['outgoing'] is None for l in data['legs'])
 for k1,k2,k in [('bridge','contact','bridge_to_contact_angles'),('contact','bridge','contact_to_bridge_angles')]:
  expected={(a['neighbor_node'],b['neighbor_node']):(a,b) for a in r[k1]['legs'] for b in r[k2]['legs']}
  assert len(r[k])==len(expected)
  for l in r[k]:
   a,b=expected.pop((l['from_neighbor'],l['to_neighbor']))
   p,q=a['away_bearing_deg'],b['away_bearing_deg']
   if p is None or q is None:assert l['deflection_deg'] is None
   else:
    # angle between reversed incoming and outgoing vectors, independent trig.
    expected_angle=math.degrees(math.acos(max(-1,min(1,-math.cos(math.radians(p-q))))))
    assert abs(l['deflection_deg']-expected_angle)<.000002
    angles+=1
   assert l['tag_only_compatible']==(None if a['incoming'] is None or b['outgoing'] is None else a['incoming'] and b['outgoing'])
 assert r['reference_only'] and not r['legal_route_verified'] and not r['gameplay_verified']
assert not prior and dict(states)==summary['states'] and legs==summary['leg_bearings']
result=dict(status='pass',contact_records=len(rows),local_leg_bearings=legs,tangent_angle_records=angles,states=dict(states),method='Independent forward/reverse directed edge sets, swapped geodesic inverse, vector-angle dot-product replay; no routing validation')
(out/'validation-london124.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
