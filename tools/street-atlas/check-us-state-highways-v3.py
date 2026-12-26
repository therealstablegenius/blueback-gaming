"""Check all compressed geometry bytes, membership, length, previous ten-state chunks;
report exact endpoint-only connectivity, not a navigable graph."""
import csv,gzip,hashlib,json,math,sys
from pathlib import Path
from collections import defaultdict,Counter
root,prior,report=map(Path,sys.argv[1:])
gate=json.loads((root/'gate.json').read_text());old=json.loads((prior/'gate.json').read_text())
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert gate['source_membership_sha256']==sha(root/'source-membership.csv')
assert len(gate['states'])==51 and 'DC' in gate['states']
ledger={r['LINEARID']:r for r in csv.DictReader((root/'source-membership.csv').open())}
previous={r['LINEARID']:r for r in csv.DictReader((prior/'source-membership.csv').open())}
seen=defaultdict(set);total_km=0; topology={}
def length(points):
 result=0
 for (a,b),(c,d) in zip(points,points[1:]):
  q,p=map(math.radians,(b,d));h=math.sin((p-q)/2)**2+math.cos(q)*math.cos(p)*math.sin(math.radians(c-a)/2)**2
  result+=2*6371.0088*math.asin(min(1,math.sqrt(h)))
 return result
for st,meta in gate['states'].items():
 p=root/f'{st}.geojsonl.gz';assert sha(p)==meta['geometry_sha256'];ids=set();nparts=0;km=0;in_primary=0;parent={}
 def find(a):
  while parent[a]!=a:
   parent[a]=parent[parent[a]]
   a=parent[a]
  return a
 for line in gzip.open(p,'rt'):
  f=json.loads(line);v=f['properties'];oid=v['LINEARID'];assert oid not in ids;ids.add(oid);seen[oid].add(st)
  assert v['state']==st and v['reference_only'] and v['length_km']>0 and f['geometry']['type']=='MultiLineString'
  parts=f['geometry']['coordinates'];nparts+=len(parts)
  for part in parts:
   assert len(set(map(tuple,part)))>=2 and all(math.isfinite(x) and math.isfinite(y) and -180<=x<=180 and -90<=y<=90 for x,y in part)
   a,b=tuple(part[0]),tuple(part[-1]);parent.setdefault(a,a);parent.setdefault(b,b);parent[find(a)]=find(b)
  k=sum(length(part) for part in parts);assert abs(k-v['length_km'])<.000001
  km+=k;in_primary+=ledger[oid]['in_national_primary_archive']=='True'
 assert len(ids)==meta['associations'] and nparts==meta['line_parts'] and abs(km-meta['source_length_km'])<.001
 assert in_primary==meta['already_in_primary_archive'] and len(ids)-in_primary==meta['additional_vs_primary_ids']
 if st in old['states']:assert sha(prior/f'{st}.geojsonl.gz')==sha(p)==old['states'][st]['geometry_sha256']
 total_km+=km;topology[st]={'exact_endpoint_nodes':len(parent),'endpoint_only_components':len({find(a) for a in parent}),'parts':nparts}
 print(st, len(ids), topology[st],flush=True)
for k,row in ledger.items():assert '|'.join(sorted(seen[k]))==row['state_overlap']
for k,row in previous.items():assert set(filter(None,row['state_overlap'].split('|'))) <= seen[k]
assert sum(bool(s) for s in seen.values())==gate['unique_geometry_ids']
assert sum(bool(s) and ledger[i]['in_national_primary_archive']=='False' for i,s in seen.items())==gate['unique_additional_vs_primary_ids']
assert sum(len(s)>1 for s in seen.values())==gate['multi_state_ids']
assert gate['new_playable_identities']==gate['runtime_mapped']==gate['gameplay_verified']==0
r={'state_count':len(topology),'unique_source_ids':gate['unique_geometry_ids'],'new_vs_ten_state_ids':sum(bool(s) and not previous.get(i,{}).get('state_overlap') for i,s in seen.items()),'additional_vs_primary_ids':gate['unique_additional_vs_primary_ids'],'prior_ten_state_chunks_byte_identical':len(old['states']),'state_associations':sum(len(s) for s in seen.values()),'line_parts':sum(x['parts'] for x in topology.values()),'source_length_km':round(total_km,3),'exact_endpoint_nodes_by_state_sum':sum(x['exact_endpoint_nodes'] for x in topology.values()),'endpoint_only_components_by_state_sum':sum(x['endpoint_only_components'] for x in topology.values()),'topology':topology,'topology_limit':'Exact endpoints connected only within each state. No midpoint splitting, cross-state joins, grade, lane, direction, or turn permissions; counts are diagnostics rather than routing completeness.'}
report.write_text(json.dumps(r,indent=2,sort_keys=True)+'\n')
print({k:v for k,v in r.items() if k!='topology'},flush=True)
