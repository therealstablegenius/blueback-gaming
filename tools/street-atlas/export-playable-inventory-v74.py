"""Preserve the v73 census and append explicit source restriction reference evidence."""
import collections,csv,json,sys
from pathlib import Path
prior,edges,turns,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
assert json.loads((turns/'validation.json').read_text())['passed']
ways={r['source_id']:r['source_identity_keys'] for r in map(json.loads,(edges/'ways.jsonl').open())}
all_ids=collections.defaultdict(set);ready_ids=collections.defaultdict(set)
for r in map(json.loads,(turns/'turn-reference.jsonl').open()):
 for k in {key for m in r['members'] if m['type']=='w' for key in ways.get(m['ref'],[])}:
  all_ids[k].add(r['relation_id'])
  if r['status']=='exact-single-offline-directed-pair-reference':ready_ids[k].add(r['relation_id'])
src=prior/'playable-street-inventory-v73.csv';dest=out/'playable-street-inventory-v74.csv'
with src.open(newline='') as f,dest.open('w',newline='') as o:
 r=csv.DictReader(f);w=csv.DictWriter(o,fieldnames=r.fieldnames+['v74_london_member_relation_ids','v74_london_exact_offline_direction_reference_relation_ids']);w.writeheader()
 for q in r:
  if q['atlas_city']=='ldn':
   k=q['street_key'];q['v74_london_member_relation_ids']='|'.join(map(str,sorted(all_ids[k])));q['v74_london_exact_offline_direction_reference_relation_ids']='|'.join(map(str,sorted(ready_ids[k])))
  w.writerow(q)
with src.open(newline='') as a,dest.open(newline='') as b:
 old=csv.DictReader(a);new=csv.DictReader(b);assert sum(1 for x,y in zip(old,new,strict=True) if all(y[k]==v for k,v in x.items()))==9581
d=json.loads((prior/'inventory-counts.json').read_text());d.update(version=74,latest_main_rechecked='1475fec7472d9ad9baeee193481aece97b59f9d5',latest_main_delta='monitor-only after voice recordings and aerospace core truncation; live a670350a remains unchanged',final_main_rechecked='1475fec7472d9ad9baeee193481aece97b59f9d5',london_v74_source_relation_identity_count=sum(bool(v) for v in all_ids.values()),london_v74_eligible_exact_directed_reference_identity_count=sum(bool(v) for v in ready_ids.values()),london_v74_new_playable=0,release_status='held: shared Cloudflare/Azure release failure; no runtime geometry changes')
(out/'inventory-counts.json').write_text(json.dumps(d,indent=2)+'\n');print(d['london_v74_source_relation_identity_count'],d['london_v74_eligible_exact_directed_reference_identity_count'])
