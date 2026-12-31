"""Reconcile v53 partial source geometry and national reference ledger without inflating identities."""
import csv
import hashlib
import json
import re
import runpy
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
A=ROOT/'docs/street-atlas'
runpy.run_path(str(Path(__file__).with_name('check-atlas-v52.py')))
load=lambda p:json.loads(p.read_bytes())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
review=A/'sources/london-v53-road-review-2026-12-25.json'
r=load(review); p=A/'london-v53-integrated.json'; g=load(A/'london-v53-gate.json')
ways=[w for w in r['ways'] if not w['hold']]
assert len(r['ways'])==152 and len(ways)==98 and len({w['street_key'] for w in ways})==11
assert g['sourceReviewSha256']==sha(review) and g['centerlinePackSha256']==sha(p)
assert g['newIdentities']==0 and g['newlyMapped']==8
assert g['cityProfileSha256']==sha(ROOT/g['cityProfile'])
assert set(g['heldWays'])=={str(w['source_id']) for w in r['ways'] if w['hold']}
assert load(p)['ways']==[[w['source_id'],w['street'].upper(),w['geometry'],w['width']] for w in ways]
runtime=(ROOT/'axiom0-casino/floor/truth-ave-atlas.js').read_text()
literal=re.search(r'const londonV53Ways = \[\n(.*?)\n\];',runtime,re.S)[1]
assert [json.loads(l.strip().removesuffix(',')) for l in literal.splitlines()]==load(p)['ways']
west,south,east,north=r['play_box']
for w in ways:
    assert all(west<lon<east and south<lat<north for lon,lat in w['geometry'])
with (A/'ldn.csv').open(newline='') as f: rows=list(csv.DictReader(f))
affected={w['street_key'] for w in ways}
assert {x['street_key'] for x in rows if 'v53' in x['mapping']}==affected
assert sum('partial v53' in x['mapping'] for x in rows)==8
for l in g['layouts'].values():
    for field,n in [('sourceCheckpoints',1270),('preexistingCheckpoints',815),('v52RegressionCheckpoints',1990),('v52ControlCheckpoints',205)]:
        assert l[field]=={'total':n,'exact':n,'blocked':0,'roundtripFailures':0}
    assert l['isolatedContinuationFilterPassed']
K=A/'kc-metro-v53'; m=load(K/'manifest.json'); t=load(K/'tile-samples.json')
assert m['tile_sample_sha256']==sha(K/'tile-samples.json')
assert m['mapping_updates_sha256']==sha(K/'mapping-updates.csv')
assert m['local_gameplay_evidence_sha256']==sha(K/'local-gameplay-evidence.txt')
with (K/'mapping-updates.csv').open(newline='') as f: updates=list(csv.DictReader(f))
matches=[x for tile in t for x in tile['matches'] if x['passed']]
assert len(updates)==len(matches)==len({x['street_key'] for x in updates})==55
assert {x['street_key'] for x in updates}=={x['key'] for x in matches}
assert all(x['decoderOffsetM']<.05 for x in matches)
assert len(m['gameplay_sample_keys'])==2 and set(m['gameplay_sample_keys'])<={x['key'] for x in matches}
assert m['identity_total']==9581 and m['new_identities']==0
U=A/'us-regions'; old=load(U/'coverage-v5.json'); new=load(U/'coverage-v6.json')
n=new['highwayReferencePacks']['us-state-highways-v3']
for typ in ['manifest','validation']: assert n[typ+'Sha256']==sha(U/n[typ])
assert len(n['states'])==n['sourceArchiveCount']==51 and n['uniqueSourceIDs']==262814
assert n['additionalVsPriorTenStateIDs']==198740 and n['runtimeMapped']==n['gameplayVerified']==0
assert not n['contributesToPlayableInventory']
assert new['highwayReferencePacks']['ten-i70-states-highways-v2']==old['highwayReferencePacks']['ten-i70-states-highways-v2']
print('v53: 98 source ways, 8 new mapped identities, 55 new KC source checkpoints, 2 sampled gameplay, 51 state reference chunks; 9581 identities retained')
