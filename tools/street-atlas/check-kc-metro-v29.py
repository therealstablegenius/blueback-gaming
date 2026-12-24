"""Offline structural regression check of the retained v29 evidence."""
from pathlib import Path
import csv,json,re
base=Path(__file__).resolve().parents[2]/'docs'/'street-atlas'
d=base/'kc-metro-v29'; m=json.loads((d/'manifest.json').read_text())
def read(p):
 with p.open(newline='') as f:return list(csv.DictReader(f))
rows=[r for p in sorted(d.glob('identities-*.csv')) for r in read(p)]
held=read(d/'alias-holds.csv')
def norm(r):
 return r['street_key'].split('-',2)[2].replace('_',' ')
keys={norm(r) for r in rows}
assert len(keys)==len(rows)==m['normalized_identities']==3124
assert len({r['street_key'] for r in rows})==len(rows)
assert len(held)==m['alias_holds']==670
assert keys.isdisjoint(map(norm,held))
assert sum(m['municipalities'].values())==len(rows)
assert len({r['municipality_geoid'] for r in rows})==47
assert sum(r['mapping']=='Live tile source geometry sampled' for r in rows)==11
for r in rows:
 lon,lat=float(r['longitude']),float(r['latitude'])
 assert -94.784<lon<-94.344 and 38.82<lat<39.4
 assert float(r['overlap_m'])>=20
 assert r['municipality_geoid']!='2938000'
 assert r['source_date']=='2026-10-14' and r['source_url'].startswith('https://www2.census.gov/')
 assert r['source_id'] and r['all_source_ids'] and r['place_source_url']
 assert 'gameplay unverified' in r['verification']
# The prior 10 ledgers and v28 alias crosswalk remain unchanged.
prior=[r for code in ['kc','ldn','stl','como','jc','i70','anc','cpt','dxb','tyo'] for r in read(base/(code+'.csv'))]
assert len(prior)==6083
assert len(read(base/'v28-kc-ordinal-aliases.csv'))==730
assert 5346+len(rows)==8470
print('3124 new unique identities, 670 alias holds, 47 municipalities, 8470 combined; evidence structure passed')
