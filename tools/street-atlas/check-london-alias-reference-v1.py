#!/usr/bin/env python3
"""Independent replay of source alias strings, candidate borough membership and exact node evidence."""
import collections,gzip,hashlib,json,sys,unicodedata,re
from pathlib import Path
source,root=map(Path,sys.argv[1:]);gate=json.loads((root/'gate.json').read_text());p=root/'alias-observations.jsonl'
sha=lambda f:hashlib.file_digest(f.open('rb'),'sha256').hexdigest()
assert sha(p)==gate['file_sha256'] and sha(source)==gate['source_topology_sha256']
rows=[json.loads(s) for s in p.read_text().splitlines()];alias_by_id=collections.defaultdict(list);target_groups={r['alias_group'] for r in rows};bygroup=collections.defaultdict(list);seen=set();all_groups=set();all_boroughs=set();expected=set();input_by_id={}
for r in rows:alias_by_id[r['source_way']].append(r)
with gzip.open(source,'rt') as f:
 for line in f:
  r=json.loads(line);i=r['source_way_id'];group=r['normalized_name_group'];assert i not in seen;seen.add(i);all_groups.add(group)
  all_boroughs.update((b,group) for b in r['borough_codes'])
  for k in ('alt_name','official_name','old_name','name:en'):
   for s in set(x.strip() for x in r['tags'].get(k,'').split(';')):
    if s and re.sub(r'[^\w\s]','',unicodedata.normalize('NFKC',s).casefold()).split():expected.add((i,k,s))
  if group in target_groups:bygroup[group].append(r)
  if i in alias_by_id:input_by_id[i]=r
actual=set();counts=collections.Counter();pairs=set()
for o in rows:
 i=o['source_way'];r=input_by_id[i];key=(i,o['alias_tag'],o['alias_name']);assert key not in actual;actual.add(key)
 assert o['primary_group']==r['normalized_name_group'] and o['source_nodes']==r['source_node_ids'] and o['borough_codes']==r['borough_codes'] and o['source_url']==r['source_url'];assert o['source_timestamp']==r['source_way_timestamp'] and o['source_version']==r['source_way_version']
 targets=[t for t in bygroup[o['alias_group']] if i!=t['source_way_id'] and set(r['borough_codes']).intersection(t['borough_codes'])];shared={t['source_way_id']:sorted(set(r['source_node_ids']).intersection(t['source_node_ids'])) for t in targets};shared={k:v for k,v in shared.items() if v}
 assert len(targets)==o['target_ways_in_shared_borough'] and len(shared)==o['shared_node_target_ways'] and shared=={e['target_way']:e['node_ids'] for e in o['shared_node_evidence']}
 status=('normalized_variant_same_group' if o['alias_group']==o['primary_group'] else 'historical_alias_hold' if o['alias_tag']=='old_name' else 'explicit_alias_target_shared_source_node_review' if shared else 'same_borough_primary_name_no_shared_node_hold' if targets else 'primary_name_in_other_borough_hold' if o['alias_group'] in all_groups else 'explicit_alias_no_screened_primary_target')
 assert o['status']==status and o['reference_only'] and not any(o[k] for k in ('identity_merge','runtime_mapped','gameplay_verified'));counts[status]+=1
 if status=='explicit_alias_target_shared_source_node_review':pairs.add((o['primary_group'],o['alias_group']))
assert actual==expected and len(rows)==gate['alias_observations'] and len(actual)==len(rows) and len(alias_by_id)==gate['alias_way_count'];assert len(seen)==gate['source_ways'] and len(all_groups)==gate['screened_name_groups'] and len(all_boroughs)==gate['borough_name_associations'];assert counts==gate['status_counts'] and len(pairs)==gate['distinct_explicit_nonhistorical_shared_node_name_pairs']
v=dict(passed=True,source_ways=len(seen),alias_observations=len(rows),alias_ways=len(alias_by_id),status_counts=dict(counts),shared_node_review_pairs=len(pairs),identity_merges=0,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
(root/'validation.json').write_text(json.dumps(v,indent=2,sort_keys=True)+'\n');print(v)
