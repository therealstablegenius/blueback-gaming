"""Attach exact existing crossing geometry proof without additional named identities."""
import csv,json,sys,hashlib,subprocess
from pathlib import Path
from collections import Counter,defaultdict
base,folder,out=map(Path,sys.argv[1:])
rows=list(csv.DictReader(base.open())); bykey={r['street_key']:r for r in rows}
assert len(bykey)==len(rows)==9581
byname={r['street'].upper():r for r in rows if r['atlas_city']=='ldn'}
items=json.loads((folder/'crossing-short-edges.json').read_text())
g=json.loads((folder/'gate.json').read_text())
assert hashlib.file_digest((folder/'crossing-short-edges.json').open('rb'),'sha256').hexdigest()==g['output_sha256']
group=defaultdict(list)
for x in items:
 r=byname[x['expected_runtime_name']]
 group[r['street_key']].append(x)
assert len(group)==8
fields=['v88_crossing_short_edges','v88_crossing_source_ids','v88_crossing_source_urls','v88_crossing_source_date','v88_crossing_source_nodes','v88_crossing_evidence','v88_crossing_runtime_status','v88_crossing_gameplay_status']
overlay={}
browser_path=folder/'browser'/'result.json'
passed=set()
if browser_path.exists():
 b=json.loads(browser_path.read_text())
 if {r['name'] for r in b}=={'desktop','mobile'} and all(not r['errors'] for r in b):
  passed=set.intersection(*[{x['expected'] for x in r['samples'] if x['hud']==x['expected'] and x.get('exactCenterline')} for r in b])
for k,rr in group.items():
 ids=sorted({r['source_id'] for r in rr});names={r['expected_runtime_name'] for r in rr};assert len(names)==1
 # Existing canonical name matched by exact source label plus way membership in the preceding inventory.
 missing=set(map(str,ids))-set(bykey[k]['all_source_ids'].split(' | '))
 if missing:
  j=json.loads((folder/'tower-bridge-road-id-backfill.json').read_text());assert missing=={str(j['source_id'])} and j['canonical_identity']==k and j['passed']
  bykey[k]['all_source_ids']=' | '.join(sorted(set(bykey[k]['all_source_ids'].split(' | '))|missing,key=int))
 overlay[k]=dict(zip(fields,[len(rr),' | '.join(map(str,ids)),' | '.join('https://www.openstreetmap.org/way/'+str(i) for i in ids),g['source_date'],' | '.join(str(i) for i in sorted({n for r in rr for n in r['node_ids']})),'london-v88-crossing-short-edges.json sha256:'+g['output_sha256'],'Exact existing source edge emitted by local London crossing builder; reserve only','Offline desktop/mobile sampled HUD/GPS exact centerline; deck elevation, lanes and full traversal unverified' if names<=passed else 'Local source/mesh replay only']))
for p,subset in [(out/'playable-street-inventory-v88.csv',rows),(out/'v88-london-crossing-overlay.csv',[bykey[k] for k in sorted(overlay)])]:
 with p.open('w',newline='') as f:
  keys=[*rows[0],*fields] if p.name.startswith('playable') else ['street_key',*fields]
  w=csv.DictWriter(f,fieldnames=keys,extrasaction='ignore');w.writeheader()
  for r in subset:w.writerow({**r,**overlay.get(r['street_key'],{})})
print('existing identities with restored source edges',len(overlay),'browser verified labels',len(passed),'net new',0)
