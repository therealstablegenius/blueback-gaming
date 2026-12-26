"""Preserve exact previous census; append source-only bridge/tunnel approach evidence."""
import collections,csv,json,sys
from pathlib import Path
prior,approaches,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
assert json.loads((approaches/'validation.json').read_text())['passed']
all_nodes=collections.defaultdict(set);eligible_nodes=collections.defaultdict(set);names=collections.defaultdict(set)
for r in map(json.loads,(approaches/'approaches.jsonl').open()):
 for key in set(r['structure']['identity_keys']+r['approach']['identity_keys']):
  all_nodes[key].add(r['node_id'])
  if r['status']=='direction-tagged-approach-reference-only':eligible_nodes[key].add(r['node_id'])
  if r['source_name_change']:names[key].add(r['node_id'])
src=prior/'playable-street-inventory-v74.csv';dest=out/'playable-street-inventory-v75.csv'
with src.open(newline='') as f,dest.open('w',newline='') as o:
 r=csv.DictReader(f);columns=['v75_london_exact_structure_approach_node_ids','v75_london_approach_name_change_node_ids','v75_london_direction_tagged_review_node_ids'];w=csv.DictWriter(o,fieldnames=r.fieldnames+columns);w.writeheader()
 for q in r:
  if q['atlas_city']=='ldn':
   key=q['street_key']
   for c,d in zip(columns,(all_nodes,names,eligible_nodes)):q[c]='|'.join(map(str,sorted(d[key])))
  w.writerow(q)
with src.open(newline='') as a,dest.open(newline='') as b:assert sum(1 for x,y in zip(csv.DictReader(a),csv.DictReader(b),strict=True) if all(y[k]==v for k,v in x.items()))==9581
d=json.loads((prior/'inventory-counts.json').read_text());d.update(version=75,latest_main_rechecked='ec0dc6c1613971b0f9ca4aa912d36900f2c49235',latest_main_delta='current deployed KC Living City merge and university release; no canonical street ledger changes since v69',final_main_rechecked='ec0dc6c1613971b0f9ca4aa912d36900f2c49235',london_v75_source_approach_identity_count=sum(bool(v) for v in all_nodes.values()),london_v75_approach_name_change_identity_count=sum(bool(v) for v in names.values()),london_v75_direction_tagged_reference_identity_count=sum(bool(v) for v in eligible_nodes.values()),london_v75_new_playable=0,release_status='local candidate pending exact current gates; no runtime geometry changes')
(out/'inventory-counts.json').write_text(json.dumps(d,indent=2)+'\n');print(d['london_v75_source_approach_identity_count'],d['london_v75_approach_name_change_identity_count'],d['london_v75_direction_tagged_reference_identity_count'])
