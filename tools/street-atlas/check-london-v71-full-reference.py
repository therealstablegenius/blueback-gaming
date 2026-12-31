#!/usr/bin/env python3
"""Independent reference package validation; identities never promoted to gameplay."""
import collections,csv,hashlib,json,math,sys
from pathlib import Path
root,atlas=map(Path,sys.argv[1:]);g=json.loads((root/'gate.json').read_text());existing=json.loads((root/'existing-identities.json').read_text());candidates=json.loads((root/'unmatched-name-candidates.json').read_text())
base={r['street_key']:r for r in csv.DictReader(atlas.open())};assert len(base)==len(existing)==g['existing_identity_count']==976
refs={};topology={};length=collections.Counter();parts=collections.Counter();byclass=collections.Counter()
def find(a):
 if a not in topology:topology[a]=a
 while topology[a]!=a:topology[a]=topology[topology[a]];a=topology[a]
 return a
def check_lines(ls,b):
 total=0
 for l in ls:
  assert len(l)>1 and len(set(map(tuple,l)))>1
  assert all(b[0]-1e-9<=x<=b[2]+1e-9 and b[1]-1e-9<=y<=b[3]+1e-9 for x,y in l)
  for (a,b0),(c,d) in zip(l,l[1:]):
   p,q=map(math.radians,(b0,d)); h=math.sin((p-q)/2)**2+math.cos(p)*math.cos(q)*math.sin(math.radians(c-a)/2)**2;total+=2*6371.0088*math.asin(min(1,math.sqrt(h)))
 return total
for line in (root/'ways.jsonl').open():
 w=json.loads(line);i=w['source_id'];assert i not in refs and w['query_geometry'] and w['normalized_name'] and w['tags']['highway']
 assert w['tags'].get('area')!='yes' and w['tags'].get('indoor')!='yes'
 for tag in ('access','foot','vehicle','motor_vehicle','motorcar'):assert w['tags'].get(tag,'').lower() not in ('private','no','customers','permit','restricted','military')
 refs[i]=w;byclass[w['tags']['highway']]+=1
 for label in ('query','offline'):
  ls=w[label+'_geometry'];parts[label]+=len(ls);length[label]+=check_lines(ls,g[label+'_box'])
 for l in w['query_geometry']:
  a,b=map(tuple,(l[0],l[-1]));topology[find(a)]=find(b)
assert len(refs)==g['reference_ways'] and sum(bool(w['offline_geometry']) for w in refs.values())==g['offline_reference_ways']
assert set(x['street_key'] for x in existing)==set(base)
assert dict(collections.Counter(x['status'] for x in existing))==g['existing_identity_status']
extra=set()
for x in existing:
 for i in x['source_ids_qualified']:assert i in refs and x['street_key'] in refs[i]['source_identity_keys']
 for i in x['additional_same_normalized_name_way_ids']:assert i in refs and not refs[i]['source_identity_keys'];extra.add(i)
assert len(extra)==g['additional_name_matched_way_ids']
candidate_ids=set()
for c in candidates:
 assert c['source_way_ids'] and c['normalized_name']
 for i in c['source_way_ids']:
  assert i in refs and not refs[i]['source_identity_keys'] and i not in candidate_ids and i not in extra and refs[i]['normalized_name']==c['normalized_name']
  candidate_ids.add(i)
 assert c['offline_overlap']==any(refs[i]['offline_geometry'] for i in c['source_way_ids'])
assert len(candidates)==g['unmatched_name_groups'] and len({c['normalized_name'] for c in candidates})==len(candidates)
assert sum(c['offline_overlap'] for c in candidates)==g['unmatched_name_groups_offline']
assert all(g[k]==0 for k in ('new_playable_identities','runtime_mapped','gameplay_verified'))
v=dict(passed=True,reference_ways=len(refs),offline_reference_ways=g['offline_reference_ways'],query_line_parts=parts['query'],offline_line_parts=parts['offline'],query_source_association_km=round(length['query'],6),offline_source_association_km=round(length['offline'],6),exact_endpoint_nodes=len(topology),endpoint_components=len({find(a) for a in topology}),road_classes=dict(byclass),existing_identity_status=g['existing_identity_status'],additional_name_matched_way_ids=len(extra),unmatched_name_groups=len(candidates),unmatched_name_way_ids=len(candidate_ids),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitation='Endpoint components do not imply grade-aware or access-verified route connectivity; reference only.',sha256={x:hashlib.file_digest((root/x).open('rb'),'sha256').hexdigest() for x in ('gate.json','ways.jsonl','existing-identities.json','unmatched-name-candidates.json')})
(root/'validation.json').write_text(json.dumps(v,indent=2,sort_keys=True)+'\n');print(json.dumps(v,indent=2))
