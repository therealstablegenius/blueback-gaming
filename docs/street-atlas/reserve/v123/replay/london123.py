"""Bridge-span reference groups and exact endpoint contacts; never create a drivable turn."""
import collections,gzip,json,hashlib,pathlib,sys,unicodedata
from itertools import combinations
base=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
def rows(p):
 with gzip.open(p,'rt') as f:
  for l in f:yield json.loads(l)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def key(s):return ' '.join(unicodedata.normalize('NFKC',s or '').casefold().split())
def bridge(w):return bool(w['tags'].get('bridge') and w['tags']['bridge'].lower() not in ('no','false','0'))
s=json.loads((base/'london121-summary.json').read_text())
p=base/'london121-all-source-ways.jsonl.gz';assert sha(p)==next(r['sha256'] for r in s['files'] if r['path']==p.name)
ways={r['id']:r for r in rows(p)};assert len(ways)==13733
bridges={i:r for i,r in ways.items() if bridge(r)}
inc=collections.defaultdict(list);coords=collections.defaultdict(set)
for i,r in ways.items():
 for k,n in enumerate(r['nodes']):
  inc[n].append((i,k));coords[n].add(tuple(r['coordinates'][k]))
assert not any(len(v)>1 for v in coords.values())
parent={i:i for i in bridges}
def find(x):
 while parent[x]!=x:parent[x]=parent[parent[x]];x=parent[x]
 return x
def union(a,b):
 a,b=find(a),find(b)
 if a!=b:parent[max(a,b)]=min(a,b)
# Group by identical normalized nonempty name and exact shared endpoint reference.
# Unnamed ways are deliberately left separate; any shared nodes are evidence only.
for n,hits in inc.items():
 ids=sorted({i for i,k in hits if i in bridges and k in (0,len(ways[i]['nodes'])-1)})
 for a,b in combinations(ids,2):
  if key(ways[a]['tags'].get('name')) and key(ways[a]['tags'].get('name'))==key(ways[b]['tags'].get('name')):union(a,b)
groups=collections.defaultdict(list)
for i in bridges:groups[find(i)].append(i)
output=[];approaches=[];west,south,east,north=s['bbox']
for gid,ids in sorted(groups.items()):
 ids=sorted(ids);names=sorted({ways[i]['tags'].get('name') for i in ids if ways[i]['tags'].get('name')});endpoints=set()
 for i in ids:
  r=ways[i]
  for n in [r['nodes'][0],r['nodes'][-1]]:
   x,y=next(iter(coords[n]))
   if west<=x<=east and south<=y<=north:endpoints.add(n)
 output.append(dict(group_id=gid,name_labels=names,normalization=key(names[0]) if names else '',source_way_ids=ids,source_way_urls=[ways[i]['source_url'] for i in ids],bridge_tags=sorted({ways[i]['tags']['bridge'] for i in ids}),highway_classes=sorted({ways[i]['tags'].get('highway','') for i in ids}),in_box_bridge_endpoints=sorted(endpoints),reference_only=True,route_or_grade_verified=False))
 for i in ids:
  a=ways[i];an=a['tags'].get('name','')
  for n in sorted(set([a['nodes'][0],a['nodes'][-1]])&endpoints):
   for j in sorted({j for j,k in inc[n] if j not in ids}):
    b=ways[j];bn=b['tags'].get('name','');la=a['tags'].get('layer');lb=b['tags'].get('layer')
    approaches.append(dict(group_id=gid,bridge_way=i,contact_way=j,node=n,wgs84=list(next(iter(coords[n]))),bridge_name=an,contact_name=bn,contact_highway=b['tags'].get('highway'),contact_bridge=bridge(b),name_change=bool(an and bn and key(an)!=key(bn)),explicit_layer_difference=la is not None and lb is not None and la!=lb,bridge_layer=la,contact_layer=lb,reference_only=True,turn_or_grade_verified=False,source_urls=[a['source_url'],b['source_url']]))
assert sum(len(g['source_way_ids']) for g in output)==len(bridges)
assert len({(r['bridge_way'],r['contact_way'],r['node']) for r in approaches})==len(approaches)
def emit(name,obj):
 p=out/name;p.write_text(json.dumps(obj,indent=2,sort_keys=True)+'\n');return {'path':name,'sha256':sha(p),'bytes':p.stat().st_size}
files=[emit('london123-bridge-groups.json',output),emit('london123-endpoint-contacts.json',approaches)]
summary=dict(source=s['source'],source_sha256=s['source_sha256'],source_date=s['source_date'],terms=s['terms'],license=s['license'],input_geometry_sha256=sha(p),bridge_source_ways=len(bridges),span_reference_groups=len(output),named_groups=sum(bool(x['name_labels']) for x in output),distinct_normalized_nonempty_labels=len({x['normalization'] for x in output if x['normalization']}),endpoint_contact_records=len(approaches),distinct_endpoints=len({r['node'] for r in approaches}),explicit_layer_difference=sum(r['explicit_layer_difference'] for r in approaches),named_changes=sum(r['name_change'] for r in approaches),contacts_to_nonbridge=sum(not r['contact_bridge'] for r in approaches),new_playable=0,runtime_mapped=0,gameplay_verified=0,files=files,scope='Groups are labeled source-endpoint components, not distinct physical bridges; contacts only exact source IDs and WGS84; not validated movement, turn, legal access, direction or grade. Unnamed segments separate. No activation.')
emit('london123-summary.json',summary);print(json.dumps(summary,indent=2))
