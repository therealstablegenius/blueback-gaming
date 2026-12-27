"""Exact source-node approach/name evidence at the existing London offline boundary.
No route authorization, lane connectivity, new playable identity or boundary change.
"""
import csv,hashlib,json,sys,math,re,unicodedata
from collections import defaultdict,Counter
from pathlib import Path
import osmium
pbf,inventory,previous,out=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
gate=json.loads((previous/'boundary-gate.json').read_text())
assert sha(pbf)==gate['source_sha256'] and sha(previous/'boundary-crossings.jsonl')==gate['output_sha256']
box=gate['bounds']
def inside(p):return box[0]<=p[0]<=box[2] and box[1]<=p[1]<=box[3]
def norm(s):
 a=re.sub(r'[^\w\s]','',unicodedata.normalize('NFKC',s).casefold()).split()
 if a:a[-1]={'st':'street','rd':'road','ave':'avenue','av':'avenue','ln':'lane','ct':'court','pl':'place','sq':'square','dr':'drive','cres':'crescent','ter':'terrace','blvd':'boulevard','cl':'close','gdns':'gardens','pk':'park'}.get(a[-1],a[-1])
 return ' '.join(a)
ids=defaultdict(set);names=defaultdict(set)
for r in csv.DictReader(inventory.open()):
 if r['atlas_city']!='ldn':continue
 for n in {r['street'],*r['source_spellings'].split(' | ')}:names[norm(n)].add(r['street_key'])
 for i in {r['source_id'],*r['all_source_ids'].split(' | ')}:
  if i.isdigit():ids[int(i)].add(r['street_key'])
anchors=defaultdict(list)
for r in map(json.loads,(previous/'boundary-crossings.jsonl').open()):
 for node,point in zip(r['node_ids'],r['source_coordinates']):
  if inside(point):anchors[node].append((r['way_id'],r['edge_index'],point))
edges=defaultdict(dict);held=Counter()
class Handler(osmium.SimpleHandler):
 def way(self,w):
  if not w.tags.get('highway'):return
  hits=[i for i,n in enumerate(w.nodes) if n.ref in anchors]
  if not hits:return
  tags={k:w.tags[k] for k in ('name','ref','highway','bridge','tunnel','layer','level','oneway','access','motor_vehicle','motorcar','foot','bicycle','junction','covered','area','indoor','surface','lanes') if k in w.tags}
  if tags.get('area')=='yes' or tags.get('indoor')=='yes' or tags.get('access') in ('private','no') or tags['highway'] in ('proposed','construction','corridor'):
   held['restricted_or_non_centerline']+=1;return
  name=tags.get('name','')
  match=ids[w.id]&names[norm(name)]
  for i in hits:
   n=w.nodes[i]
   if not n.location.valid():continue
   p=[n.lon,n.lat];assert all(p==a[2] for a in anchors[n.ref])
   for j in (i-1,i+1):
    if not 0<=j<len(w.nodes):continue
    other=w.nodes[j]
    if not other.location.valid():continue
    q=[other.lon,other.lat]
    if p==q:continue
    edges[n.ref][(w.id,min(i,j))]=dict(way_id=w.id,edge_index=min(i,j),source_timestamp=str(w.timestamp),source_version=w.version,source_url=f'https://www.openstreetmap.org/way/{w.id}',node_ids=[n.ref,other.ref],coordinates=[p,q],other_vertex_inside=inside(q),tags=tags,identity_keys=sorted(match) if len(match)==1 and len(names[norm(name)])==1 else [])
Handler().apply_file(str(pbf),locations=True,idx='flex_mem')
rows=[];c=Counter()
for n,base in sorted(anchors.items()):
 a=sorted(edges[n].values(),key=lambda e:(e['way_id'],e['edge_index']))
 for w,i,p in base:assert (w,i) in edges[n],(w,i,n)
 ways={e['way_id'] for e in a}
 named={norm(e['tags']['name']) for e in a if e['tags'].get('name')}
 grade_flags={str((e['tags'].get('layer','0'),e['tags'].get('level',''),e['tags'].get('bridge','no'),e['tags'].get('tunnel','no'))) for e in a}
 c['anchors']+=1;c['multi_way_nodes']+=len(ways)>1;c['different_name_nodes']+=len(named)>1;c['structure_or_grade_review_nodes']+=len(grade_flags)>1 or any(e['tags'].get('bridge','no')!='no' or e['tags'].get('tunnel','no')!='no' for e in a)
 c['non_boundary_adjacent_edges']+=sum((e['way_id'],e['edge_index']) not in {(w,i) for w,i,_ in base} for e in a)
 rows.append(dict(node_id=n,coordinates=base[0][2],boundary_edges=[{'way_id':w,'edge_index':i} for w,i,_ in sorted(base)],incident_edges=a,distinct_named_labels=sorted(named),different_name_review=len(named)>1,grade_flags=sorted(grade_flags),navigation_verified=False,runtime_mapped=False,gameplay_verified=False))
f=out/'seam-topology.jsonl';f.write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows))
keys={k for r in rows for e in r['incident_edges'] for k in e['identity_keys']}
manifest=dict(version=87,source=gate['source'],source_date=gate['source_date'],source_sha256=sha(pbf),license=gate['license'],terms=gate['terms'],bounds=box,prior_boundary_sha256=gate['output_sha256'],inventory_sha256=sha(inventory),output_sha256=sha(f),counts={**c,'unique_incident_edges':len({(e['way_id'],e['edge_index']) for r in rows for e in r['incident_edges']}),'existing_identity_keys':len(keys),**held},new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Exact source adjacency only at in-box nodes of boundary-crossing edges. Names and grade transitions are review flags, not turn permissions. Outside neighbor endpoints are opt-in references only.')
(out/'gate.json').write_text(json.dumps(manifest,indent=2)+'\n');print(manifest)
