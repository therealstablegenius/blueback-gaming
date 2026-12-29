"""Keep unresolved exact-name matches separate; not a street-identity promotion."""
import csv,json,pathlib,sys
from collections import defaultdict,Counter
from pack import feature_rows,emit,sha,dump
from london120 import normalize
p=pathlib.Path(sys.argv[1]);ledger=pathlib.Path(sys.argv[2])
known={normalize(n) for r in csv.DictReader(ledger.open()) if r['atlas_city']=='ldn' for n in [r['street'],*r['source_spellings'].split('|')]}
groups=defaultdict(list)
for r in feature_rows(p/'london-full-inbox-source-ways.jsonl.gz',True):
 n=normalize(r['tags']['name'])
 if n not in known:groups[n].append(r)
rows=[]
for n,g in sorted(groups.items()):
 cls={r['tags']['highway'] for r in g};access={r['tags'].get('access','unspecified') for r in g}
 flags=['exact-name not in canonical names/spellings; unresolved alias/municipality/identity']
 if cls&{'footway','path','steps','cycleway','service','pedestrian'}:flags.append('walking/service/path class; distinct public street identity unconfirmed')
 if access&{'private','no','customers','permit','destination'}:flags.append('at least one explicit access limitation')
 if any(r['tags'].get('area')=='yes' for r in g):flags.append('area geometry; centerline renderer inapplicable')
 if any(r['tags'].get('tunnel','no')!='no' or r['tags'].get('bridge','no')!='no' or r['tags'].get('layer','0')!='0' for r in g):flags.append('structure/level review')
 rows.append(dict(name_group=n,source_way_ids=sorted(r['id'] for r in g),classes=sorted(cls),access_values=sorted(access),holds=flags,existing_comparison_box_only=True,playable_credit=0))
f=emit(p,'london-unresolved-name-groups.jsonl.gz',rows)
s=dict(groups=len(rows),source_ways=sum(len(r['source_way_ids']) for r in rows),new_playable=0,source_name_collision_review_only=True,files=[f],source_sha256=sha(p/'london-full-inbox-source-ways.jsonl.gz'),ledger_sha256=sha(ledger))
(p/'london-unresolved-summary.json').write_text(dump(s)+'\n');print(dump(s))
