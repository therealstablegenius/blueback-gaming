"""Verify the world-tour inventory against the retained source linework."""
import csv
import json
from pathlib import Path

ATLAS = Path(__file__).resolve().parents[2] / 'docs/street-atlas'
OFFLINE = {
    'cpt': (18.409, -33.930, 18.431, -33.905),
    'dxb': (55.265, 25.190, 55.291, 25.226),
    'tyo': (139.691, 35.657, 139.715, 35.679),
}
EXPECTED = {'cpt': (224, 202), 'dxb': (132, 115), 'tyo': (83, 75)}


def crosses_box(a, b, bounds):
    if a == b:
        return False
    low, high = 0, 1
    for start, end, minimum, maximum in zip(a, b, bounds[:2], bounds[2:]):
        delta = end - start
        if delta == 0:
            if not minimum <= start <= maximum:
                return False
            continue
        enter, leave = sorted(((minimum - start) / delta, (maximum - start) / delta))
        low, high = max(low, enter), min(high, leave)
        if high <= low:
            return False
    return True


for city, offline in OFFLINE.items():
    source = json.loads((ATLAS / f'sources/{city}-v22.json').read_text())
    ways = {w['id']: w for w in source['ways']}
    with (ATLAS / f'{city}.csv').open() as file:
        ledger = {r['street_key']: r for r in csv.DictReader(file)}
    identified = [r for r in ledger.values() if r['mapping'] != 'Identity hold']
    offline_count = 0
    for row in identified:
        parts = [part for key in row['all_source_ids'].split('|') for part in ways[key]['parts']]
        segments = [(a, b) for part in parts for a, b in zip(part, part[1:])]
        assert any(crosses_box(a, b, source['bounds']) for a, b in segments), row['street_key']
        offline_count += any(crosses_box(a, b, offline) for a, b in segments)
    assert (len(identified), offline_count) == EXPECTED[city]
    print(f'{city}: {len(identified)} identified, {offline_count} overlap the offline box')

    if city == 'cpt':
        sachs = ways[ledger['cpt-sachs_st']['source_id']]
        bloem = ways['8056633']
        assert sachs['name'] == 'Sachs Street' and bloem['name'] == 'Upper Bloem Street'
        assert sachs['parts'][0][-1] == bloem['parts'][0][0], 'missing named handoff'
        assert ledger['cpt-sachs_st']['mapping'].startswith(('Identified only', 'Bundled OSM public surface centerline'))
        assert ledger['cpt-lower_st']['mapping'] == 'Identity hold'
        witness = json.loads((ATLAS / 'sources/cpt-v44-street-names-2026-12-25.json').read_text())
        assert witness['offlineBboxWgs84'] == list(offline)
        for way in witness['osmWays']:
            assert ways[str(way['id'])]['version'] == way['version']
        assert all(0 < r['maxOffsetM'] < 4 for r in witness['municipalLayer']['comparison'])
