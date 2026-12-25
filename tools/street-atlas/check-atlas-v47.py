"""Reconcile current distinct keys without changing any historical evidence."""
import csv
import hashlib
import json
from pathlib import Path

ATLAS = Path(__file__).resolve().parents[2] / 'docs/street-atlas'
FILES = ('ldn', 'kc', 'stl', 'como', 'jc', 'i70', 'anc', 'cpt', 'dxb', 'tyo')

def rows(path):
    with path.open(newline='') as file:
        return list(csv.DictReader(file))

def unique(records):
    keys = {row['street_key'] for row in records}
    assert len(keys) == len(records)
    return keys

alias = json.loads((ATLAS/'sources/kc-olathe-carriage-v45-2026-12-25.json').read_text())
ordinal_aliases = {row['alias_key'] for row in rows(ATLAS/'v28-kc-ordinal-aliases.csv')}
counts = {}
all_keys = set()
for name in FILES:
    keys = unique([row for row in rows(ATLAS/f'{name}.csv') if 'hold' not in row['mapping'].lower()])
    if name == 'kc':
        assert ordinal_aliases <= keys
        keys -= ordinal_aliases
        for v in (29,30):
            imports = unique([r for file in (ATLAS/f'kc-metro-v{v}').glob('identities-*.csv') for r in rows(file)])
            assert not keys & imports
            keys |= imports
        assert alias['aliasKey'] in keys and alias['canonicalKey'] in keys
        keys.remove(alias['aliasKey'])
    assert not all_keys & keys
    counts[name] = len(keys)
    all_keys |= keys

assert counts == dict(ldn=976,kc=7672,stl=168,como=149,jc=115,i70=1,anc=61,cpt=224,dxb=132,tyo=83)
previous = {row['street_key'] for v in (*range(30,40),43,44,45,46)
            for row in rows(ATLAS/f'kc-metro-v{v}/mapping-updates.csv')}
folder = ATLAS/'kc-metro-v47'
manifest = json.loads((folder/'manifest.json').read_text())
updates = unique(rows(folder/'mapping-updates.csv'))
tiles = folder/'tile-samples.json'
assert hashlib.sha256(tiles.read_bytes()).hexdigest() == manifest['tile_sample_sha256']
matched = [s for t in json.loads(tiles.read_text()) for s in t['matches'] if s['passed']]
assert {s['key'] for s in matched} == updates and len(matched) == len(updates) == manifest['tile_samples_passed']
assert updates <= all_keys and not updates & previous
assert alias['aliasKey'] not in updates
assert len(all_keys) == manifest['identity_total'] == 9581 and manifest['remaining'] == 419
for slug,city in [('london','ldn'),('cpt','cpt')]:
    review = json.loads((ATLAS/f'sources/{slug}-v47-road-review-2026-12-25.json').read_text())
    retained = [way for way in review['ways'] if not way['hold']]
    keys = {way['street_key'] for way in retained}
    assert keys == {row['street_key'] for row in rows(ATLAS/f'{city}.csv') if 'v47' in row['mapping']}
    catalog = (ATLAS/f'{slug}-v47-integrated.json').read_bytes()
    gate = json.loads((ATLAS/f'{slug}-v47-gate.json').read_text())
    assert gate['centerlinePackSha256'] == hashlib.sha256(catalog).hexdigest()
    assert gate['sourceWays'] == len(retained) and gate['additionalGeometryNames'] == len(keys)
    assert set(gate['heldWays']) == {str(way['source_id']) for way in review['ways'] if way['hold']}
    assert set(gate['layouts']) == {'desktop', 'touch'}
    for layout in gate['layouts'].values():
        checks = layout['sourceCheckpoints']
        assert checks['total'] == checks['exact'] == gate['baselineCheckpoints']['total']
        assert not checks['blocked'] and not checks['roundtripFailures']
print(counts, len(all_keys), 'distinct; 419 to 10,000;', len(updates), 'new KC geometry samples')
