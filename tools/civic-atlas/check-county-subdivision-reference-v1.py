#!/usr/bin/python3
import gzip,hashlib,json,sys
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
p=Path(sys.argv[1]);m=json.loads((p/'manifest.json').read_text());seen=set();states=set();counts={}
for r in m['regions']:
 s=r['state_fips'];states.add(s);f=p/r['file']
 assert hashlib.file_digest(f.open('rb'),'sha256').hexdigest()==r['sha256'];n=0
 with gzip.open(f,'rt') as stream:
  for line in stream:
   o=json.loads(line);a=o['properties'];i=o['id'];assert i==a['GEOIDFQ'] and i not in seen and a['STATEFP']==s and a['reference_only'] and a['source_dataset']==m['dataset'];seen.add(i)
   assert a['GEOID']==a['STATEFP']+a['COUNTYFP']+a['COUSUBFP'] and a['ALAND']>=0 and a['AWATER']>=0
   g=ogr.CreateGeometryFromJson(json.dumps(o['geometry']));assert g and not g.IsEmpty() and g.IsValid() and g.GetGeometryName() in ('POLYGON','MULTIPOLYGON')
   x,X,y,Y=g.GetEnvelope();assert -180<=x<=X<=180 and -90<=y<=Y<=90;n+=1
 assert n==r['geometry_ready'];counts[s]=n
assert len(seen)==m['geometry_ready'] and len(seen)+len(m['quarantine'])==m['observed']==36360
assert set('01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split())<=states
v=dict(passed=True,unique_geometry_ids=len(seen),regions=len(states),state_counts=counts,new_civic_resources=0,new_playable_streets=0,runtime_mapped=0,gameplay_verified=0)
assert m['new_civic_resources']==m['new_playable_streets']==m['runtime_mapped']==m['gameplay_verified']==0
(p/'validation.json').write_text(json.dumps(v,indent=2)+'\n');print(v)
