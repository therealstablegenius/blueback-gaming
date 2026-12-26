"""Reconcile current distinct keys without changing any historical evidence."""
import csv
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
manifest = json.loads((ATLAS/'kc-metro-v45/manifest.json').read_text())
assert len(all_keys) == manifest['identity_total'] == 9581
v45 = unique(rows(ATLAS/'kc-metro-v45/mapping-updates.csv'))
previous = {row['street_key'] for v in (*range(30,40),43,44) for row in rows(ATLAS/f'kc-metro-v{v}/mapping-updates.csv')}
assert v45 <= all_keys and not v45 & previous
assert len(v45) == manifest['tile_samples_passed'] == 43
assert alias['aliasKey'] not in v45
print(counts, len(all_keys), 'distinct; 419 to 10,000')
