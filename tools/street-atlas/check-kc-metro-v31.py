"""Check mapping improvements do not change or duplicate the existing identities."""
from pathlib import Path
import csv,json,hashlib,collections
root=Path(__file__).resolve().parents[2]/'docs/street-atlas'
base=root/'kc-metro-v31'
m=json.loads((base/'manifest.json').read_text())
tiles=json.loads((base/'tile-samples.json').read_text())
assert hashlib.sha256((base/'tile-samples.json').read_bytes()).hexdigest()==m['tile_sample_sha256']
prior={}
for ver in (29,30):
 for f in (root/f'kc-metro-v{ver}').glob('identities-*.csv'):
  for r in csv.DictReader(f.open()):
   assert r['street_key'] not in prior
   prior[r['street_key']]=r
already={r['street_key'] for r in csv.DictReader((root/'kc-metro-v30/mapping-updates.csv').open())}
hits={}
for t in tiles:
 for r in t['matches']:
  if r['passed']:
   assert r['key'] not in hits
   hits[r['key']]=(r,t['url'])
updates=list(csv.DictReader((base/'mapping-updates.csv').open()))
assert len({r['street_key'] for r in updates})==len(updates)==len(hits)==m['tile_samples_passed']
for r in updates:
 k=r['street_key']; old=prior[k]; hit,url=hits[k]
 assert k not in already and 'Identified only' in old['mapping']
 for f in ('street','municipality','game_spaces','source_id','source_url','source_date','latitude','longitude','game_x_m','game_z_m'):
  assert old[f]==r[f]
 assert r['tile_url']==url and float(r['offset_m'])==hit['offsetM']<2
 assert 'gameplay unverified' in r['verification']
assert m['identity_total']==9581 and m['new_identities']==0
assert m['source_geometry_evidenced']==4272+len(updates)
assert m['identification_only']+m['source_geometry_evidenced']==m['identity_total']
assert m['local_gameplay_sample_coverage']+m['without_local_gameplay_sample']==m['identity_total']
play=list(csv.DictReader((base/'gameplay-samples.csv').open()))
assert len(play)==m['new_local_gameplay_samples']==2
assert len({r['street_key'] for r in play})==len(play)
for r in play:
 assert r['street_key'] in hits and float(r['walk_m'])>=1.5 and float(r['drive_m'])>=1.5
assert m['local_gameplay_sample_coverage']==734+len(play)
print(f'{len(updates)} unique prior identities gain source geometry evidence, no new identities.')
