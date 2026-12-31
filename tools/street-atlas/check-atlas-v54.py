"""Check append-only KC evidence and offline national reference coverage."""
import csv,hashlib,json,runpy
from pathlib import Path
r=Path(__file__).resolve().parents[2];a=r/'docs/street-atlas'
runpy.run_path(str(Path(__file__).with_name('check-atlas-v53.py')))
load=lambda p:json.loads(p.read_bytes())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
k=a/'kc-metro-v54';m=load(k/'manifest.json');t=load(k/'tile-samples.json')
assert m['tile_sample_sha256']==sha(k/'tile-samples.json')
assert m['mapping_updates_sha256']==sha(k/'mapping-updates.csv')
with (k/'mapping-updates.csv').open(newline='') as f:u=list(csv.DictReader(f))
prev=set()
for d in a.glob('kc-metro-v*'):
 if d==k or not (d/'mapping-updates.csv').exists():continue
 with (d/'mapping-updates.csv').open(newline='') as f:prev.update(x['street_key'] for x in csv.DictReader(f))
matches=[s for tile in t for s in tile['matches'] if s['passed']]
assert len(u)==len(matches)==len({x['street_key'] for x in u})==46
assert {x['street_key'] for x in u}=={s['key'] for s in matches}
assert not prev.intersection(x['street_key'] for x in u)
assert m['tile_count']==len(t)==24 and sum(len(x['matches']) for x in t)==48
assert all(s['decoderOffsetM']<.05 for s in matches)
assert m['identity_total']==9581 and m['new_identities']==m['new_local_gameplay_samples']==0
p=a/'us-regions';old=load(p/'coverage-v6.json');new=load(p/'coverage-v7.json');c=new['countyRoadReferencePacks']['mo-county-roads-v1']
assert new['highwayReferencePacks']==old['highwayReferencePacks']
for typ in ('manifest','validation'):assert c[typ+'Sha256']==sha(p/c[typ])
g=load(p/c['manifest']);v=load(p/c['validation'])
assert v['passed'] and len(g['counties'])==c['countyCount']==115
assert g['unique_geometry_ids']==c['uniqueGeometryIDs']==v['unique_geometry_ids']==432499
assert g['unique_additional_vs_prior_mo_state_and_corridor']==c['additionalVsMissouriStateAndCorridorSourceIDs']==415558
assert c['runtimeMapped']==c['gameplayVerified']==g['new_playable_identities']==0 and not c['contributesToPlayableInventory']
assert sum(c['countyAssociationsByFIPS'].values())==v['county_associations']==435577
civic=load(r/'docs/civic-map/sources/civic-v35-recheck-2026-12-25.json')
assert len(civic)==10 and all(x['status']=='200' for x in civic)
print('v54 46 distinct KC source backfills; 115 county reference chunks only; 10 civic URL/policy rechecks; 9581 playable identities retained')
