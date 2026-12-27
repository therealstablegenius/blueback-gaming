"""Independent two-pass source membership check, no geometry snapping."""
import hashlib,json,sys
from collections import defaultdict
from pathlib import Path
import osmium
src,folder,base=map(Path,sys.argv[1:])
g=json.loads((folder/'gate.json').read_text());p=folder/'seam-topology.jsonl'
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(src)==g['source_sha256'] and sha(p)==g['output_sha256']
rows={r['node_id']:r for r in map(json.loads,p.open())}
assert len(rows)==g['counts']['anchors']
seen=set();coords={};refs=defaultdict(dict)
base_edges=defaultdict(set)
for r in map(json.loads,(base/'boundary-crossings.jsonl').open()):
 for n in r['node_ids']:
  if n in rows:base_edges[n].add((r['way_id'],r['edge_index']))
for k,r in rows.items():
 assert { (x['way_id'],x['edge_index']) for x in r['boundary_edges']}==base_edges[k]
 for e in r['incident_edges']:
  assert e['node_ids'][0]==k and e['coordinates'][0]==r['coordinates']
  key=(k,e['way_id'],e['edge_index']);assert key not in seen;seen.add(key)
  refs[e['way_id']][key]=e
  for n,c in zip(e['node_ids'],e['coordinates']):
   assert n not in coords or coords[n]==c
   coords[n]=c
class Source(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.n=set();self.e=set()
 def node(self,n):
  if n.id in coords:
   assert [n.location.lon,n.location.lat]==coords[n.id]
   self.n.add(n.id)
 def way(self,w):
  if not w.tags.get('highway'):return
  if w.tags.get('area')=='yes' or w.tags.get('indoor')=='yes' or w.tags.get('access') in ('private','no') or w.tags['highway'] in ('proposed','construction','corridor'):return
  for i,n in enumerate(w.nodes):
   if n.ref not in rows:continue
   for j in (i-1,i+1):
    if not 0<=j<len(w.nodes):continue
    target=w.nodes[j].ref
    if target==n.ref:continue
    key=(n.ref,w.id,min(i,j))
    if target in coords and coords[target]==coords[n.ref]:continue
    assert key in seen,key
    r=refs[w.id][key]
    assert r['node_ids']==[n.ref,target] and r['source_version']==w.version and r['source_timestamp']==str(w.timestamp)
    assert all(w.tags.get(k)==val for k,val in r['tags'].items())
    self.e.add(key)
a=Source();a.apply_file(str(src),locations=False)
assert a.n==set(coords) and a.e==seen
report=dict(passed=True,source_nodes=len(a.n),incident_edge_associations=len(a.e),exact_coordinate_mismatches=0,unaccounted_eligible_incident_edges=0,grade_or_turn_verified=False)
(folder/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
