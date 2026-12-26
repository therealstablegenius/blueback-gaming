"""Independent append-only identity, supplemental source pack and reference ledger checks."""
import csv,hashlib,json,re,runpy
from pathlib import Path
root=Path(__file__).resolve().parents[2]; a=root/'docs/street-atlas'
runpy.run_path(str(Path(__file__).with_name('check-atlas-v54.py')))
load=lambda p:json.loads(p.read_bytes())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
review=a/'sources/london-v55-road-review-2026-12-25.json';pack=a/'london-v55-integrated.json';gate=a/'london-v55-gate.json'
r,p,g=load(review),load(pack),load(gate)
ways=[w for w in r['ways'] if not w['hold']]
assert len(r['ways'])==175 and len(ways)==85 and len({w['street_key'] for w in ways})==9
assert g['sourceReviewSha256']==sha(review) and g['centerlinePackSha256']==sha(pack)
assert g['newIdentities']==0 and g['newlyMapped']==9
assert g['cityProfileSha256']==sha(root/g['cityProfile'])
assert set(g['heldWays'])=={str(w['source_id']) for w in r['ways'] if w['hold']}
assert p['ways']==[[w['source_id'],w['street'].upper(),w['geometry'],w['width']] for w in ways]
code=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text()
literal=re.search(r'const londonV55Ways = \[\n(.*?)\n\];',code,re.S)[1]
assert [json.loads(l.strip().removesuffix(',')) for l in literal.splitlines()]==p['ways']
west,south,east,north=r['play_box']
for w in ways:assert all(west<=lon<=east and south<=lat<=north for lon,lat in w['geometry'])
with (a/'ldn.csv').open(newline='') as f:rows=list(csv.DictReader(f))
assert len(rows)==976 and len({x['street_key'] for x in rows})==976
assert {x['street_key'] for x in rows if 'partial v55' in x['mapping']}=={w['street_key'] for w in ways}
assert all(w['source_id'] in map(int,next(x['all_source_ids'] for x in rows if x['street_key']==w['street_key']).split(' | ')) for w in ways)
for l in g['layouts'].values():
 for field,n in [('sourceCheckpoints',1120),('preexistingCheckpoints',390),('v53RegressionCheckpoints',1270),('v53ControlCheckpoints',815)]:
  assert l[field]=={'total':n,'exact':n,'blocked':0,'roundtripFailures':0}
 assert l['isolatedContinuationFilterPassed']
u=a/'us-regions';old,new=load(u/'coverage-v7.json'),load(u/'coverage-v8.json')
c=new['countyRoadReferencePacks']['ks-il-county-roads-v1']
assert all(new[k]==old[k] for k in old if k not in ('version','countyRoadReferencePacks'))
assert new['countyRoadReferencePacks']['mo-county-roads-v1']==old['countyRoadReferencePacks']['mo-county-roads-v1']
for typ in ('manifest','validation'):assert c[typ+'Sha256']==sha(u/c[typ])
m,v=load(u/c['manifest']),load(u/c['validation'])
assert v['passed'] and len(m['counties'])==c['countyCount']==207
assert m['unique_geometry_ids']==c['uniqueGeometryIDs']==v['unique_geometry_ids']==649281
assert m['unique_additional_vs_prior_reference']==c['additionalVsPriorReferenceSourceIDs']==636068
assert c['runtimeMapped']==c['gameplayVerified']==m['new_playable_identities']==0 and not c['contributesToPlayableInventory']
assert sum(c['countyAssociationsByFIPS'].values())==v['county_associations']==655838
assert sum(c['geometryIDsByState'].values())==c['uniqueGeometryIDs']
print('v55: 85 source ways, 9 mapped prior identities; 207 county reference chunks only; 9581 playable identities retained')
