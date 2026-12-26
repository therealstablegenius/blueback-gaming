#!/usr/bin/env python3
"""Independent source replay, candidate uniqueness, hold policy and aggregate validation."""
import collections,hashlib,itertools,json,math,sys
from pathlib import Path
import osmium
src,pbf,out=map(Path,sys.argv[1:])
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return list(map(json.loads,p.open()))
gate=json.loads((out/'gate.json').read_text());assert sha(src/'gate.json')==gate['input_gate_sha256'] and sha(pbf)==gate['source_sha256'] and sha(out/'approaches.jsonl')==gate['reference_sha256']
for n,h in gate['input_sha256'].items():assert sha(src/n)==h
edges=read(src/'edges.jsonl');ways={r['source_id']:r for r in read(src/'ways.jsonl')};nodes={r['node_id']:r['coordinates'] for r in read(src/'nodes.jsonl')};way_ids={e['way_id'] for e in edges}
data=read(out/'approaches.jsonl');candidate_nodes={r['node_id'] for r in data};raw={};ntags={};coord={}
class Scan(osmium.SimpleHandler):
 def way(self,w):
  if w.id in way_ids:raw[w.id]=(tuple(n.ref for n in w.nodes),dict(w.tags),str(w.timestamp))
 def node(self,n):
  if n.id in candidate_nodes:ntags[n.id]=dict(n.tags);coord[n.id]=(n.location.lon,n.location.lat)
Scan().apply_file(str(pbf));assert set(raw)==way_ids and set(ntags)==candidate_nodes
def form(t):
 for key in ('bridge','tunnel','covered'):
  if t.get(key,'no') not in ('no','0','false'):return key
 return 'surface'
index=collections.defaultdict(list);eidx={}
for e in edges:
 wid=e['way_id'];i=e['source_segment_index'];a,b=raw[wid][0][i:i+2];assert (a,b)==(e['from_node'],e['to_node'])
 shape=form(raw[wid][1]);eidx[wid,i]=e
 for n in (a,b):index[n].append((shape,wid,i))
expected=set()
for n,es in index.items():
 structure=[x for x in es if x[0] in ('bridge','tunnel')];surface=[x for x in es if x[0]=='surface']
 for a,b in itertools.product(structure,surface):
  if a[1]!=b[1]:expected.add((n,a[1],a[2],b[1],b[2]))
actual=set();counts=collections.Counter();holds=collections.Counter();ids=set();elig_ids=set();names=set()
restr=collections.defaultdict(set)
for rr in read(src/'restrictions.jsonl'):
 for m in rr['members']:
  if (m['role'],m['type'])==('via','n'):restr[m['ref']].add(rr['relation_id'])
motors={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service'}
for r in data:
 n=r['node_id'];s,t=r['structure'],r['approach'];k=(n,s['way_id'],s['segment_index'],t['way_id'],t['segment_index']);assert k in expected and k not in actual;actual.add(k)
 assert r['review_only'] is True and tuple(r['coordinates'])==coord[n] and tuple(nodes[n])==coord[n]
 for leg in (s,t):
  w=leg['way_id'];e=eidx[w,leg['segment_index']];seq,tag,stamp=raw[w];a,b=seq[leg['segment_index']:leg['segment_index']+2];other=a if n==b else b
  assert leg['other_node']==other and leg['offline']==e['offline'] and leg['name']==tag.get('name','') and leg['source_timestamp']==stamp and leg['identity_keys']==ways[w]['source_identity_keys'] and leg['normalized_name']==ways[w]['normalized_name']
  assert leg['structure']==form(tag) and leg['highway']==tag.get('highway','') and leg['layer']==tag.get('layer','0')
  dr=tag.get('oneway');allowed=({True,False} if dr in ('no','0','false') else {True} if dr in ('yes','1','true') else {False} if dr=='-1' else set())
  assert leg['explicit_in']==((n==b) in allowed) and leg['explicit_out']==((n==a) in allowed) and leg['direction_evidence']==e['direction_evidence']
  assert leg['policy']=={a:b for a,b in tag.items() if a in ('access','vehicle','motor_vehicle','motorcar') or a.startswith(('access:','vehicle:','motor_vehicle:','motorcar:','oneway:','restriction:'))}
 assert s['structure'] in ('bridge','tunnel') and t['structure']=='surface'
 assert r['node_policy']=={a:b for a,b in ntags[n].items() if a in ('barrier','access','motor_vehicle','vehicle')}
 assert set(r['source_turn_relation_ids'])==restr[n]
 front=t['explicit_in'] and s['explicit_out'];back=s['explicit_in'] and t['explicit_out'];offline=s['offline'] and t['offline']
 assert (front,back)==(r['explicit_approach_to_structure'],r['explicit_structure_to_approach'])
 a,b,c=nodes[t['other_node']],nodes[n],nodes[s['other_node']];cx=math.cos(math.radians(b[1]));angle=math.degrees(math.atan2(c[1]-b[1],(c[0]-b[0])*cx)-math.atan2(b[1]-a[1],(b[0]-a[0])*cx));angle=(angle+180)%360-180
 assert abs((angle-r['deflection_approach_to_structure_degrees']+180)%360-180)<1.1e-6
 change=bool(s['normalized_name'] and t['normalized_name'] and s['normalized_name']!=t['normalized_name']);assert change==r['source_name_change']
 keys=set(s['identity_keys']+t['identity_keys']);ids.update(keys)
 flags=set(r['hold_reasons']);eligible=offline and (front or back) and abs(angle)<=30 and all(l['highway'].removesuffix('_link') in motors for l in (s,t)) and not any(':' in a or b not in ('yes','designated','permissive') for l in (s,t) for a,b in l['policy'].items()) and not restr[n] and not r['node_policy'] and bool(keys)
 assert eligible==(not flags)==(r['status']=='direction-tagged-approach-reference-only')
 if eligible:elig_ids.update(keys)
 if s['structure']=='bridge' and s['name']:names.add(s['name'])
 counts['pairs']+=1;counts[s['structure']+'_pairs']+=1;counts['offline_pairs']+=offline;counts['name_change_pairs']+=change;counts['offline_name_change_pairs']+=change and offline;counts['reference_eligible']+=eligible;counts['held']+=not eligible;holds.update(flags)
assert actual==expected
counts.update(dict(exact_nodes=len(candidate_nodes),distinct_bridge_source_names=len(names),existing_identity_associations=len(ids),review_eligible_identity_associations=len(elig_ids),source_ways=len({x for k in actual for x in (k[1],k[3])})))
assert dict(counts)==gate['counts'] and dict(holds)==gate['holds']
v=dict(passed=True,counts=dict(counts),hold_reason_counts=dict(holds),independent_source_ways=len(raw),independent_source_nodes=len(ntags),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
(out/'validation.json').write_text(json.dumps(v,indent=2,sort_keys=True)+'\n');print(v)
