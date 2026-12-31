"""Validate preserved identities and exact reviewed source ways without overstating gameplay evidence."""
import csv,hashlib,json,re,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2];a=root/'docs/street-atlas'
load=lambda p:json.loads(p.read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
review=a/'sources/london-v61-road-review-2026-12-26.json';pack=a/'london-v61-integrated.json';tfl=a/'sources/london-v61-tfl-comparison-2026-12-26.json';g=load(a/'london-v61-gate.json')
assert g['sourceReviewSha256']==sha(review) and g['centerlinePackSha256']==sha(pack) and g['independentComparisonSha256']==sha(tfl)
r=load(review);p=load(pack);c=load(tfl)
assert len(r['ways'])==309==len({w['source_id'] for w in r['ways']})
eligible=[w for w in r['ways'] if not w['hold']]
assert len(eligible)==53 and len({w['street_key'] for w in eligible})==48 and len(r['ways'])-len(eligible)==256
assert p['ways']==[[w['source_id'],w['street'].upper(),w['geometry'],w['width']] for w in eligible]
rows={x['street_key']:x for x in csv.DictReader((a/'ldn.csv').open())}
assert len(rows)==976
assert {k for k,x in rows.items() if 'partial v61' in x['mapping']}==set(g['newlyMappedStreetKeys'])
assert len(g['newlyMappedStreetKeys'])==11
code=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text()
literal=re.search(r'const londonV61Ways = \[\n(.*?)\n\];',code,re.S)[1]
assert [json.loads(l.strip().removesuffix(',')) for l in literal.splitlines()]==p['ways']
for w in eligible:
 assert rows[w['street_key']]['street']==w['street']
 assert w['source_id'] in map(int,rows[w['street_key']]['all_source_ids'].split(' | '))
 assert len(re.findall(r'^\s*\['+str(w['source_id'])+',',code,re.M))==1
 assert all(r['play_box'][0]-1e-9<=x<=r['play_box'][2]+1e-9 and r['play_box'][1]-1e-9<=y<=r['play_box'][3]+1e-9 for x,y in w['geometry'])
 assert w['tags']['name'].casefold()==w['street'].casefold()
assert c['summary']['sampleCount']==444 and c['summary']['within12M']==36 and c['summary']['potentialLocalDiscrepancy12To50M']==0
assert g['newIdentities']==0
for layout in ('desktop','touch'):
 assert g['layouts'][layout]==dict(total=740,exact=740,blocked=0,roundtripFailures=0)
 assert g['junctionMovementOnlineFilterPassed'][layout] is True
 assert g['v60ControlLayouts'][layout]==dict(total=575,exact=575,blocked=0,roundtripFailures=0)
subprocess.run([sys.executable,str(root/'tools/street-atlas/check-atlas-v60.py')],cwd=root,check=True)
print('v61: 53 source ways, 48 prior identities, 11 newly bundled; all 9,581 identities retained')
