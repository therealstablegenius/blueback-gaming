"""Verify retained source evidence, unchanged playable identities and reference-only county expansion."""
import csv,hashlib,json,re,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[2]; a=root/'docs/street-atlas';u=a/'us-regions'
load=lambda p:json.loads(p.read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
review=a/'sources/london-v56-road-review-2026-12-25.json';pack=a/'london-v56-integrated.json';gate=load(a/'london-v56-gate.json');r=load(review);p=load(pack)
ways=[w for w in r['ways'] if not w['hold']];assert len(r['ways'])==230 and len(ways)==115 and len({w['street_key'] for w in ways})==7
assert gate['sourceReviewSha256']==sha(review) and gate['centerlinePackSha256']==sha(pack)
assert gate['newIdentities']==gate['newlyMapped']==0 and gate['extendedExistingIdentities']==7
assert gate['cityProfileSha256']==sha(root/gate['cityProfile'])
assert set(gate['heldWays'])=={str(w['source_id']) for w in r['ways'] if w['hold']}
assert p['ways']==[[w['source_id'],w['street'].upper(),w['geometry'],w['width']] for w in ways]
code=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text();literal=re.search(r'const londonV56Ways = \[\n(.*?)\n\];',code,re.S)[1]
assert [json.loads(l.strip().removesuffix(',')) for l in literal.splitlines()]==p['ways']
w,s,e,n=r['play_box'];assert all(w<=x<=e and s<=y<=n for z in ways for x,y in z['geometry'])
rows=list(csv.DictReader((a/'ldn.csv').open()));assert len(rows)==976 and len({x['street_key'] for x in rows})==976
assert {x['street_key'] for x in rows if 'partial v56' in x['mapping']}=={w['street_key'] for w in ways}
assert all(w['source_id'] in map(int,next(x['all_source_ids'] for x in rows if x['street_key']==w['street_key']).split(' | ')) for w in ways)
assert all('underpass' not in w['street'].casefold() for w in ways)
for layout in gate['layouts'].values():assert layout['sourceCheckpoints']==dict(total=1595,exact=1595,blocked=0,roundtripFailures=0) and layout['movementJunctionContinuationPassed']
old,new=load(u/'coverage-v8.json'),load(u/'coverage-v9.json');assert all(new[k]==old[k] for k in old if k not in ('version','countyRoadReferencePacks'));assert all(new['countyRoadReferencePacks'][k]==v for k,v in old['countyRoadReferencePacks'].items())
c=new['countyRoadReferencePacks']['in-oh-county-roads-v1'];assert c['countyCount']==180 and c['uniqueGeometryIDs']==718556 and c['additionalVsPriorReferenceSourceIDs']==701185
for typ in ('manifest','validation'):assert c[typ+'Sha256']==sha(u/c[typ])
m,v=load(u/c['manifest']),load(u/c['validation']);assert v['passed'] and m['county_count']==v['county_count']==180 and m['unique_geometry_ids']==v['unique_geometry_ids']==718556 and m['unique_additional_vs_prior_reference']==v['new_vs_prior_reference']==701185
assert c['runtimeMapped']==c['gameplayVerified']==m['new_playable_identities']==0 and not c['contributesToPlayableInventory'];assert sum(c['countyAssociationsByFIPS'].values())==v['county_associations']==723968
subprocess.run([__import__('sys').executable,str(root/'tools/street-atlas/check-atlas-v47.py')],cwd=root,check=True)
print('v56: 115 source ways extend seven existing London identities; 180 reference-only county chunks; 9581 distinct playable identities retained')
