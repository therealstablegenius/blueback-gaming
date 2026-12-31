"""Validate every state chunk, unique ID membership, source overlap counts and hashes."""
import csv,gzip,hashlib,json,math,sys
from pathlib import Path
from collections import defaultdict,Counter
root=Path(sys.argv[1]);gate=json.loads((root/'gate.json').read_text());sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert gate['source_membership_sha256']==sha(root/'source-membership.csv')
ledger={r['LINEARID']:r for r in csv.DictReader((root/'source-membership.csv').open())}
seen=defaultdict(set);length=0
for st,meta in gate['states'].items():
 p=root/f'{st}.geojsonl.gz';assert sha(p)==meta['geometry_sha256'];ids=set();nparts=0;km=0;prior=0
 for line in gzip.open(p,'rt'):
  f=json.loads(line);v=f['properties'];oid=v['LINEARID'];assert oid not in ids;ids.add(oid);seen[oid].add(st);assert v['state']==st and v['reference_only'] and v['length_km']>0
  assert f['geometry']['type']=='MultiLineString';parts=f['geometry']['coordinates'];nparts+=len(parts)
  for part in parts:
   assert len(set(map(tuple,part)))>=2 and all(math.isfinite(x) and math.isfinite(y) and -180<=x<=180 and -90<=y<=90 for x,y in part)
  km+=v['length_km'];prior+=ledger[oid]['in_national_primary_archive']=='True'
 assert len(ids)==meta['associations'] and nparts==meta['line_parts'] and abs(km-meta['source_length_km'])<.05
 assert prior==meta['already_in_primary_archive'] and len(ids)-prior==meta['additional_vs_primary_ids']
 length+=km
for k,row in ledger.items():assert '|'.join(sorted(seen[k]))==row['state_overlap']
assert sum(bool(s) for s in seen.values())==gate['unique_geometry_ids']
assert sum(bool(s) and ledger[i]['in_national_primary_archive']=='False' for i,s in seen.items())==gate['unique_additional_vs_primary_ids']
assert sum(len(s)>1 for s in seen.values())==gate['multi_state_ids']
assert gate['new_playable_identities']==gate['runtime_mapped']==gate['gameplay_verified']==0
print('Verified',len(gate['states']),'states;',gate['unique_geometry_ids'],'unique source IDs;',gate['unique_additional_vs_primary_ids'],'additional vs national primary IDs;',round(length,3),'km (not unique network length).')
