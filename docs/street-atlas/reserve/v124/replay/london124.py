"""Bridge contact geometry & explicit way-orientation screening, NOT legal routing."""
import json,gzip,hashlib,pathlib,sys,collections,math
from pyproj import Geod
src,prev,out=map(pathlib.Path,sys.argv[1:4]);out.mkdir(exist_ok=True,parents=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
s=load(prev/'london123-summary.json');p=src/'london121-all-source-ways.jsonl.gz';assert sha(p)==s['input_geometry_sha256']
q=prev/'london123-endpoint-contacts.json';assert sha(q)==next(r['sha256'] for r in s['files'] if r['path']==q.name)
with gzip.open(p,'rt') as f:ways={r['id']:r for r in map(json.loads,f)}
G=Geod(ellps='WGS84')
def legs(w,node):
 ns=w['nodes'];cs=w['coordinates'];tag=w['tags'].get('oneway');idx=[i for i,n in enumerate(ns) if n==node];assert idx
 if len(idx)!=1:return dict(tag=tag,node_occurrences=len(idx),state='repeated_node_held',legs=[])
 i=idx[0];out=[]
 for step in [-1,1]:
  j=i+step
  if not 0<=j<len(ns):continue
  az,back,d=G.inv(*cs[i],*cs[j])
  # Zero-length adjacent edge cannot supply a tangent. Do not invent one.
  outgoing=None if tag not in ('yes','no','-1') else tag=='no' or (tag=='yes' if step==1 else tag=='-1')
  incoming=None if outgoing is None else tag=='no' or not outgoing
  out.append(dict(neighbor_node=ns[j],neighbor_wgs84=cs[j],side='next' if step==1 else 'previous',outgoing=outgoing,incoming=incoming,away_bearing_deg=round(az%360,6) if d>0 else None,segment_length_m=round(d,6)))
 return dict(tag=tag,node_occurrences=1,state='explicit' if tag in ('yes','no','-1') else 'unknown_missing_or_other',legs=out)
def turn(a,b):
 # Relative tangent deflection; straight = zero; not road maneuver validation.
 if a['away_bearing_deg'] is None or b['away_bearing_deg'] is None:return None
 return round(abs((b['away_bearing_deg']-(a['away_bearing_deg']+180)+180)%360-180),6)
def pair(a,b):
 if a['state']!='explicit' or b['state']!='explicit':return None
 return any(x['incoming'] and y['outgoing'] for x in a['legs'] for y in b['legs'])
outrows=[]
for r in load(q):
 i,j,n=r['bridge_way'],r['contact_way'],r['node'];a=legs(ways[i],n);b=legs(ways[j],n);assert all(tuple(ways[k]['coordinates'][ways[k]['nodes'].index(n)])==tuple(r['wgs84']) for k in [i,j])
 x,y=pair(a,b),pair(b,a)
 state='held_unknown' if x is None or y is None else 'tag_compatible_some_direction' if x or y else 'tag_opposed_both_directions'
 def angles(a,b):return [dict(from_neighbor=i['neighbor_node'],to_neighbor=j['neighbor_node'],deflection_deg=turn(i,j),tag_only_compatible=None if i['incoming'] is None or j['outgoing'] is None else i['incoming'] and j['outgoing']) for i in a['legs'] for j in b['legs']]
 outrows.append(dict(bridge_way=i,contact_way=j,node=n,wgs84=r['wgs84'],source_urls=r['source_urls'],bridge_name=r['bridge_name'],contact_name=r['contact_name'],name_change=r['name_change'],explicit_layer_difference=r['explicit_layer_difference'],bridge=a,contact=b,bridge_to_contact=x,contact_to_bridge=y,orientation_state=state,bridge_to_contact_angles=angles(a,b),contact_to_bridge_angles=angles(b,a),reference_only=True,legal_route_verified=False,gameplay_verified=False))
dest=out/'london124-contact-orientation.json';dest.write_text(json.dumps(outrows,sort_keys=True,separators=(',',':'))+'\n')
count=collections.Counter(r['orientation_state'] for r in outrows);named=collections.Counter(r['orientation_state'] for r in outrows if r['name_change'])
summary=dict(source=s['source'],source_date=s['source_date'],source_sha256=s['source_sha256'],license=s['license'],terms=s['terms'],oneway_reference='https://wiki.openstreetmap.org/wiki/Key:oneway',input_way_cache_sha256=sha(p),input_contact_sha256=sha(q),contact_count=len(outrows),states=dict(count),named_change_states=dict(named),explicit_layer_difference=sum(r['explicit_layer_difference'] for r in outrows),leg_bearings=sum(l['away_bearing_deg'] is not None for r in outrows for k in ('bridge','contact') for l in r[k]['legs']),output_sha256=sha(dest),new_playable=0,runtime_mapped=0,gameplay_verified=0,scope='Only retained explicit oneway=yes/no/-1 tags and local geodesic tangents. Missing tags, repeated nodes held. No access, turn restrictions, conditional/dedicated lane exceptions, legal driving, grade or physical position validation; no inferred turns or activation.')
(out/'london124-summary.json').write_text(json.dumps(summary,indent=2,sort_keys=True)+'\n');print(json.dumps(summary,indent=2))
