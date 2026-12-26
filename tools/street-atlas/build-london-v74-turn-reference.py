#!/usr/bin/env python3
"""Resolve exact source member-leg geometry; no inferred access or runtime enforcement."""
import collections, hashlib, json, math, sys
import osmium
from pathlib import Path
src,pbf,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(name):return list(map(json.loads,(src/name).open()))
g=json.loads((src/'gate.json').read_text());assert json.loads((src/'validation.json').read_text())['passed']
for n,h in g['file_sha256'].items():assert sha(src/n)==h
assert sha(pbf)==g['source_sha256']
nodes={r['node_id']:r['coordinates'] for r in read('nodes.jsonl')}
ways={r['source_id']:r for r in read('ways.jsonl')}
edges=read('edges.jsonl');relations=read('restrictions.jsonl')
# Re-read complete policy tags for the relation member ways, not only curated edge tags.
wanted={m['ref'] for r in relations for m in r['members'] if m['type']=='w'};policy={}
class Policy(osmium.SimpleHandler):
 def way(self,w):
  if w.id in wanted:
   policy[w.id]={t.k:t.v for t in w.tags if t.k.startswith(('oneway:','access:','vehicle:','motor_vehicle:','motorcar:','restriction:')) or t.k in ('access','vehicle','motor_vehicle','motorcar')}
Policy().apply_file(str(pbf));assert wanted<=set(policy)
by_way_node=collections.defaultdict(list)
for e in edges:
 for n in (e['from_node'],e['to_node']):by_way_node[e['way_id'],n].append(e)
def legs(w,n,incoming):
 result=[]
 for e in by_way_node[w,n]:
  a,b=e['from_node'],e['to_node'];other=b if a==n else a
  forward=(b==n) if incoming else (a==n);tag=e['direction_evidence']
  if tag=='explicit-forward':status='explicit-match' if forward else 'explicit-contradiction'
  elif tag=='explicit-reverse':status='explicit-match' if not forward else 'explicit-contradiction'
  elif tag=='explicit-bidirectional':status='explicit-match'
  else:status='unknown-held'
  result.append(dict(way_id=w,segment_index=e['source_segment_index'],other_node=other,forward=forward,direction_status=status,offline=e['offline'],structure_tagged=e['structure_tagged']))
 return sorted(result,key=lambda x:(x['segment_index'],x['other_node']))
def sig(w):
 t=ways[w]['tags'];return [t.get(k,v) for k,v in [('layer','0'),('bridge','no'),('tunnel','no'),('covered','no')]]
def deflection(x,n,y):
 a,b,c=nodes[x],nodes[n],nodes[y];k=math.cos(math.radians(b[1]))
 u=((b[0]-a[0])*k,b[1]-a[1]);v=((c[0]-b[0])*k,c[1]-b[1])
 return round(math.degrees(math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])),6)
known={'no_left_turn','no_right_turn','no_straight_on','no_u_turn','only_left_turn','only_right_turn','only_straight_on','only_u_turn'}
stats=collections.Counter();holds=collections.Counter();rows=[]
for r in relations:
 m=r['members'];tags=r['tags'];rid=r['relation_id'];a=[x['ref'] for x in m if x['role']=='from' and x['type']=='w'];b=[x['ref'] for x in m if x['role']=='to' and x['type']=='w'];v=[x['ref'] for x in m if x['role']=='via' and x['type']=='n']
 reasons=[];pairs=[];incoming=[];outgoing=[];via=v[0] if len(v)==1 else None
 if len(a)!=1 or len(b)!=1 or len(v)!=1 or len(m)!=3:reasons.append('complex-member-chain-held')
 if tags.get('restriction') not in known:reasons.append('unsupported-or-mode-only-restriction-held')
 if any(k not in ('type','restriction') for k in tags):reasons.append('exception-or-mode-or-conditional-held')
 if not r['all_way_members_have_query_segments'] or not r['via_nodes_in_query_graph']:reasons.append('query-boundary-or-missing-member-held')
 member_policy={str(w):policy[w] for w in sorted(set(a+b))}
 if any(k.find(':')>=0 or val not in ('yes','designated','permissive') for p in member_policy.values() for k,val in p.items()):reasons.append('member-way-policy-held')
 if len(a)==len(b)==len(v)==1 and len(m)==3:
  incoming=legs(a[0],via,True);outgoing=legs(b[0],via,False)
  for f in incoming:
   for t in outgoing:
    if f['direction_status']=='explicit-contradiction' or t['direction_status']=='explicit-contradiction':continue
    pairs.append(dict(from_leg=f,to_leg=t,offline=f['offline'] and t['offline'],explicit_both=f['direction_status']==t['direction_status']=='explicit-match',same_tagged_structure=sig(a[0])==sig(b[0]),deflection_degrees=deflection(f['other_node'],via,t['other_node'])))
  if not pairs:reasons.append('no-compatible-exact-node-pair-held')
  if len(pairs)>1:reasons.append('ambiguous-member-legs-held')
  if len(pairs)==1:
   p=pairs[0]
   if not p['offline']:reasons.append('offline-boundary-held')
   if not p['explicit_both']:reasons.append('unknown-direction-held')
   if not p['same_tagged_structure']:reasons.append('mixed-tagged-grade-held')
 status='exact-single-offline-directed-pair-reference' if not reasons else 'review-held'
 rows.append(dict(relation_id=rid,source_url=r['source_url'],source_timestamp=r['source_timestamp'],tags=tags,members=m,via_node=via,member_way_policy_tags=member_policy,from_legs=incoming,to_legs=outgoing,compatible_pairs=pairs,status=status,hold_reasons=reasons,review_only=True))
 stats['relations']+=1;stats['simple_member_shapes']+=len(a)==len(b)==len(v)==1 and len(m)==3;stats['exact_node_pair_relations']+=bool(pairs);stats['exact_node_pair_count']+=len(pairs);stats['offline_pair_relations']+=any(p['offline'] for p in pairs);stats['explicit_offline_pair_relations']+=any(p['offline'] and p['explicit_both'] for p in pairs);stats['reference_eligible']+=not reasons;stats['held']+=bool(reasons)
 for r in reasons:holds[r]+=1
with (out/'turn-reference.jsonl').open('w') as f:
 for row in rows:f.write(json.dumps(row,sort_keys=True,separators=(',',':'))+'\n')
gate=dict(source=g['source'],source_date=g['source_date'],source_sha256=g['source_sha256'],terms=g['terms'],license=g['license'],input_gate_sha256=sha(src/'gate.json'),input_sha256=g['file_sha256'],reference_sha256=sha(out/'turn-reference.jsonl'),counts=dict(stats),holds=dict(holds),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Explicit OSM member-leg geometry only. Deflection describes source centerline vectors, not a legal movement or steering path. No inferred oneway, access, grade, lane, junction clearance or enforcement. Mixed tags, ambiguities, complex via ways and conditional/exception restrictions held; even eligible rows require independent access/grade/routing validation and authorization before activation.')
(out/'gate.json').write_text(json.dumps(gate,indent=2,sort_keys=True)+'\n');print(gate['counts'],gate['holds'])
