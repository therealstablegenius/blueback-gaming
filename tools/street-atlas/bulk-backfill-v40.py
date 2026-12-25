"""Recover multi-segment public centerlines without changing runtime or identity counts.

Inputs: dated Greater London Geofabrik road subset (GeoJSON, WGS84), exact
v29 Census county/place archives. Output is source evidence, NOT an offline
game bundle. New or ambiguous names are held for independent reconciliation.
Run with system Python/GDAL (no remote services).
"""
import csv
import hashlib
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from osgeo import ogr, osr

BASE = Path(__file__).resolve().parents[2] / 'docs/street-atlas'
DIR = dict(zip('n s e w ne nw se sw'.split(), 'north south east west northeast northwest southeast southwest'.split()))
SUFFIX = dict(zip('st str ave av blvd rd dr ln ct pl pkwy ter trl cir hwy sq trfy'.split(),
                  'street street avenue avenue boulevard road drive lane court place parkway terrace trail circle highway square trafficway'.split()))
LDN_BOX = (-.1300, 51.4985, -.0725, 51.5145)
KC_BOX = (-94.784, 38.82, -94.344, 39.4)
WGS = osr.SpatialReference()
WGS.ImportFromEPSG(4326)
WGS.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)

def norm(name):
    # Retain a meaningful directional; suffix before trailing directional also
    # expands (Main St N). Never expand St at the beginning (Saint).
    words = re.findall(r'[a-z0-9]+', name.casefold().replace("’", "").replace("'", "").replace('&', ' and '))
    if not words:
        return ''
    for i in {0, len(words)-1}:
        words[i] = DIR.get(words[i], words[i])
    i = len(words)-2 if len(words)>2 and words[-1] in DIR.values() else len(words)-1
    if i > 0:
        words[i] = SUFFIX.get(words[i], words[i])
    return ' '.join(words)

def readcsv(path):
    with path.open(newline='') as f:
        return list(csv.DictReader(f))

def dump(path, obj):
    path.write_text(json.dumps(obj, separators=(',', ':'), ensure_ascii=False) + '\n')

def polygon(box):
    x,y,a,b = box
    return ogr.CreateGeometryFromWkt(f'POLYGON (({x} {y},{a} {y},{a} {b},{x} {b},{x} {y}))')

def transform(layer):
    src = layer.GetSpatialRef().Clone()
    src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return osr.CoordinateTransformation(src, WGS)

def lines(g):
    if g.GetGeometryName() == 'LINESTRING':
        yield g
    else:
        for i in range(g.GetGeometryCount()):
            yield from lines(g.GetGeometryRef(i))

def clipped_segments(g, boundary):
    if not g.Intersects(boundary):
        return []
    return [[[round(x,7),round(y,7)] for x,y,*_ in ln.GetPoints()]
            for ln in lines(g.Intersection(boundary)) if ln.GetPointCount() >= 2 and ln.Length() > 0]

def distance_m(point, parts):
    x,y = point
    a = 111320 * math.cos(math.radians(y))
    b = 111132
    best = math.inf
    for line in parts:
        for p,q in zip(line,line[1:]):
            px,py = (p[0]-x)*a,(p[1]-y)*b
            dx,dy = (q[0]-p[0])*a,(q[1]-p[1])*b
            d=dx*dx+dy*dy
            if d:
                t=max(0,min(1,-(px*dx+py*dy)/d))
                best=min(best,math.hypot(px+t*dx,py+t*dy))
    return best

def row_result(r, segments, source, offset):
    return dict(street_key=r['street_key'], municipality=r['municipality'], street=r['street'],
                game_spaces=r['game_spaces'], reference=[float(r['longitude']),float(r['latitude'])],
                source=source, reference_offset_m=round(offset,3), segments=segments,
                mapping='Source geometry cached for review; runtime and gameplay status unchanged')

