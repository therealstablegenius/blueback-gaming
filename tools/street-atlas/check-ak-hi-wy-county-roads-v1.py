#!/usr/bin/env python3
"""Independent package integrity, identity, shape and endpoint validation."""
import csv,gzip,hashlib,json,math,sys
from collections import Counter,defaultdict
from pathlib import Path
root=Path(sys.argv[1])
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
g=json.loads((root/'gate.json').read_text());assert g['county_count']==len(g['counties'])
assert g['expected_county_count']==58 and g['county_count']+len(g['missing_counties'])==58
assert sha(root/'source-membership.csv')==g['source_membership_sha256']
members={};prior=set()
for r in csv.DictReader((root/'source-membership.csv').open()):
 oid=r['LINEARID'];assert oid not in members
 members[oid]=set(filter(None,r['county_overlap'].split('|')))
 if r['in_prior_reference']=='True':prior.add(oid)
assert len(members)==g['unique_source_ids']
found=defaultdict(set);counts=Counter();mtfcc=Counter();county_topology={}
def length(p):
 return sum(2*6371.0088*math.asin(min(1,math.sqrt(math.sin(math.radians(y2-y1)/2)**2+math.cos(math.radians(y1))*math.cos(math.radians(y2))*math.sin(math.radians(x2-x1)/2)**2))) for (x1,y1),(x2,y2) in zip(p,p[1:]))
for fp,rec in sorted(g['counties'].items()):
 assert len(fp)==5 and (fp[:2] in ('02','15','56'));file=root/f'{fp}.geojsonl.gz';assert sha(file)==rec['geometry_sha256']
 parent={}
 def find(a):
  if a not in parent:parent[a]=a
  while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
  return a
 c=Counter()
 with gzip.open(file,'rt') as f:
  for line in f:
   obj=json.loads(line);p=obj['properties'];oid=p['LINEARID'];cls=p['MTFCC']
   assert cls in g['included_classes'] and p['county_fips']==fp and p['dataset']==f'tl_2026_{fp}_roads'
   assert p['reference_only'] is True and p['access_verified'] is False and fp in members[oid] and fp not in found[oid]
   found[oid].add(fp);geom=obj['geometry'];assert geom['type']=='MultiLineString' and geom['coordinates']
   L=0
   for part in geom['coordinates']:
    assert len(set(map(tuple,part)))>1
    assert all(len(pt)==2 and -180<=pt[0]<=180 and -90<=pt[1]<=90 for pt in part)
    assert all(abs(a[0]-b[0])<=180 for a,b in zip(part,part[1:]))
    region_ok={'02':lambda x,y:49<=y<=72 and (x<=-129 or x>=170),'15':lambda x,y:18<=y<=29 and -180<=x<=-154,'56':lambda x,y:40<=y<=46 and -112<=x<=-103}
    assert all(region_ok[fp[:2]](*pt) for pt in part)
    L+=length(part);a,b=map(tuple,(part[0],part[-1]));parent[find(a)]=find(b);c['line_parts']+=1
   assert L>0 and abs(L-p['length_km'])<=0.00000051
   c['source_length_km']+=L;c['associations']+=1;c[cls]+=1;mtfcc[cls]+=1
 assert c['associations']==rec.get('associations',0) and c['line_parts']==rec.get('line_parts',0)
 assert abs(c['source_length_km']-rec['source_length_km'])<.000001
 county_topology[fp]={'exact_endpoint_nodes':len(parent),'endpoint_components':len({find(a) for a in parent})}
 counts.update(c)
 print(fp,c['associations'],flush=True)
assert all(found.get(i,set())==s for i,s in members.items())
assert len(found)==g['unique_geometry_ids'] and len(set(found)-prior)==g['unique_additional_vs_prior_reference']
assert dict(mtfcc)==g['mtfcc_associations']
assert sum(len(s)>1 for s in found.values())==g['multi_county_ids']
v={'passed':True,'county_count':g['county_count'],'missing_counties':g['missing_counties'],'unique_source_ids':len(members),'unique_geometry_ids':len(found),'new_vs_prior_reference':len(set(found)-prior),'county_associations':counts['associations'],'line_parts':counts['line_parts'],'source_length_km':round(counts['source_length_km'],6),'multi_county_ids':sum(len(s)>1 for s in found.values()),'exact_endpoint_nodes_by_county_sum':sum(v['exact_endpoint_nodes'] for v in county_topology.values()),'endpoint_components_by_county_sum':sum(v['endpoint_components'] for v in county_topology.values()),'county_topology':county_topology,'held_count':len(g['held']),'excluded_class_associations':g['excluded_class_associations'],'new_playable_identities':0,'runtime_mapped':0,'gameplay_verified':0,'limitations':'Endpoint-only connected components are summed by county, not merged across borders, and not a turn-restricted, grade-aware navigation graph.'}
(root/'validation.json').write_text(json.dumps(v,indent=2,sort_keys=True)+'\n')
print({k:v for k,v in v.items() if k!='county_topology'})
