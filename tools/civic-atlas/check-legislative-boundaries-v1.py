#!/usr/bin/python3
import collections,gzip,hashlib,json,sys
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
p=Path(sys.argv[1]);m=json.loads((p/'manifest.json').read_text());seen=set();states=set();counts=collections.Counter()
for r in m['regions']:
 f=p/r['file'];assert hashlib.file_digest(f.open('rb'),'sha256').hexdigest()==r['sha256'];states.add(r['stateFIPS'])
 features=json.load(gzip.open(f,'rt'))['features'];assert len(features)==r['geometry_ready']
 c=collections.Counter()
 for v in features:
  prop=v['properties'];i=v['id'];assert i==prop['GEOIDFQ'] and i not in seen and prop['STATEFP']==r['stateFIPS'] and prop['reference_only'];seen.add(i)
  geom=ogr.CreateGeometryFromJson(json.dumps(v['geometry']));assert geom and not geom.IsEmpty() and geom.IsValid();assert geom.GetGeometryName() in ('POLYGON','MULTIPOLYGON')
  x,X,y,Y=geom.GetEnvelope();assert -180<=x<=X<=180 and -90<=y<=Y<=90;c[prop['districtType']]+=1
 assert dict(c)==r['geometry_ready_by_type'];counts.update(c)
assert len(seen)==m['geometry_ready'] and len(seen)+len(m['quarantine'])==m['observed']
assert set('01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split())<=states
assert m['runtime_mapped']==m['gameplay_verified']==m['new_civic_resources']==m['new_playable_streets']==0
print(json.dumps(dict(passed=True,unique_geometry_ids=len(seen),regions=len(states),by_type=dict(counts),runtime_mapped=0,gameplay_verified=0),indent=2))
