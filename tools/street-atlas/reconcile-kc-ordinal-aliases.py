#!/usr/bin/env python3
"""Conservative identity crosswalk; retain all original spatial evidence in kc.csv.

Ordinary numbered-street spelling (e.g. E 39 St / E 39th St) does not
create a separate street in the same municipality. Keep direction and
road suffix untouched. Reference agreement is not a full connectivity test.
"""
import argparse
import collections
import csv
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / 'docs' / 'street-atlas'
AREAS = 'ldn kc stl como jc i70 anc cpt dxb tyo'.split()
FIELDS = ('alias_key canonical_key municipality alias_name canonical_name '
          'alias_latitude alias_longitude canonical_latitude canonical_longitude '
          'reference_offset_m reference_status').split()

def ordinal_identity(row):
    normalized = ' '.join(re.sub(r'^(\d+)(st|nd|rd|th)$', r'\1', token)
                          for token in row['street'].casefold().split())
    return row['municipality'].casefold(), normalized

def load(code):
    with (ATLAS / (code + '.csv')).open(encoding='utf-8', newline='') as handle:
        return list(csv.DictReader(handle))

def alias_rows(rows):
    groups = collections.defaultdict(list)
    for row in rows:
        # No holds or unrelated spelling differences are promoted.
        if 'hold' not in row['mapping'].casefold():
            groups[ordinal_identity(row)].append(row)
    out = []
    for group in groups.values():
        if len(group) == 1:
            continue
        # Retain earlier linked evidence keys first. The original CSV includes
        # local/route records before live imports, so stable row order is useful.
        canonical = min(group, key=lambda r: (r['mapping'] == 'Live TIGERweb tile centerline',
                                              rows.index(r)))
        for alias in group:
            if alias is canonical:
                continue
            assert alias['street_key'] != canonical['street_key']
            assert ordinal_identity(alias) == ordinal_identity(canonical)
            lat, lon = float(alias['latitude']), float(alias['longitude'])
            clat, clon = float(canonical['latitude']), float(canonical['longitude'])
            offset = math.hypot((lon-clon)*111195*math.cos(math.radians((lat+clat)/2)),
                                (lat-clat)*111195)
            out.append(dict(alias_key=alias['street_key'], canonical_key=canonical['street_key'],
                            municipality=alias['municipality'], alias_name=alias['street'],
                            canonical_name=canonical['street'], alias_latitude=alias['latitude'],
                            alias_longitude=alias['longitude'], canonical_latitude=canonical['latitude'],
                            canonical_longitude=canonical['longitude'], reference_offset_m=f'{offset:.2f}',
                            reference_status='same six-decimal reference' if (round(lat,6),round(lon,6)) ==
                            (round(clat,6),round(clon,6)) else 'same normalized name; continuity unverified'))
    return sorted(out, key=lambda row: row['alias_key'])

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Regenerate the versioned crosswalk')
    parser.add_argument('--canonical-kc', type=Path,
                        help='Optional full canonical CSV: one row per normalized identity, linked source keys')
    args = parser.parse_args()
    rows = load('kc')
    aliases = alias_rows(rows)
    path = ATLAS / 'v28-kc-ordinal-aliases.csv'
    if args.write:
        with path.open('w', encoding='utf-8', newline='') as file:
            writer = csv.DictWriter(file, fieldnames=FIELDS, lineterminator='\n')
            writer.writeheader()
            writer.writerows(aliases)
    else:
        with path.open(encoding='utf-8', newline='') as file:
            assert aliases == list(csv.DictReader(file)), 'Crosswalk drift'
    mapping = {a['alias_key']: a['canonical_key'] for a in aliases}
    assert len(mapping) == len(aliases)
    assert not set(mapping) & set(mapping.values()), 'Canonical target cannot itself be an alias'
    groups = collections.defaultdict(list)
    for row in rows:
        groups[mapping.get(row['street_key'],row['street_key'])].append(row)
    assert len(groups) == len(rows)-len(aliases)
    if args.canonical_kc:
        with args.canonical_kc.open('w', encoding='utf-8', newline='') as file:
            fields = list(rows[0]) + ['associated_source_keys']
            writer = csv.DictWriter(file, fieldnames=fields, lineterminator='\n')
            writer.writeheader()
            for key, members in groups.items():
                canonical = dict(next(r for r in members if r['street_key']==key))
                for field in ('game_spaces','all_source_ids','source_spellings'):
                    canonical[field] = ' | '.join(dict.fromkeys(v.strip() for r in members
                                       for v in r[field].split('|') if v.strip()))
                canonical['associated_source_keys'] = ' | '.join(r['street_key'] for r in members)
                writer.writerow(canonical)
    total = sum(sum('hold' not in r['mapping'].casefold() for r in load(area)) for area in AREAS)
    exact = sum(a['reference_status']=='same six-decimal reference' for a in aliases)
    print(f'Raw eligible keys: {total}; KC aliases: {len(aliases)} ({exact} same reference); '
          f'normalized KC: {len(groups)}; normalized total: {total-len(aliases)}')
    # Preserve meaningfully different directional and road suffix tokens.
    a = dict(municipality='Kansas City', street='E 39th St')
    assert ordinal_identity(a) == ordinal_identity(dict(a,street='E 39 St'))
    for spelling in ('W 39 St','E 39 Ter','E 139 St'):
        assert ordinal_identity(a) != ordinal_identity(dict(a,street=spelling))

if __name__ == '__main__':
    main()
