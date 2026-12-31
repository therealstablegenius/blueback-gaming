import collections,csv,json,zipfile,io,hashlib
from pathlib import Path
from osgeo import ogr
base=Path('casino-v59/docs/street-atlas/us-regions');d=json.loads((base/'coverage-v27.json').read_text());states=d['states'];state_for={v['fips']:k for k,v in states.items()};boundary=Path('sources/mo-county-roads-v1/tl_2026_us_county.zip');assert hashlib.file_digest(boundary.open('rb'),'sha256').hexdigest()=='b527c9ba7aeb8f17ef118f026eae5e5a938aa1d00b873bc32342d0dce59321c0'
source=ogr.Open('/vsizip/'+str(boundary.resolve()));expected=collections.defaultdict(set)
for f in source.GetLayer():
 if f['STATEFP'] in state_for:expected[state_for[f['STATEFP']]].add(f['GEOID'])
acquired=collections.defaultdict(set);packs=collections.defaultdict(set);counts={};length=collections.defaultdict(float);seen={};associations=collections.Counter()
for name,r in d['countyRoadReferencePacks'].items():
 p=base/r.get('repoManifest',r['manifest']);g=json.loads(p.read_text());assert len(g['counties'])==r['countyCount']
 for fips,c in g['counties'].items():
  s=state_for[fips[:2]];acquired[s].add(fips);packs[s].add(name);assert fips in expected[s]
  if fips in seen:assert seen[fips]==c['source_sha256'];continue
  seen[fips]=c['source_sha256'];length[s]+=c.get('source_length_km',c.get('length_km',0));associations[s]+=c.get('associations',0)
 per=r.get('stateUniqueGeometryIDs',r.get('uniqueGeometryIDsByState'))
 if not per:
  if len(r.get('states',[]))==1:per={r['states'][0]:r['uniqueGeometryIDs']}
  elif name=='mo-county-roads-v1':per={'MO':r['uniqueGeometryIDs']}
  else:
   filename=r.get('archiveFilename') or {'i70-other-states-county-roads-v1':'Blueback-I70-Remaining-States-County-Road-Reference-v1.zip','ia-ne-county-roads-v1':'Blueback-Iowa-Nebraska-County-Road-Reference-v1.zip','in-oh-county-roads-v1':'Blueback-Indiana-Ohio-County-Road-Reference-v1.zip','ks-il-county-roads-v1':'Blueback-Kansas-Illinois-County-Road-Reference-v1.zip'}[name]
   with zipfile.ZipFile(Path('/mnt/data')/filename) as z:
    items=[n for n in z.namelist() if n.endswith('source-membership.csv')];assert len(items)==1
    per=collections.Counter()
    with z.open(items[0]) as raw,io.TextIOWrapper(raw,encoding='utf-8') as f:
     for row in csv.DictReader(f):
      if not row['status'].startswith('reference'):continue
      ss={state_for[x[:2]] for x in row['county_overlap'].split('|') if x};per.update(ss)
 for s,n in per.items():
  if name=='ga-county-roads-v2':
   assert s=='GA' and s in counts and counts[s]+n-r['stateOverlapWithPriorGA']==r['stateCumulativeUniqueGeometryIDs'][s]
   counts[s]=r['stateCumulativeUniqueGeometryIDs'][s];continue
  if s in counts:assert counts[s]==n,(s,counts[s],n)
  counts[s]=n
with open('/mnt/data/v76-street/state-coverage-v27.csv','w',newline='') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['state','name','expected_county_archives','acquired_unique_county_archives','missing_county_archives','county_reference_status','distinct_state_eligible_LINEARIDs','reference_packs','live_atlas_regions','new_runtime_mapped','new_gameplay_verified','new_playable_identities'])
 for s in sorted(states):
  w.writerow([s,states[s]['name'],len(expected[s]),len(acquired[s]),len(expected[s]-acquired[s]),'archive-complete reference' if expected[s] and acquired[s]==expected[s] else 'partial reference' if acquired[s] else 'county source not acquired',counts.get(s,0),' | '.join(sorted(packs[s])),' | '.join(states[s].get('liveAtlasRegions',[])),0,0,0])
assert len(seen)==2606 and len(counts)==48 and counts["NC"]==35816 and len(acquired["NC"])==10 and counts['GA']==412443 and len(acquired['GA'])==158
print('jurisdictions',len(states),'covered',len(counts),'complete',sum(acquired[s]==expected[s] and bool(acquired[s]) for s in states),'distinct county archives',len(seen),'state ID associations',sum(counts.values()))
