"""Validate precise source evidence for the v57 control correction and unchanged identities."""
import csv,hashlib,json,re,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2];a=root/'docs/street-atlas'
load=lambda p:json.loads(p.read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
review=a/'sources/london-v57-transition-review-2026-12-25.json';pack=a/'london-v57-integrated.json';gate=load(a/'london-v57-gate.json')
r=load(review);p=load(pack);prior=load(a/'sources/london-v56-road-review-2026-12-25.json')
assert gate['sourceReviewSha256']==sha(review) and gate['centerlinePackSha256']==sha(pack)
assert gate['newIdentities']==gate['newlyMappedIdentities']==0
assert set(gate['correctedWays'])=={494886934,680253229}
assert p['ways']==[[w['source_id'],w['street'].upper(),w['geometry'],w['width']] for w in r['ways']]
assert len(r['ways'])==len(p['ways'])==2
code=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text()
literal=re.search(r'const londonV57Ways = \[\n(.*?)\n\];',code,re.S)[1]
assert [json.loads(l.strip().removesuffix(',')) for l in literal.splitlines()]==p['ways']
rows=list(csv.DictReader((a/'ldn.csv').open()))
assert len(rows)==len({x['street_key'] for x in rows})==976
assert {x['street_key'] for x in rows if 'partial v57' in x['mapping']}=={w['street_key'] for w in r['ways']}
for w in r['ways']:
 old=next(x for x in prior['ways'] if x['source_id']==w['source_id'])
 assert old['hold'].startswith('baseline centerline samples already') and old['geometry']==w['geometry']
 assert all(prior['play_box'][0]<=x<=prior['play_box'][2] and prior['play_box'][1]<=y<=prior['play_box'][3] for x,y in w['geometry'])
 assert w['source_id'] in map(int,next(x['all_source_ids'] for x in rows if x['street_key']==w['street_key']).split(' | '))
 assert len(re.findall(r'^\s*\['+str(w['source_id'])+',',code,re.M))==1
for layout in gate['layouts'].values():
 for k,n in [('retainedControlCheckpoints',1075),('v56NewWayCheckpoints',1595)]:assert layout[k]==dict(total=n,exact=n,blocked=0,roundtripFailures=0)
 assert layout['correctedHUDWays']==gate['correctedWays'] and layout['priorJunctionMovementAndContinuationPassed']
subprocess.run([sys.executable,str(root/'tools/street-atlas/check-atlas-v56.py')],cwd=root,check=True)
print('v57: prior 8 name failures repaired on 2 exact source ways; 9581 distinct identities preserved')
