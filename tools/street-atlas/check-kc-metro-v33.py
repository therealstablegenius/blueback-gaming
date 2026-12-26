"""Check mapping improvements do not change or duplicate the existing identities."""
from pathlib import Path
import csv,json,hashlib,collections
root=Path(__file__).resolve().parents[2]/'docs/street-atlas'
base=root/'kc-metro-v33'
m=json.loads((base/'manifest.json').read_text())
tiles=json.loads((base/'tile-samples.json').read_text())
assert hashlib.sha256((base/'tile-samples.json').read_bytes()).hexdigest()==m['tile_sample_sha256']
prior={}
for ver in (29,30):
 for f in (root/f'kc-metro-v{ver}').glob('identities-*.csv'):
  for r in csv.DictReader(f.open()):
   assert r['street_key'] not in prior
   prior[r['street_key']]=r
already={r['street_key'] for v in (30,31,32) for r in csv.DictReader((root/f'kc-metro-v{v}/mapping-updates.csv').open())}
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
 assert r['verification'] in ('Public road-only tile reference matched; gameplay unverified','Local road-only fixture HUD and changing WGS84 walk/drive sample passed; flat terrain; not whole-street verification')
assert m['identity_total']==9581 and m['new_identities']==0
assert m['source_geometry_evidenced']==4563+len(updates)
assert m['identification_only']+m['source_geometry_evidenced']==m['identity_total']
assert m['local_gameplay_sample_coverage']+m['without_local_gameplay_sample']==m['identity_total']
samples=list(csv.DictReader((base/'gameplay-samples.csv').open()))
assert len(samples)==len({r['street_key'] for r in samples})==m['new_local_gameplay_samples']==2
for r in samples:
 assert r['street_key'] in hits and float(r['walk_m'])>=1.5 and float(r['drive_m'])>=1.5
 assert r['tile_url']==hits[r['street_key']][1]
assert m['local_gameplay_sample_coverage']==736+len(samples)
assert set(x['attributes']['GEOID'] for x in json.loads((base/'county-overlap.json').read_text())['features'])=={x['id'] for x in m['sources'] if not x['id'].startswith('place')}
scan=json.loads((base/'county-scan.json').read_text())
assert scan==m['county_scan'] and not scan['rows'] and sum(scan['holds'].values())==scan['groups_total']==14868
assert len(tiles)==m['tile_count']==24
old_tiles={tuple(t['tile']) for v in (29,30,31,32) for t in json.loads((root/f'kc-metro-v{v}/tile-samples.json').read_text()) if isinstance(t.get('tile'),list)}
assert not old_tiles.intersection(tuple(t['tile']) for t in tiles)
print(f"{len(updates)} unique prior identities gain source geometry evidence, zero new identities, two local gameplay samples.")
