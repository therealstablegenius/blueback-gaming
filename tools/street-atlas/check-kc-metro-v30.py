"""Check the new ledger and cumulative counts without a network or GDAL."""
import csv, json, re
from collections import Counter
from pathlib import Path
base=Path(__file__).resolve().parents[2]/'docs'/'street-atlas'; d=base/'kc-metro-v30'
def read(p):
 with p.open(newline='') as f:return list(csv.DictReader(f))
m=json.loads((d/'manifest.json').read_text()); p=json.loads((base/'kc-metro-v29/manifest.json').read_text())
rows=[r for f in sorted(d.glob('identities-*.csv')) for r in read(f)]
old=[r for f in sorted((base/'kc-metro-v29').glob('identities-*.csv')) for r in read(f)]
prior=old+read(base/'kc.csv')+read(base/'i70.csv')
priorids={i for r in prior for i in re.findall(r'\d{8,}',r['source_id']+'|'+r['all_source_ids'])}
ids=set()
assert m['sources']==p['sources'] and m['grid_wgs84']==p['grid_wgs84']
assert len(rows)==len({r['street_key'] for r in rows})==m['normalized_identities']==1111
assert not ({r['street_key'] for r in prior}&{r['street_key'] for r in rows})
assert Counter(r['municipality'] for r in rows)==m['municipalities_and_unincorporated_counties']
assert sum(m['holds'].values())+len(rows)==m['groups_reviewed']
assert m['combined_identities']==8470+len(rows)==9581
def normalized_without_direction(r):
 key=r['street_key'].split('-',3)[3] if r['jurisdiction_id'].startswith('uninc-') else r['street_key'].split('-',2)[2]
 return (r['jurisdiction_id'],tuple(t for t in key.split('_') if t not in ('n','s','e','w','ne','nw','se','sw')))
assert len({normalized_without_direction(r) for r in rows})==len(rows)
for r in rows:
 assert -94.784<float(r['longitude'])<-94.344 and 38.82<float(r['latitude'])<39.4
 assert float(r['overlap_m'])>=20
 assert r['source_date']=='2026-10-14' and r['source_url'].startswith('https://www2.census.gov/')
 assert r['source_id'] and r['all_source_ids'] and r['place_source_url']
 assert 'gameplay unverified' in r['verification']
 pids={i for i in re.findall(r'\d{8,}',r['all_source_ids'])}
 assert r['source_id'] in pids and not(pids & (priorids|ids))
 ids.update(pids)
 if r['separation_lower_bound_m']: assert float(r['separation_lower_bound_m'])>=750 and r['closest_guard']
 else: assert not r['closest_guard']
 if r['jurisdiction_id'].startswith('uninc-'): assert not r['municipality_geoid'] and r['municipality'].startswith('Unincorporated ')
 else: assert r['municipality_geoid']==r['jurisdiction_id']!='2938000'
updates=read(d/'mapping-updates.csv')
assert len(updates)==len({r['street_key'] for r in updates})==m['prior_mapping_updates']==165
assert {r['street_key'] for r in updates}<={r['street_key'] for r in old if r['mapping']!='Live tile source geometry sampled'}
assert sum(r['mapping']=='Live tile source geometry sampled' for r in rows)==m['new_mapped']==15
assert all('gameplay unverified' in r['verification'] for r in updates)
samples=json.loads((d/'tile-samples.json').read_text())
assert sum(len(t['matches']) for t in samples)==m['tile_samples_total']==182
assert sum(s['passed'] for t in samples for s in t['matches'])==m['tile_samples_passed']==180
print('1111 distinct new metro identities; 9581 combined; 180 new sampled source references; cumulative ledger checks passed.')
local=read(d/'gameplay-samples.csv')
assert len(local)==len({r['street_key'] for r in local})==2
assert {r['street_key'] for r in local}<={r['street_key'] for r in updates}
assert all(float(r['walk_m'])>1 and float(r['drive_m'])>1 and 'not ' in r['verification'] for r in local)
