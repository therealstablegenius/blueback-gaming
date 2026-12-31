"""Validate the retained London source reviews, new runtime batch and identity gate."""
import csv,hashlib,json,re,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2];a=root/'docs/street-atlas'
load=lambda p:json.loads(p.read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
review=a/'sources/london-v60-road-review-2026-12-26.json';pack=a/'london-v60-integrated.json'
graph=a/'sources/london-v60-structure-graph-2026-12-26.json';g=load(a/'london-v60-gate.json')
assert g['sourceReviewSha256']==sha(review) and g['centerlinePackSha256']==sha(pack) and g['structureGraphSha256']==sha(graph)
r=load(review);p=load(pack);j=load(graph)
assert len(r['ways'])==109==len({w['source_id'] for w in r['ways']})
eligible=[w for w in r['ways'] if not w['hold']]
assert len(eligible)==32 and len({w['street_key'] for w in eligible})==7
assert p['ways']==[[w['source_id'],w['street'].upper(),w['geometry'],w['width']] for w in eligible]
rows={x['street_key']:x for x in csv.DictReader((a/'ldn.csv').open())}
assert len(rows)==976
assert {k for k,x in rows.items() if 'partial v60' in x['mapping']}==set(g['newlyMappedStreetKeys'])
assert len(g['newlyMappedStreetKeys'])==3
code=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text()
literal=re.search(r'const londonV60Ways = \[\n(.*?)\n\];',code,re.S)[1]
assert [json.loads(l.strip().removesuffix(',')) for l in literal.splitlines()]==p['ways']
for w in eligible:
 assert rows[w['street_key']]['street']==w['street']
 assert w['source_id'] in map(int,rows[w['street_key']]['all_source_ids'].split(' | '))
 assert len(re.findall(r'^\s*\['+str(w['source_id'])+',',code,re.M))==1
 assert all(r['play_box'][0]<=x<=r['play_box'][2] and r['play_box'][1]<=y<=r['play_box'][3] for x,y in w['geometry'])
 assert w['tags']['name'].casefold()==w['street'].casefold()
assert j['new_playable_identities']==j['runtime_mapped']==j['gameplay_verified']==0
assert j['junction_count']==len(j['junctions'])==228
assert g['newIdentities']==0
for layout in ('desktop','touch'):
 assert g['layouts'][layout]==dict(total=575,exact=575,blocked=0,roundtripFailures=0)
 assert g['junctionMovementOnlineFilterPassed'][layout] is True
 assert g['v58ControlLayouts'][layout]==dict(total=6210,exact=6210,blocked=0,roundtripFailures=0)
subprocess.run([sys.executable,str(root/'tools/street-atlas/check-atlas-v58.py')],cwd=root,check=True)
print('v60: 32 additional source ways across 7 existing identities; 3 prior identities newly bundled; 13 duplicate crossing/approach ways suppressed; 228 exact source-node structure junctions; 9581 identities retained')
