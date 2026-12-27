#!/usr/bin/env python3
"""Compile all existing I-70 corridor reference parts to an undirected 2D geometric graph.
No routing permission, lane, grade, deck elevation, safe spawn or runtime activation."""
import csv,gzip,hashlib,json,math,sys
from pathlib import Path
from collections import defaultdict,Counter
root,profiles,out=map(Path,sys.argv[1:])
out.mkdir(exist_ok=True)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def gziprows(name,rows):
 with (out/name).open('wb') as f,gzip.GzipFile(filename='',fileobj=f,mode='wb',mtime=0,compresslevel=5) as g:
  for row in rows:g.write((json.dumps(row,separators=(',',':'),sort_keys=True)+'\n').encode())
def distance(a,b):
 x,y=map(math.radians,a);u,v=map(math.radians,b)
 return 12742017.6*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
gate=json.loads((root/'gate.json').read_text());parts=[];points=set();zero=0;raw={}
for c in gate['chunks']:
 p=root/c['file'];assert sha(p)==c['sha256']
 fs=json.load(gzip.open(p))['features'];assert len(fs)==c['parts']
 for i,f in enumerate(fs):
  a=f['properties'];vs=list(map(tuple,f['geometry']['coordinates']));assert len(vs)>=2
  assert all(-180<=x<=180 and -90<=y<=90 for x,y in vs)
  pidx=len(parts);parts.append([c['countyFips'],i,a['LINEARID'],a.get('FULLNAME'),a['MTFCC'],vs]);points.update(vs)
  for j,(s,t) in enumerate(zip(vs,vs[1:])):
   if s==t:zero+=1;continue
   key=tuple(sorted((s,t)));raw.setdefault(key,[]).append([pidx,j,int(s>t)])
nodes=sorted(points);idx={p:i for i,p in enumerate(nodes)};parent=list(range(len(nodes)))
def find(i):
 while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
 return i
def union(i,j):
 a,b=find(i),find(j)
 if a!=b:parent[max(a,b)]=min(a,b)
for a,b in raw:union(idx[a],idx[b])
components=Counter(find(i) for i in range(len(nodes)))
# Named primary highway label is a geometry seed only, not an asserted direction.
def mainline(p):return p[4]=='S1100' and (p[3] or '').strip().upper() in ('I- 70','I-70','I 70','INTERSTATE 70')
roots={find(idx[p[5][0]]) for p in parts if mainline(p)}
assert roots
terrain={};profile_hashes={}
for p in sorted(profiles.glob('*.json')):
 m=json.loads(p.read_text());f=p.with_suffix('.jsonl.gz');assert sha(f)==m['profile_sha256'];profile_hashes[f.name]=sha(f)
 for lon,lat,fp,part,i,sid,h,c,r in map(json.loads,gzip.open(f,'rt')):
  if fp!='pool':terrain[(fp,part,i,sid)]=(lon,lat,h,p.stem,c,r)
matched=0;terrain_nodes=set();partrows=[]
for fp,part,sid,name,cls,vs in parts:
 refs=[]
 for k,v in enumerate(vs):
  h=terrain.get((fp,part,k,sid))
  if h:
   assert tuple(h[:2])==v;matched+=1;terrain_nodes.add(idx[v]);refs.append([k,*h[2:]])
 partrows.append([fp,part,sid,name,cls,[idx[v] for v in vs],refs])
class_edges=Counter();assoc=Counter();seed_components=Counter();length=0;rows=[]
for (a,b),refs in sorted(raw.items()):
 n,m=idx[a],idx[b];d=distance(a,b);length+=d;cl={parts[i][4] for i,_,_ in refs}
 for c in cl:class_edges[c]+=1
 for i,_,_ in refs:assoc[parts[i][4]]+=1
 if find(n) in roots:
  for c in cl:seed_components[c]+=1
 rows.append([n,m,refs])
gziprows('nodes.jsonl.gz',([i,*p,find(i)] for i,p in enumerate(nodes)))
gziprows('source-parts.jsonl.gz',partrows)
gziprows('edges.jsonl.gz',rows)
meta={'version':90,'source_gate_sha256':sha(root/'gate.json'),'source_release':gate['sourceRelease'],'source_terms':gate['sourceTerms'],'source_crs':gate['outputCRS'],'source_chunks':{c['file']:c['sha256'] for c in gate['chunks']},'terrain_profile_sha256':profile_hashes,'county_count':len(gate['chunks']),'source_parts':len(parts),'source_ids':len({p[2] for p in parts}),'unique_vertices':len(nodes),'unique_exact_undirected_edges':len(raw),'zero_length_source_edges':zero,'source_edge_associations':sum(map(len,raw.values())),'coincident_edge_association_excess':sum(len(r)-1 for r in raw.values()),'exact_graph_component_count':len(components),'i70_seed_component_count':len(roots),'i70_seed_components_vertices':sum(components[k] for k in roots),'i70_seed_components_edges':sum(find(n) in roots for n,m,_ in rows),'unique_edge_km':round(length/1000,6),'class_exact_edges':dict(class_edges),'class_associations':dict(assoc),'class_edges_in_i70_seed_components':dict(seed_components),'terrain_reference_vertex_associations':matched,'terrain_reference_unique_nodes':len(terrain_nodes),'max_component_nodes':max(components.values()),'output_sha256':{n:sha(out/n) for n in ('nodes.jsonl.gz','source-parts.jsonl.gz','edges.jsonl.gz')},'new_playable_identities':0,'runtime_mapped':0,'gameplay_verified':0,'safe_spawns_verified':0,'limits':'Exact coordinate equality only, including interior vertices; coincidences may be grade separated, clipped, duplicate aliases or separate lanes. No snapping, inferred edge, direction or navigability. USGS NAVD88 samples are bare-earth only. Source corridor already acquired; graph is new derived topology, not new roads.'}
(out/'graph-manifest.json').write_text(json.dumps(meta,indent=2)+'\n')
print(json.dumps({k:v for k,v in meta.items() if k not in ('source_chunks','terrain_profile_sha256','output_sha256')},indent=2))
