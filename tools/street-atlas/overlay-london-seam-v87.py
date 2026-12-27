"""Append exact-source seam provenance to canonical ledger without changing keys."""
import csv,json,sys
from collections import defaultdict
from pathlib import Path
base,folder,out=map(Path,sys.argv[1:])
gate=json.loads((folder/'gate.json').read_text());probe=json.loads((folder/'neighbor-runtime-after.json').read_text())
by=defaultdict(lambda:dict(nodes=set(),ways=set(),changes=set(),grade=set(),edges=set()))
for r in map(json.loads,(folder/'seam-topology.jsonl').open()):
 for e in r['incident_edges']:
  for k in e['identity_keys']:
   d=by[k];d['nodes'].add(r['node_id']);d['ways'].add(e['way_id']);d['edges'].add((e['way_id'],e['edge_index']))
   if r['different_name_review']:d['changes'].add(r['node_id'])
   if len(r['grade_flags'])>1:d['grade'].add(r['node_id'])
fields=['v87_seam_nodes','v87_seam_way_ids','v87_seam_source_urls','v87_seam_source_date','v87_seam_edge_count','v87_seam_name_change_nodes','v87_seam_grade_review_nodes','v87_seam_provenance','v87_seam_runtime_reference','v87_seam_gameplay_reference']
overlay={}
for k,d in by.items():
 runs=[r for r in probe['runs'] if k in r['identityKeys']]
 m=[r for r in runs if r['sourceSegments']>0]
 overlay[k]=dict(zip(fields,[' | '.join(map(str,sorted(d['nodes']))),' | '.join(map(str,sorted(d['ways']))),' | '.join('https://www.openstreetmap.org/way/'+str(i) for i in sorted(d['ways'])),gate['source_date'],len(d['edges']),' | '.join(map(str,sorted(d['changes']))),' | '.join(map(str,sorted(d['grade']))),'london-v87-seam-topology.jsonl sha256:'+gate['output_sha256'],f'{len(m)}/{len(runs)} in-box exact midpoint source-way samples; node replay not whole road or gameplay', '']))
assert len(overlay)==gate['counts']['existing_identity_keys']
browser=folder/'browser-final'/'result.json'
if browser.exists():
 data=json.loads(browser.read_text())
 if {d['name'] for d in data}=={'desktop','mobile'} and all(not d['errors'] for d in data):
  for key,way in [('ldn-milcote_st',4255743),('ldn-king_james_st',588020745)]:
   if all(any(s['source']==way and s['hud']==s['expected'] for s in d['samples']) for d in data):
    overlay[key]['v87_seam_gameplay_reference']='Offline desktop/mobile sampled exact source midpoint; whole street, turns and driving unverified.'
rows=list(csv.DictReader(base.open())); keys={r['street_key'] for r in rows};assert len(rows)==len(keys)==9581 and set(overlay)<=keys
with (out/'playable-street-inventory-v87.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=[*rows[0],*fields]);w.writeheader()
 for r in rows:w.writerow({**r,**overlay.get(r['street_key'],{})})
with (out/'v87-london-seam-overlay.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=['street_key',*fields]);w.writeheader()
 for k,r in sorted(overlay.items()):w.writerow({'street_key':k,**r})
print(len(overlay),'existing identities receive exact source-node provenance; zero new identities')
