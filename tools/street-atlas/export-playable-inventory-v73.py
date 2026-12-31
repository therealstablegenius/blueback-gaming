"""Carry forward canonical v72 inventory; add exact historical OSM edge evidence only."""
import collections,csv,json,sys
from pathlib import Path
prior,ref,pack,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
g=json.loads((pack/'gate.json').read_text());v=json.loads((pack/'validation.json').read_text());assert v['passed']
identity_rows=json.loads((ref/'existing-identities.json').read_text())
way_to_key=collections.defaultdict(set)
for row in identity_rows:
    for wid in row['source_ids_qualified']:way_to_key[wid].add(row['street_key'])
counts=collections.defaultdict(collections.Counter);relation_ids=collections.defaultdict(set)
for edge in map(json.loads,(pack/'edges.jsonl').open()):
    for key in way_to_key[edge['way_id']]:
        c=counts[key];c['query_segments']+=1;c['offline_segments']+=edge['offline'];c['explicit_direction_segments']+=edge['direction_evidence'].startswith('explicit-');c['structure_segments']+=edge['structure_tagged']
        c['offline_explicit_direction_segments']+=edge['offline'] and edge['direction_evidence'].startswith('explicit-')
for r in map(json.loads,(pack/'restrictions.jsonl').open()):
    keys={k for m in r['members'] if m['type']=='w' for k in way_to_key[m['ref']]}
    for k in keys:relation_ids[k].add(r['relation_id'])
fields=['query_segments','offline_segments','explicit_direction_segments','offline_explicit_direction_segments','structure_segments']
cols=['v73_london_exact_historical_way_'+x for x in fields]+['v73_london_exact_historical_way_restriction_relation_ids','v73_london_reference_status']
src=prior/'playable-street-inventory-v72.csv';dst=out/'playable-street-inventory-v73.csv';n=0;ldn=0
with src.open(newline='') as f,dst.open('w',newline='') as o:
    r=csv.DictReader(f);w=csv.DictWriter(o,fieldnames=r.fieldnames+cols);w.writeheader()
    for row in r:
        if row['atlas_city']=='ldn':
            key=row['street_key'];c=counts[key]
            for field in fields:row['v73_london_exact_historical_way_'+field]=c[field]
            row[cols[-2]]='|'.join(map(str,sorted(relation_ids[key])))
            row[cols[-1]]='exact source graph reference only; no new runtime or gameplay verification' if c['query_segments'] else 'no complete source edge in prior exact historical way set'
            ldn+=1
        w.writerow(row);n+=1
assert (n,ldn)==(9581,976)
# Verify all original cells carried forward, including old source evidence and status.
with src.open(newline='') as a,dst.open(newline='') as b:
    old=csv.DictReader(a);new=csv.DictReader(b);assert sum(1 for x,y in zip(old,new,strict=True) if all(y[k]==val for k,val in x.items()))==9581
j=json.loads((prior/'inventory-counts.json').read_text());j.update(version=73,latest_main_rechecked='a631fe00aec7257c12c782eb3bc6ab8b3492cc2e',latest_main_delta='aerospace core truncation only; release blocked; stable public build a670350a',london_v73_exact_edge_identity_count=sum(c['query_segments']>0 for c in counts.values()),london_v73_exact_offline_edge_identity_count=sum(c['offline_segments']>0 for c in counts.values()),london_v73_explicit_direction_identity_count=sum(c['explicit_direction_segments']>0 for c in counts.values()),london_v73_restriction_relation_identity_count=sum(bool(v) for v in relation_ids.values()),london_v73_new_playable=0)
(out/'inventory-counts.json').write_text(json.dumps(j,indent=2)+'\n');print({k:v for k,v in j.items() if k.startswith('london_v73')})
