"""Independent adjacency replay: BFS, incidence sets, full contact-set comparison."""
import sys,pathlib,json,gzip,unicodedata,hashlib,collections
src,out=map(pathlib.Path,sys.argv[1:3]);summary=json.loads((out/'london123-summary.json').read_text())
for f in summary['files']:assert hashlib.sha256((out/f['path']).read_bytes()).hexdigest()==f['sha256']
with gzip.open(src/'london121-all-source-ways.jsonl.gz','rt') as f:ways={v['id']:v for v in map(json.loads,f)}
pin=json.loads((src/'london121-summary.json').read_text())
assert hashlib.sha256((src/'london121-all-source-ways.jsonl.gz').read_bytes()).hexdigest()==summary['input_geometry_sha256']
def norm(i):return ' '.join(unicodedata.normalize('NFKC',ways[i]['tags'].get('name','')).lower().split())
def isbridge(i):return ways[i]['tags'].get('bridge','').lower() not in ('','no','false','0')
b={i for i in ways if isbridge(i)}
nodes=collections.defaultdict(set);endpoint=collections.defaultdict(set);loc={}
for i,w in ways.items():
 for n,p in zip(w['nodes'],w['coordinates']):
  nodes[n].add(i);assert loc.setdefault(n,p)==p
 if i in b:
  for n in (w['nodes'][0],w['nodes'][-1]):endpoint[n].add(i)
neighbors=collections.defaultdict(set)
for n,ids in endpoint.items():
 for i in ids:
  neighbors[i]|={j for j in ids if j!=i and norm(i) and norm(i)==norm(j)}
groups=[];remaining=set(b)
while remaining:
 starter=remaining.pop();component={starter};q=[starter]
 while q:
  for j in neighbors[q.pop()]&remaining:remaining.remove(j);component.add(j);q.append(j)
 groups.append(frozenset(component))
actual=json.loads((out/'london123-bridge-groups.json').read_text())
assert set(groups)=={frozenset(g['source_way_ids']) for g in actual}
west,south,east,north=pin['bbox'];expected={}
for component in groups:
 for i in component:
  for n in set([ways[i]['nodes'][0],ways[i]['nodes'][-1]]):
   x,y=loc[n]
   if not(west<=x<=east and south<=y<=north):continue
   for j in nodes[n]-component:
    a,c=ways[i]['tags'],ways[j]['tags'];expected[i,j,n]=(loc[n],bool(a.get('name') and c.get('name') and norm(i)!=norm(j)), 'layer' in a and 'layer' in c and a['layer']!=c['layer'],isbridge(j))
contacts=json.loads((out/'london123-endpoint-contacts.json').read_text());actual_contacts={(r['bridge_way'],r['contact_way'],r['node']):(r['wgs84'],r['name_change'],r['explicit_layer_difference'],r['contact_bridge']) for r in contacts}
assert actual_contacts==expected and len(contacts)==len(expected)
for r in contacts:assert r['source_urls']==[ways[r['bridge_way']]['source_url'],ways[r['contact_way']]['source_url']] and r['reference_only'] and not r['turn_or_grade_verified']
assert len(b)==summary['bridge_source_ways'] and len(groups)==summary['span_reference_groups'] and len(expected)==summary['endpoint_contact_records']
print(json.dumps(dict(status='PASS',methods='independent BFS + source incidence/contact equality + coordinate and source URL checking',ways=len(ways),bridge_ways=len(b),groups=len(groups),contacts=len(expected),layer_differences=sum(v[2] for v in expected.values()),name_changes=sum(v[1] for v in expected.values()),new_playable=0),indent=2))
