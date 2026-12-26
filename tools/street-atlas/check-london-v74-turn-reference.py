#!/usr/bin/env python3
"""Independently replay raw member roles, policy tags, edge pairs and hold gate."""
import collections,hashlib,json,math,sys
from pathlib import Path
import osmium
src,pbf,out=map(Path,sys.argv[1:])
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def lines(p):return list(map(json.loads,p.open()))
g=json.loads((out/'gate.json').read_text());assert sha(pbf)==g['source_sha256'] and sha(src/'gate.json')==g['input_gate_sha256'] and sha(out/'turn-reference.jsonl')==g['reference_sha256']
for n,h in g['input_sha256'].items():assert sha(src/n)==h
rows={r['relation_id']:r for r in lines(out/'turn-reference.jsonl')}
src_rel={r['relation_id']:r for r in lines(src/'restrictions.jsonl')};assert set(rows)==set(src_rel)
nodes={r['node_id']:r['coordinates'] for r in lines(src/'nodes.jsonl')}
edges=lines(src/'edges.jsonl');ways={r['source_id']:r for r in lines(src/'ways.jsonl')}
wanted={m['ref'] for r in rows.values() for m in r['members'] if m['type']=='w'};raw={};seen=set()
class Replay(osmium.SimpleHandler):
 def way(self,w):
  if w.id in wanted:raw[w.id]=(list(n.ref for n in w.nodes),dict(w.tags))
 def relation(self,r):
  if r.id not in rows:return
  row=rows[r.id];seen.add(r.id);assert row['source_timestamp']==str(r.timestamp)
  assert row['members']==[dict(type=m.type,role=m.role,ref=m.ref) for m in r.members]
  assert row['tags']=={k:v for k,v in dict(r.tags).items() if k=='type' or k=='except' or k.startswith('restriction')}
Replay().apply_file(str(pbf));assert seen==set(rows) and set(raw)==wanted
counts=collections.Counter();holds=collections.Counter()
for rid,r in rows.items():
 assert r['review_only'] and r['members']==src_rel[rid]['members']
 a=[m['ref'] for m in r['members'] if (m['role'],m['type'])==('from','w')]
 b=[m['ref'] for m in r['members'] if (m['role'],m['type'])==('to','w')]
 n=[m['ref'] for m in r['members'] if (m['role'],m['type'])==('via','n')]
 simple=len(a)==len(b)==len(n)==1 and len(r['members'])==3
 expected_policy={str(w):{k:v for k,v in raw[w][1].items() if k.startswith(('oneway:','access:','vehicle:','motor_vehicle:','motorcar:','restriction:')) or k in ('access','vehicle','motor_vehicle','motorcar')} for w in set(a+b)}
 assert expected_policy==r['member_way_policy_tags']
 found=[]
 if simple:
  def endpoint(w,incoming):
   out=[]
   for e in edges:
    if e['way_id']!=w or n[0] not in (e['from_node'],e['to_node']):continue
    seq,t=raw[w];i=e['source_segment_index'];x,y=seq[i:i+2];assert (x,y)==(e['from_node'],e['to_node'])
    f=(y==n[0]) if incoming else (x==n[0]);tag=e['direction_evidence'];direction='unknown-held'
    if tag=='explicit-bidirectional':assert t['oneway'] in ('no','0','false');direction='explicit-match'
    elif tag=='explicit-forward':assert t['oneway'] in ('yes','1','true');direction='explicit-match' if f else 'explicit-contradiction'
    elif tag=='explicit-reverse':assert t['oneway']=='-1';direction='explicit-match' if not f else 'explicit-contradiction'
    out.append(dict(way_id=w,segment_index=i,other_node=x if y==n[0] else y,forward=f,direction_status=direction,offline=e['offline'],structure_tagged=e['structure_tagged']))
   return sorted(out,key=lambda x:(x['segment_index'],x['other_node']))
  incoming=endpoint(a[0],True);outgoing=endpoint(b[0],False)
  assert incoming==r['from_legs'] and outgoing==r['to_legs']
  for i in incoming:
   for j in outgoing:
    if 'explicit-contradiction' in (i['direction_status'],j['direction_status']):continue
    def grade(w):return tuple(raw[w][1].get(k,v) for k,v in [('layer','0'),('bridge','no'),('tunnel','no'),('covered','no')])
    x,y,z=nodes[i['other_node']],nodes[n[0]],nodes[j['other_node']]
    c=math.cos(math.radians(y[1]));theta=lambda f,t:math.atan2(t[1]-f[1],(t[0]-f[0])*c)
    deflect=math.degrees(theta(y,z)-theta(x,y));deflect=(deflect+180)%360-180
    rec=dict(from_leg=i,to_leg=j,offline=i['offline'] and j['offline'],explicit_both=i['direction_status']==j['direction_status']=='explicit-match',same_tagged_structure=grade(a[0])==grade(b[0]))
    found.append(rec);p=r['compatible_pairs'][len(found)-1]
    assert all(p[k]==v for k,v in rec.items())
    assert abs((p['deflection_degrees']-deflect+180)%360-180)<.0000011
 assert len(found)==len(r['compatible_pairs'])
 eligible=simple and len(found)==1 and found[0]['offline'] and found[0]['explicit_both'] and found[0]['same_tagged_structure'] and set(r['tags'])=={'type','restriction'} and r['tags']['restriction'] in {'no_left_turn','no_right_turn','no_straight_on','no_u_turn','only_left_turn','only_right_turn','only_straight_on','only_u_turn'} and src_rel[rid]['all_way_members_have_query_segments'] and src_rel[rid]['via_nodes_in_query_graph'] and not any(':' in k or v not in ('yes','designated','permissive') for p in expected_policy.values() for k,v in p.items())
 assert eligible==(r['status']=='exact-single-offline-directed-pair-reference')==(not r['hold_reasons'])
 counts['relations']+=1;counts['simple_member_shapes']+=simple;counts['exact_node_pair_relations']+=bool(found);counts['exact_node_pair_count']+=len(found);counts['offline_pair_relations']+=any(p['offline'] for p in found);counts['explicit_offline_pair_relations']+=any(p['offline'] and p['explicit_both'] for p in found);counts['reference_eligible']+=eligible;counts['held']+=not eligible
 holds.update(r['hold_reasons'])
assert dict(counts)==g['counts'] and dict(holds)==g['holds']
v=dict(passed=True,counts=dict(counts),hold_reason_counts=dict(holds),independent_source_relations=len(seen),independent_member_ways=len(raw),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
(out/'validation.json').write_text(json.dumps(v,indent=2,sort_keys=True)+'\n');print(v)
