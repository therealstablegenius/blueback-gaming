"""Preserve v71 canonical inventory, associate exact historical source-way junctions."""
import collections,csv,json,sys
from pathlib import Path
out,graph,reference=map(Path,sys.argv[1:])
g=json.loads(graph.read_text())
rows=json.loads((reference/'existing-identities.json').read_text())
way_to_identity=collections.defaultdict(set)
for row in rows:
 for i in row['source_ids_qualified']:way_to_identity[i].add(row['street_key'])
counts=collections.defaultdict(collections.Counter)
for r in g['junctions']:
 keys={k for i in r['way_ids'] for k in way_to_identity[i]}
 for k in keys:
  c=counts[k];c['query']+=1;c['offline']+=r['offline'];c['name_change']+=r['name_change'];c['structure_name_change']+=r['structure'] and r['name_change'];c['mixed_tagged_grade']+=not r['same_tagged_grade']
keys=['query','offline','name_change','structure_name_change','mixed_tagged_grade']
cols=['v72_london_exact_historical_way_'+k+'_source_nodes' for k in keys]
src=out/'playable-street-inventory-v71.csv';dst=out/'playable-street-inventory-v72.csv';n=0;ldn=0
with src.open(newline='') as f,dst.open('w',newline='') as o:
 rd=csv.DictReader(f);wr=csv.DictWriter(o,fieldnames=rd.fieldnames+cols);wr.writeheader()
 for row in rd:
  k=row['street_key']
  if row['atlas_city']=='ldn':
   for col,key in zip(cols,keys):row[col]=counts[k][key]
   ldn+=1
  wr.writerow(row);n+=1
assert n==9581 and ldn==976
assert len({k for k,v in counts.items() if v['query']})<=ldn
src.unlink();p=out/'inventory-counts.json';j=json.loads(p.read_text())
j.update(version=72,london_v72_existing_identities_with_exact_source_nodes=sum(v['query']>0 for v in counts.values()),london_v72_existing_identities_with_offline_source_nodes=sum(v['offline']>0 for v in counts.values()),london_v72_existing_identities_with_name_change_nodes=sum(v['name_change']>0 for v in counts.values()),london_v72_new_playable=0)
p.write_text(json.dumps(j,indent=2)+'\n');print({k:v for k,v in j.items() if k.startswith('london_v72')})
