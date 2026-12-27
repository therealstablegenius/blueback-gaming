#!/usr/bin/env python3
"""Join versioned layer association ledgers; never count source segments as playable streets."""
import csv,hashlib,json,pathlib,sys
d=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2])
def load(name,key):
 p=d/name
 with p.open() as f:r=list(csv.DictReader(f))
 assert len(r)==len({x[key] for x in r})
 return {x[key]:x for x in r}
files=['state-coverage-v42.csv','park-state-coverage-v94.csv','urban-state-coverage-v95.csv','rail-state-coverage-v96.csv','coastline-state-coverage-v97.csv']
road,park,urban,rail,coast=[load(n,k) for n,k in zip(files,['state','state_fips','state_fips','fips','fips'])]
assert len(road)==len(park)==51 and set(urban)==set(rail)==set(coast)
rows=[]
for fp,c in sorted(coast.items()):
 ab=c['abbr'];r=road.get(ab,{});p=park.get(fp,{});u=urban[fp];l=rail[fp]
 assert ab==u['abbr']==l['abbr']
 rows.append({'state_fips':fp,'state':c['name'],'abbr':ab,'state_or_dc':c['state_or_dc'],'county_road_archives_expected':r.get('expected_county_archives','not in scope'),'county_road_archives_2026':r.get('acquired_unique_county_archives','not in scope'),'county_archives_mixed_vintage':r.get('mixed_vintage_county_archives','not in scope'),'road_reference_status':r.get('mixed_vintage_status','not in scope'),'road_distinct_2026_eligible_LINEARIDs':r.get('distinct_state_eligible_LINEARIDs','not in scope'),'park_reference_area_ids':p.get('distinct_area_ids_in_state','not acquired in this pass'),'urban_reference_area_associations':u['distinct_urban_areas'],'rail_reference_source_associations':l['associated_source_ids'],'coastline_reference_record_associations':c['associated_source_records'],'coastline_reference_status':'geometry-ready reference' if int(c['associated_source_records']) else 'no positive-length source overlap','new_runtime_mapped':0,'new_gameplay_verified':0,'new_playable_street_ids':0})
assert len(rows)==56 and sum(r['state_or_dc']=='True' for r in rows)==51
assert sum(int(r['county_archives_mixed_vintage']) for r in rows if r['state_or_dc']=='True')==3144
with out.open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n');w.writeheader();w.writerows(rows)
meta={'version':97,'scope':'reference layer ledger, not additive across layers/states; roads source segment IDs are not street identities','source_ledgers':[{'filename':name,'sha256':hashlib.sha256((d/name).read_bytes()).hexdigest()} for name in files],'rows':len(rows),'states_dc':51,'territories':5,'mixed_vintage_county_archives':3144,'new_runtime_mapped':0,'new_gameplay_verified':0,'new_playable_street_ids':0}
out.with_suffix('.json').write_text(json.dumps(meta,indent=2)+'\n');print(json.dumps(meta))
