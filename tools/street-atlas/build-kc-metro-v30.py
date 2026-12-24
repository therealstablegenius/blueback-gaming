"""Build the next metro identity ledger without changing any prior evidence.
Run after extract-kc-metro-v30.py; supply the recorded road-only tile probes.
"""
import csv, json, math, hashlib, sys
from collections import Counter
from pathlib import Path
if len(sys.argv)!=5: raise SystemExit("usage: build-kc-metro-v30.py INVENTORY_DIR SOURCE_CACHE_DIR CANDIDATES_JSON TILE_SAMPLES_JSON")
base, cache, candidates, sample_file=map(Path,sys.argv[1:])
target=base/'kc-metro-v30'; target.mkdir(exist_ok=True)
data=json.loads(candidates.read_text()); rows=data['rows']; samples=json.loads(sample_file.read_text())
prior_manifest=json.loads((base/'kc-metro-v29/manifest.json').read_text())
for s in prior_manifest['sources']:
 p=cache/(s['id']+'.zip')
 assert p.stat().st_size==s['bytes'] and hashlib.sha256(p.read_bytes()).hexdigest()==s['sha256'],s['id']
def read(p):
 with p.open(newline='') as fh:return list(csv.DictReader(fh))
prior=[r for p in sorted((base/'kc-metro-v29').glob('identities-*.csv')) for r in read(p)]
old={(r['municipality_geoid'],r['street_key'].split('-',2)[2].replace('_',' ')):r for r in prior}
current={(r['geoid'],r['key']):r for r in rows}
passed={}
for t in samples:
 for s in t['matches']:
  key=(s['geoid'],s['key'])
  if s['passed'] and (key in current or (key in old and old[key]['mapping']!='Live tile source geometry sampled')):
   # The exact same candidate reference must be retained by the final pass.
   ref=current[key]['point'] if key in current else [float(old[key]['longitude']),float(old[key]['latitude'])]
   if max(abs(x-y) for x,y in zip(s['point'],ref))<1e-7:
    passed[key]=(t,s)
a=6378137.; f=1/298.257223563; e2=f*(2-f); lat0=39.1068; lon0=-94.5558
denom=math.sqrt(1-e2*math.sin(math.radians(lat0))**2); N=a/denom; M=a*(1-e2)/denom**3
base_url='https://www2.census.gov/geo/tiger/TIGER2026/'
fields=['street_key','municipality','street','game_spaces','source_id','source_url','source_date','all_source_ids','source_spellings','latitude','longitude','game_x_m','game_z_m','frame','mapping','verification','added','municipality_geoid','overlap_m','place_source_url','jurisdiction_id','separation_lower_bound_m','closest_guard']
def key(r):return 'metro-'+r['geoid']+'-'+r['key'].replace(' ','_')
def row(r):
 lon,lat=r['point']; geo=r['geoid']; match=(geo,r['key']) in passed
 return [key(r),r['municipality'],r['name'],'Kansas City in 3D|Truth Ave live exterior',r['linearId'],base_url+f"ROADS/tl_2026_{r['county']}_roads.zip",'2026-10-14','|'.join(c+':'+i for c,i in r['all_ids']),'|'.join(r['all_names']),lat,lon,round(math.radians(lon-lon0)*N*math.cos(math.radians(lat0)),2),round(-math.radians(lat-lat0)*M,2),'kc','Live tile source geometry sampled' if match else 'Identified only; live tile availability not individually checked','Public road-only tile reference matched; gameplay unverified' if match else 'Spatial identity verified; gameplay unverified','v30','' if geo.startswith('uninc-') else geo,r['length'],base_url+f"PLACE/tl_2026_{r['county'][:2]}_place.zip",geo,r['separation_lower_bound_m'],r['closest_guard']]
for n in range(0,len(rows),400):
 with (target/f'identities-{n//400+1:02}.csv').open('w',newline='') as fh:
  w=csv.writer(fh,lineterminator='\n');w.writerow(fields);w.writerows(map(row,rows[n:n+400]))
# Prior-row mapping updates are distinct associations, not new identities.
with (target/'mapping-updates.csv').open('w',newline='') as fh:
 w=csv.writer(fh,lineterminator='\n');w.writerow(['street_key','street','municipality','latitude','longitude','tile_url','offset_m','mapping','verification'])
 for k,(t,s) in sorted(passed.items()):
  if k in old:
   r=old[k]
   w.writerow([r['street_key'],r['street'],r['municipality'],s['point'][1],s['point'][0],t['url'],s['offsetM'],'Live tile source geometry sampled','Public road-only tile reference matched; gameplay unverified'])
(target/'tile-samples.json').write_text(json.dumps(samples,separators=(',',':'))+'\n')
manifest={**{k:prior_manifest[k] for k in ('review_date','source_terms','source_terms_url','sources','grid_wgs84','game_spaces')},'version':30,'normalized_identities':len(rows),'baseline_identities':8470,'combined_identities':8470+len(rows),'groups_reviewed':data['groups_total'],'holds':data['holds'],'separation_threshold_m':data['separation_threshold_m'],'tile_samples_total':sum(len(t['matches']) for t in samples),'tile_samples_passed':sum(s['passed'] for t in samples for s in t['matches']),'new_mapped':sum(k in current for k in passed),'prior_mapping_updates':sum(k in old for k in passed),'municipalities_and_unincorporated_counties':dict(sorted(Counter(r['municipality'] for r in rows).items())),'notes':'Named local S1400 lines with >=20m clipped overlap, ~5m inward buffer and 750m conservative lower bound from different same-stem raw features and retained references. Incorporated boundaries use Census place polygons; unincorporated jurisdiction uses county road source minus union of incorporated places. No street segments counted individually. No whole-street gameplay claim.'}
(target/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({k:v for k,v in manifest.items() if k not in ('sources','municipalities_and_unincorporated_counties')},indent=2))
