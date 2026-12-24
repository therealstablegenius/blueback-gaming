"""Publish a conservative identity ledger from the reproducible six-county extract.

Run after extract-kc-metro-v29.py and dedup-kc-metro-v29.py with the same source cache.
No gameplay assets or boundaries are modified.
"""
import csv, json, math, hashlib, sys
from collections import Counter
from pathlib import Path
if len(sys.argv)!=3: raise SystemExit("usage: build-kc-metro-v29.py SOURCE_CACHE_DIR INVENTORY_DIR")
cache, base=map(Path,sys.argv[1:])
target=base/'kc-metro-v29'; target.mkdir(exist_ok=True)
rows=json.loads((cache/'final-candidates.json').read_text())
holds=json.loads((cache/'metro-alias-holds.json').read_text())
samples=json.loads((cache/'metro-tile-samples.json').read_text())
mapped={(s['key'],s['geoid']) for s in samples if s.get('passed')}
base_url='https://www2.census.gov/geo/tiger/TIGER2026/'
def road_url(c): return base_url+f'ROADS/tl_2026_{c}_roads.zip'
def place_url(s): return base_url+f'PLACE/tl_2026_{s}_place.zip'
a=6378137.; f=1/298.257223563; e2=f*(2-f); lat0=39.1068; lon0=-94.5558
denom=math.sqrt(1-e2*math.sin(math.radians(lat0))**2); N=a/denom; M=a*(1-e2)/denom**3
fields=['street_key','municipality','street','game_spaces','source_id','source_url','source_date','all_source_ids','source_spellings','latitude','longitude','game_x_m','game_z_m','frame','mapping','verification','added','municipality_geoid','overlap_m','place_source_url']
def row(r):
 lon,lat=r['point']; match=(r['key'],r['geoid']) in mapped
 return ['metro-'+r['geoid']+'-'+r['key'].replace(' ','_'),r['municipality'],r['name'],'Kansas City in 3D|Truth Ave live exterior',r['linearId'],road_url(r['county']),'2026-10-14','|'.join(c+':'+i for c,i in r['all_ids']),r['name'],lat,lon,round(math.radians(lon-lon0)*N*math.cos(math.radians(lat0)),2),round(-math.radians(lat-lat0)*M,2),'kc','Live tile source geometry sampled' if match else 'Identified only; live tile availability not individually checked','Public road-only tile reference matched; gameplay unverified' if match else 'Spatial identity verified; gameplay unverified','v29',r['geoid'],r['length'],place_url(r['geoid'][:2])]
# Small versioned files for review rather than one large file.
for n in range(0,len(rows),400):
 with (target/f'identities-{n//400+1:02}.csv').open('w',newline='') as fh:
  w=csv.writer(fh,lineterminator='\n');w.writerow(fields);w.writerows(map(row,rows[n:n+400]))
with (target/'alias-holds.csv').open('w',newline='') as fh:
 w=csv.writer(fh,lineterminator='\n');w.writerow(fields+['alternate_normalized_names']);w.writerows([row(r)[:14]+['HELD','Possible shared centerline/name alias; not counted','v29']+row(r)[17:]+['|'.join(r['alternateNames'])] for r in holds])
(target/'tile-samples.json').write_text(json.dumps(samples,indent=2)+'\n')
sources=[]
for c in ['20091','20209','29037','29047','29095','29165','place-20','place-29']:
 p=cache/(c+'.zip')
 sources.append({'id':c,'url':place_url(c[-2:]) if c.startswith('place') else road_url(c),'date':'2026-10-14','sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size})
counts=Counter(r['municipality'] for r in rows)
manifest={'version':29,'review_date':'2026-12-23','source_terms':'U.S. Government public domain','source_terms_url':'https://www.census.gov/about/policies/quality/copyright.html','sources':sources,'grid_wgs84':[-94.784,38.82,-94.344,39.4],'normalized_identities':len(rows),'alias_holds':len(holds),'tile_samples_total':len(samples),'tile_samples_counted':sum((r['key'],r['geoid']) in mapped for r in rows),'municipalities':dict(sorted(counts.items())),'game_spaces':['Kansas City in 3D','Truth Ave live exterior'],'notes':'Only named local S1400 line overlap >=20m within a clipped incorporated-place interior. Reference coordinates are not surveyed checkpoints. Existing KCMO and I-70 names and direction variants conservatively excluded. No whole-street gameplay claim.'}
(target/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
