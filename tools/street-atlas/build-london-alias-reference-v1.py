#!/usr/bin/env python3
"""Resolve explicit OSM alias observations to borough/name-group candidates without merging identities.
All source ways are outside the approved offline play box, reference only.
"""
import csv,gzip,hashlib,json,sys,unicodedata,re,collections
from pathlib import Path
src,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
SUFFIX={'st':'street','rd':'road','ave':'avenue','av':'avenue','ln':'lane','ct':'court','pl':'place','sq':'square','dr':'drive','cres':'crescent','ter':'terrace','blvd':'boulevard','cl':'close','gdns':'gardens'}
def norm(s):
 t=re.sub(r'[^\w\s]','',unicodedata.normalize('NFKC',s).casefold()).split()
 if t:t[-1]=SUFFIX.get(t[-1],t[-1])
 return ' '.join(t)
side=src/'source-node-topology.jsonl.gz';gate=json.loads((src/'topology-gate.json').read_text());assert sha(side)==gate['source-node-topology.jsonl.gz_sha256']
keys=('alt_name','official_name','old_name','name:en');obs=[];needed=set();seen=set();groups=set();borough_groups=set();used=collections.Counter()
with gzip.open(side,'rt') as f:
 for line in f:
  r=json.loads(line);p=r['normalized_name_group'];i=r['source_way_id'];assert i not in seen and r['reference_only'];seen.add(i);groups.add(p);assert norm(r['tags']['name'])==p
  for b in r['borough_codes']:borough_groups.add((b,p))
  for tag in keys:
   for raw in dict.fromkeys(r['tags'].get(tag,'').split(';')):
    raw=raw.strip();n=norm(raw)
    if not n:continue
    obs.append(dict(source_way=i,primary_name=r['tags']['name'],primary_group=p,alias_tag=tag,alias_name=raw,alias_group=n,borough_codes=r['borough_codes'],source_nodes=r['source_node_ids'],source_url=r['source_url'],source_timestamp=r['source_way_timestamp'],source_version=r['source_way_version']));needed.add(n);used[tag]+=1
assert len(seen)==124714 and len(groups)==34047
bygroup=collections.defaultdict(list)
with gzip.open(side,'rt') as f:
 for line in f:
  r=json.loads(line);n=r['normalized_name_group']
  if n in needed:bygroup[n].append((r['source_way_id'],set(r['source_node_ids']),set(r['borough_codes'])))
count=collections.Counter();boroughstats=collections.Counter();supported=[]
for o in obs:
 targets=[t for t in bygroup[o['alias_group']] if t[0]!=o['source_way'] and set(o['borough_codes'])&t[2]];shared=[(i,sorted(nodes&set(o['source_nodes']))) for i,nodes,_ in targets if nodes&set(o['source_nodes'])]
 if o['alias_group']==o['primary_group']:status='normalized_variant_same_group'
 elif o['alias_tag']=='old_name':status='historical_alias_hold'
 elif shared:status='explicit_alias_target_shared_source_node_review'
 elif targets:status='same_borough_primary_name_no_shared_node_hold'
 elif o['alias_group'] in groups:status='primary_name_in_other_borough_hold'
 else:status='explicit_alias_no_screened_primary_target'
 o.update(status=status,target_ways_in_shared_borough=len(targets),shared_node_target_ways=len(shared),shared_node_evidence=[{'target_way':i,'node_ids':nodes} for i,nodes in shared],reference_only=True,runtime_mapped=False,gameplay_verified=False,identity_merge=False)
 count[status]+=1
 for b in o['borough_codes']:boroughstats[b]+=1
 with_alias=o['alias_group']!=o['primary_group'] and bool(shared) and o['alias_tag']!='old_name'
 if with_alias:supported.append((o['primary_group'],o['alias_group']))
with (out/'alias-observations.jsonl').open('w') as f:
 for o in obs:f.write(json.dumps(o,separators=(',',':'),sort_keys=True,ensure_ascii=False)+'\n')
# This is a review queue, not a deduplicated alternative count. Exact same-node
# relationships can still be traversed across a grade, intersection or renamed leg.
g=dict(version=1,source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_date='2026-12-24',terms='https://www.openstreetmap.org/copyright',attribution='OpenStreetMap contributors, ODbL 1.0',source_topology_sha256=sha(side),topology_gate_sha256=sha(src/'topology-gate.json'),borough_source=gate['borough_source'],borough_terms=gate['borough_terms'],source_ways=len(seen),screened_name_groups=len(groups),borough_name_associations=len(borough_groups),alias_way_count=len({o['source_way'] for o in obs}),alias_observations=len(obs),alias_tag_counts=dict(used),status_counts=dict(count),borough_alias_associations=dict(boroughstats),distinct_explicit_nonhistorical_shared_node_name_pairs=len(set(supported)),file_sha256=sha(out/'alias-observations.jsonl'),identity_merges=0,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Explicit source name tags only. Exact shared nodes support review, not identity equality; historical aliases never merged and no directional/access/grade/coverage claim. Existing region-wide name groups and borough associations remain unchanged. All outside approved playable bounds.')
(out/'gate.json').write_text(json.dumps(g,sort_keys=True,indent=2)+'\n');print({k:v for k,v in g.items() if k not in ('borough_alias_associations','limitations')})