def london(cache, out):
    rows=readcsv(BASE/'ldn.csv')
    by_name=defaultdict(list)
    ids=defaultdict(set)
    for r in rows:
        for n in [r['street'],*r['source_spellings'].split('|')]:
            if n.strip():
                by_name[norm(n)].append(r)
        for i in re.findall(r'\b\d+\b',r['all_source_ids']+'|'+r['source_id']):
            ids[r['street_key']].add(i)
    boundary=polygon(LDN_BOX)
    src=json.loads((cache/'london-roads.geojson').read_text())
    segments=defaultdict(list); holds=Counter(); candidates=defaultdict(list)
    classes={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','pedestrian','footway','path','cycleway','steps'}
    for feature in src['features']:
        p=feature['properties']
        n=p.get('name') or ''
        i=str(p.get('osm_id') or '')
        if not i or p.get('highway') not in classes or not norm(n):continue
        geom=ogr.CreateGeometryFromJson(json.dumps(feature['geometry']))
        if geom is None:continue
        parts=clipped_segments(geom,boundary)
        if not parts:continue
        seg=dict(source_id=i,source_url='https://www.openstreetmap.org/way/'+i,
                 source_name=n,highway=p['highway'],source_date=p.get('osm_timestamp'),source_version=p.get('osm_version'),
                 tags={k:p[k] for k in ('bridge','layer','tunnel','covered','oneway','access','motor_vehicle','vehicle','junction','foot','bicycle','service','width','surface','lanes','area','indoor','ford') if p.get(k) is not None},geometry={'type':'MultiLineString','coordinates':parts})
        possible={r['street_key']:r for r in by_name[norm(n)]}
        if not possible:
            candidates[norm(n)].append(seg);continue
        # Unique name alone is not enough to create or attach a new segment.
        # Match established source ID, preserve source way evidence.
        exact=[r for r in possible.values() if i in ids[r['street_key']]]
        if len(exact)!=1:holds['ambiguous_or_unlisted_source_id']+=1;continue
        segments[exact[0]['street_key']].append(seg)
    matched=[]; unresolved=[]
    for r in rows:
        if r['mapping'].startswith('Local ') or r['mapping'].startswith('Bundled '):continue
        ss=segments[r['street_key']]
        if not ss:unresolved.append(r['street_key']);continue
        off=distance_m([float(r['longitude']),float(r['latitude'])],[p for s in ss for p in s['geometry']['coordinates']])
        if off>20:holds['reference_distance_over_20m']+=1;unresolved.append(r['street_key']);continue
        matched.append(row_result(r,ss,'Geofabrik Greater London OSM 2026-12-24',off))
    dump(out/'london-source-backfill.json',matched)
    # Candidate names are explicitly NOT new counted identities; roads may be
    # aliases, restricted, grade-separated, or continuity beyond old boundaries.
    dump(out/'london-new-name-holds.json',[dict(normalized_name=k,segments=v,verification='Unreviewed candidate; not counted') for k,v in sorted(candidates.items())])
    digest=hashlib.sha256((cache/'london.pbf').read_bytes()).hexdigest()
    return dict(source_url='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',
                source_date='2026-12-24',source_sha256=digest,terms='https://www.openstreetmap.org/copyright',
                attribution='© OpenStreetMap contributors, ODbL 1.0',bbox=LDN_BOX,features_read=len(src['features']),
                backfilled=len(matched),segments=sum(len(r['segments']) for r in matched),
                unresolved=len(unresolved),new_name_holds=len(candidates),holds=dict(holds))

def kc(cache,out):
    manifest=json.loads((BASE/'kc-metro-v29/manifest.json').read_text())
    for s in manifest['sources']:
        p=cache/(s['id']+'.zip')
        assert p.stat().st_size==s['bytes'] and hashlib.sha256(p.read_bytes()).hexdigest()==s['sha256'], s['id']
    rows={r['street_key']:r for v in (29,30) for f in (BASE/f'kc-metro-v{v}').glob('identities-*.csv') for r in readcsv(f)}
    known={k for k,r in rows.items() if not r['mapping'].startswith('Identified only')}
    for v in range(30,40):known.update(r['street_key'] for r in readcsv(BASE/f'kc-metro-v{v}/mapping-updates.csv'))
    pending={k:r for k,r in rows.items() if k not in known}
    index=defaultdict(list)
    for r in pending.values():
        for i in r['all_source_ids'].split('|'):
            index[tuple(i.split(':'))].append(r)
    grid=polygon(KC_BOX); munis={}; incorporated=None
    for state in ('20','29'):
        ds=ogr.Open('/vsizip/'+str(cache/f'place-{state}.zip')); ly=ds.GetLayer(); tx=transform(ly)
        for f in ly:
            if f.GetField('LSAD') not in ('25','43','47'):continue
            g=f.GetGeometryRef().Clone();g.Transform(tx)
            if not g.IsValid():g=g.MakeValid()
            if not g.Intersects(grid):continue
            g=g.Intersection(grid)
            incorporated=g.Clone() if incorporated is None else incorporated.Union(g)
            g=g.Buffer(-.00005)
            if not g.IsEmpty():munis[f.GetField('GEOID')]=g
    uninc=grid.Difference(incorporated).Buffer(-.00005)
    segments=defaultdict(list); holds=Counter(); seen_count=0
    for county in ('29095','29047','29165','29037','20209','20091'):
        ds=ogr.Open('/vsizip/'+str(cache/f'{county}.zip'));ly=ds.GetLayer();tx=transform(ly)
        for f in ly:
            seen_count+=1
            sid=str(f.GetField('LINEARID')); targets=index[(county,sid)]
            if not targets:continue
            n=f.GetField('FULLNAME') or ''
            if f.GetField('MTFCC')!='S1400':holds['road_class']+=1;continue
            g=f.GetGeometryRef().Clone();g.Transform(tx)
            for r in targets:
                if norm(n) not in {norm(x) for x in [r['street'],*r['source_spellings'].split('|')]}:
                    holds['name_conflict']+=1;continue
                jurisdiction=r.get('jurisdiction_id') or r['municipality_geoid']
                boundary=uninc if jurisdiction=='uninc-'+county else munis.get(jurisdiction)
                if boundary is None:holds['jurisdiction']+=1;continue
                parts=clipped_segments(g,boundary)
                if not parts:holds['no_positive_overlap']+=1;continue
                segments[r['street_key']].append(dict(source_id=sid,county=county,source_name=n,
                   source_url=f'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_{county}_roads.zip',
                   source_date='2026-10-14',geometry={'type':'MultiLineString','coordinates':parts}))
        print('KC county',county,'features scanned',seen_count,'pending matches',len(segments),flush=True)
    matched=[]; unresolved=[]
    for key,r in sorted(pending.items()):
        ss=segments[key]
        reference=[float(r['longitude']),float(r['latitude'])]
        off=distance_m(reference,[p for s in ss for p in s['geometry']['coordinates']])
        if off>2:unresolved.append(key);continue
        matched.append(row_result(r,ss,'Census TIGER2026 six county exact archive hashes',off))
    dump(out/'kc-source-backfill.json',matched)
    dump(out/'kc-unresolved.json',unresolved)
    return dict(archive_hashes_verified=len(manifest['sources']),source_terms=manifest['source_terms_url'],
                sources=manifest['sources'],bbox=KC_BOX,features_read=seen_count,backfilled=len(matched),
                segments=sum(len(r['segments']) for r in matched),unresolved=len(unresolved),
                max_reference_offset_m=max(r['reference_offset_m'] for r in matched),holds=dict(holds))

if __name__=='__main__':
    cache,out=map(Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
    if sys.argv[3]=='ldn':data=london(cache,out)
    elif sys.argv[3]=='kc':data=kc(cache,out)
    else:raise SystemExit('choose ldn or kc')
    dump(out/(sys.argv[3]+'-manifest.json'),data);print(json.dumps(data,indent=2))
