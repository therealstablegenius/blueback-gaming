"""Check mapping improvements do not change or duplicate the existing identities."""
from pathlib import Path
import csv,json,hashlib,collections
root=Path(__file__).resolve().parents[2]/'docs/street-atlas'
base=root/'kc-metro-v39'
m=json.loads((base/'manifest.json').read_text())
tiles=json.loads((base/'tile-samples.json').read_text())
assert hashlib.sha256((base/'tile-samples.json').read_bytes()).hexdigest()==m['tile_sample_sha256']
prior={}
for ver in (29,30):
 for f in (root/f'kc-metro-v{ver}').glob('identities-*.csv'):
  for r in csv.DictReader(f.open()):
   assert r['street_key'] not in prior
   prior[r['street_key']]=r
already={r['street_key'] for v in (30,31,32,33,34,35,36,37,38) for r in csv.DictReader((root/f'kc-metro-v{v}/mapping-updates.csv').open())}
hits={}
for t in tiles:
 for r in t.get('matches',[]):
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
assert m['source_geometry_evidenced']==5726+len(updates)+m["london_additional_bundled_geometry"]
assert m['kc_source_geometry_evidenced']==5056+len(updates)
assert m['identification_only']+m['source_geometry_evidenced']==m['identity_total']
assert m['local_gameplay_sample_coverage']+m['without_local_gameplay_sample']==m['identity_total']
samples=list(csv.DictReader((base/'gameplay-samples.csv').open())) if (base/'gameplay-samples.csv').exists() else []
assert len(samples)==m['new_local_gameplay_samples']
for s in samples:
 r=next(r for r in updates if r['street_key']==s['street_key'])
 assert all(s[f]==r[f] for f in ('street','municipality','latitude','longitude','tile_url','verification'))
 assert 'walk/drive sample passed' in s['verification'] and float(s['walk_m'])>=1.5 and float(s['drive_m'])>=1.5
assert m['local_gameplay_sample_coverage']==773+len(samples)+m["london_additional_gameplay_sample_coverage"]
assert len(tiles)==m['tile_count']==73
old_tiles={tuple(t['tile']) for v in (29,30,31,32,33,34,35,36,37,38) for t in json.loads((root/f'kc-metro-v{v}/tile-samples.json').read_text()) if isinstance(t.get('tile'),list)}
assert len([t for t in tiles if t['priorVersion'] is None])==m['new_tile_count']==72
assert len([t for t in tiles if t['priorVersion'] is not None])==m['cached_tile_count']==1
assert not old_tiles.intersection(tuple(t['tile']) for t in tiles if t['priorVersion'] is None)
for t in tiles:
 if t['priorVersion'] is not None:
  old=json.loads((root/f"kc-metro-v{t['priorVersion']}/tile-samples.json").read_text())
  assert any(q['tile']==t['tile'] and q['roads']==t['roads'] for q in old)
assert sum(len(t.get('matches',[])) for t in tiles)==m['tile_samples_attempted']
failed=[t for t in tiles if t.get('error')]
assert len(failed)==m['failed_tile_count']
missing=[k for t in failed for k in t['missingReferenceKeys']]
assert len(set(missing))==len(missing)==m['unavailable_reference_count']
assert all(k in prior and k not in already and k not in hits for k in missing)
print(f"{len(updates)} unique prior identities gain source geometry evidence; zero new identities; {len(samples)} new local gameplay samples.")
