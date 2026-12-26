#!/usr/bin/env python3
"""Source-exact bridge/tunnel approach pairs; never route, spawn or gameplay permission."""
import collections,hashlib,itertools,json,math,sys
from pathlib import Path
import osmium
src,pbf,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def rows(p):return list(map(json.loads,p.open()))
g=json.loads((src/'gate.json').read_text());assert json.loads((src/'validation.json').read_text())['passed']
assert sha(pbf)==g['source_sha256']
for n,h in g['file_sha256'].items():assert sha(src/n)==h
nodes={r['node_id']:r['coordinates'] for r in rows(src/'nodes.jsonl')};ways={r['source_id']:r for r in rows(src/'ways.jsonl')};by_node=collections.defaultdict(list)
for e in rows(src/'edges.jsonl'):
 for n in (e['from_node'],e['to_node']):by_node[n].append(e)
def kind(tags):
 if tags.get('bridge','no') not in ('no','0','false'):return 'bridge'
 if tags.get('tunnel','no') not in ('no','0','false'):return 'tunnel'
 if tags.get('covered','no') not in ('no','0','false'):return 'covered'
 return 'surface'
pairs=[]
for n,es in sorted(by_node.items()):
 for a,b in itertools.combinations(sorted(es,key=lambda e:(e['way_id'],e['source_segment_index'])),2):
  if a['way_id']==b['way_id']:continue
  ka,kb=(kind(ways[e['way_id']]['tags']) for e in (a,b))
  if {ka,kb} not in ({'bridge','surface'},{'tunnel','surface'}):continue
  if ka=='surface':a,b=b,a;ka,kb=kb,ka
  pairs.append((n,a,b,ka))
want_ways={e['way_id'] for _,a,b,_ in pairs for e in (a,b)};want_nodes={n for n,*_ in pairs};raw={};raw_nodes={}
class Replay(osmium.SimpleHandler):
 def way(self,w):
  if w.id in want_ways:raw[w.id]=(list(x.ref for x in w.nodes),dict(w.tags))
 def node(self,n):
  if n.id in want_nodes:raw_nodes[n.id]=dict(n.tags)
Replay().apply_file(str(pbf));assert set(raw)==want_ways and set(raw_nodes)==want_nodes
restr=collections.defaultdict(list)
for r in rows(src/'restrictions.jsonl'):
 for m in r['members']:
  if m['role']=='via' and m['type']=='n':restr[m['ref']].append(r['relation_id'])
def policy(t):return {k:v for k,v in t.items() if k in ('access','vehicle','motor_vehicle','motorcar') or k.startswith(('access:','vehicle:','motor_vehicle:','motorcar:','oneway:','restriction:'))}
def leg(e,n):
 w=e['way_id'];seq,t=raw[w];i=e['source_segment_index'];a,b=seq[i:i+2];assert (a,b)==(e['from_node'],e['to_node'])
 other=b if a==n else a;direction=e['direction_evidence'];in_forward=b==n
 def matches(f):
  return direction=='explicit-bidirectional' or (direction=='explicit-forward' and f) or (direction=='explicit-reverse' and not f)
 return dict(way_id=w,source_url=ways[w]['source_url'],source_timestamp=ways[w]['source_way_timestamp'],segment_index=i,other_node=other,offline=e['offline'],name=t.get('name',''),normalized_name=ways[w]['normalized_name'],identity_keys=ways[w]['source_identity_keys'],highway=t.get('highway',''),layer=t.get('layer','0'),structure=kind(t),direction_evidence=direction,explicit_in=matches(in_forward),explicit_out=matches(not in_forward),policy=policy(t),length_m=e['length_m'])
def bend(x,n,y):
 a,b,c=nodes[x],nodes[n],nodes[y];k=math.cos(math.radians(b[1]));u=((b[0]-a[0])*k,b[1]-a[1]);v=((c[0]-b[0])*k,c[1]-b[1]);return round(math.degrees(math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])),6)
counts=collections.Counter();holds=collections.Counter();ids=set();review_ids=set();bridge_names=set();result=[]
motor={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service'}
for n,a,b,k in pairs:
 s,t=leg(a,n),leg(b,n);assert s['structure']==k and t['structure']=='surface'
 name_change=bool(s['normalized_name'] and t['normalized_name'] and s['normalized_name']!=t['normalized_name'])
 angle=bend(t['other_node'],n,s['other_node']);forward=t['explicit_in'] and s['explicit_out'];reverse=s['explicit_in'] and t['explicit_out']
 flags=[]
 if not (s['offline'] and t['offline']):flags.append('offline-boundary-held')
 if not (forward or reverse):flags.append('direction-unknown-or-conflicting-held')
 if abs(angle)>30:flags.append('deflection-over-30-degrees-held')
 if any(x['highway'].removesuffix('_link') not in motor for x in (s,t)):flags.append('non-motor-road-class-held')
 if any(':' in key or val not in ('yes','designated','permissive') for x in (s,t) for key,val in x['policy'].items()):flags.append('source-access-policy-held')
 if restr[n]:flags.append('source-turn-restriction-review-held')
 if 'barrier' in raw_nodes[n] or any(key in raw_nodes[n] for key in ('access','motor_vehicle','vehicle')):flags.append('source-node-policy-held')
 if not (s['identity_keys'] or t['identity_keys']):flags.append('no-existing-inventory-association-held')
 status='direction-tagged-approach-reference-only' if not flags else 'review-held'
 rec=dict(node_id=n,coordinates=nodes[n],structure=s,approach=t,deflection_approach_to_structure_degrees=angle,explicit_approach_to_structure=forward,explicit_structure_to_approach=reverse,source_name_change=name_change,source_turn_relation_ids=sorted(restr[n]),node_policy={key:val for key,val in raw_nodes[n].items() if key in ('barrier','access','motor_vehicle','vehicle')},status=status,hold_reasons=flags,review_only=True)
 result.append(rec);keys=set(s['identity_keys']+t['identity_keys']);ids.update(keys)
 if not flags:review_ids.update(keys)
 if k=='bridge' and s['name']:bridge_names.add(s['name'])
 counts['pairs']+=1;counts[k+'_pairs']+=1;counts['offline_pairs']+=s['offline'] and t['offline'];counts['name_change_pairs']+=name_change;counts['offline_name_change_pairs']+=name_change and s['offline'] and t['offline'];counts['reference_eligible']+=not flags;counts['held']+=bool(flags);holds.update(flags)
with (out/'approaches.jsonl').open('w') as f:
 for r in result:f.write(json.dumps(r,sort_keys=True,separators=(',',':'))+'\n')
counts.update(dict(exact_nodes=len({r['node_id'] for r in result}),distinct_bridge_source_names=len(bridge_names),existing_identity_associations=len(ids),review_eligible_identity_associations=len(review_ids),source_ways=len(raw)))
gate=dict(source=g['source'],source_date=g['source_date'],source_sha256=g['source_sha256'],terms=g['terms'],license=g['license'],input_gate_sha256=sha(src/'gate.json'),input_sha256=g['file_sha256'],reference_sha256=sha(out/'approaches.jsonl'),counts=dict(counts),holds=dict(holds),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Source-exact adjacent centerline legs, review-only. The 30-degree gate is a conservative geometry screening choice, not a road rule or lane tolerance. No verified grade, safe spawn, legal access, turn permission, collision or routing; a bridge tag ending at a shared node does not establish navigability. Name changes are observations, not aliases or merges.')
(out/'gate.json').write_text(json.dumps(gate,indent=2,sort_keys=True)+'\n');print(gate['counts'],gate['holds'])
