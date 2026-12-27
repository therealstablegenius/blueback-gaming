#!/usr/bin/env python3
"""Independent exact source edge/association replay and sparse graph component check."""
import gzip,hashlib,json,sys,math
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
root,profiles,out=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def lines(p):return list(map(json.loads,gzip.open(p,'rt')))
g=json.loads((out/'graph-manifest.json').read_text());base=json.loads((root/'gate.json').read_text())
assert sha(root/'gate.json')==g['source_gate_sha256']
for n,h in g['output_sha256'].items():assert sha(out/n)==h
nodes=lines(out/'nodes.jsonl.gz');edges=lines(out/'edges.jsonl.gz');parts=lines(out/'source-parts.jsonl.gz')
xy={tuple(r[1:3]):r[0] for r in nodes};assert len(xy)==len(nodes) and [r[0] for r in nodes]==list(range(len(nodes)))
part_key={(p[0],p[1]):i for i,p in enumerate(parts)};expected={};zero=0;num_parts=0;seen_points=set()
for c in base['chunks']:
 p=root/c['file'];assert sha(p)==g['source_chunks'][p.name]
 for i,f in enumerate(json.load(gzip.open(p))['features']):
  k=part_key[(c['countyFips'],i)];r=parts[k];a=f['properties'];assert r[2:5]==[a['LINEARID'],a.get('FULLNAME'),a['MTFCC']]
  vs=[xy[tuple(q)] for q in f['geometry']['coordinates']];assert r[5]==vs;seen_points.update(vs);num_parts+=1
  for j,(u,v) in enumerate(zip(vs,vs[1:])):
   if u==v:zero+=1;continue
   expected.setdefault((min(u,v),max(u,v)),set()).add((k,j,int(u>v)))
assert num_parts==len(parts) and len(seen_points)==len(nodes)
actual={}
for u,v,refs in edges:
 assert 0<=u<v<len(nodes) and (u,v) not in actual and len(refs)==len(set(map(tuple,refs)))
 actual[u,v]=set(map(tuple,refs))
assert actual==expected
assert zero==g['zero_length_source_edges']
ii,jj=zip(*actual);m=coo_matrix((np.ones(len(ii),dtype=np.int8),(ii,jj)),shape=(len(nodes),len(nodes))).tocsr()
count,labels=connected_components(m,directed=False)
# Compare equivalence partitions, not arbitrary component number/order.
assoc=defaultdict(set);reverse=defaultdict(set)
for r,k in zip(nodes,labels):assoc[r[3]].add(int(k));reverse[int(k)].add(r[3])
assert all(len(v)==1 for v in assoc.values()) and all(len(v)==1 for v in reverse.values()) and count==g['exact_graph_component_count']
seeds={labels[r[5][0]] for r in parts if r[4]=='S1100' and (r[3] or '').strip().upper() in ('I- 70','I-70','I 70','INTERSTATE 70')}
assert len(seeds)==g['i70_seed_component_count']
assert sum(l in seeds for l in labels)==g['i70_seed_components_vertices']
assert sum(labels[u] in seeds for u,v in actual)==g['i70_seed_components_edges']
observed={}
for p in parts:
 for r in p[6]:
  i,h,raster,col,row=r;k=(p[0],p[1],i,p[2]);assert k not in observed
  observed[k]=[*nodes[p[5][i]][1:3],h,raster,col,row]
expected_terrain={}
for p in profiles.glob('*.json'):
 f=p.with_suffix('.jsonl.gz');assert sha(f)==g['terrain_profile_sha256'][f.name]
 for x,y,fp,part,i,sid,h,col,row in lines(f):
  if fp!='pool':
   k=(fp,part,i,sid);assert k not in expected_terrain
   expected_terrain[k]=[x,y,h,p.stem,col,row]
assert observed=={k:v for k,v in expected_terrain.items() if (k[0],k[1]) in part_key and parts[part_key[k[0],k[1]]][2]==k[3]}
assert len(observed)==g['terrain_reference_vertex_associations']
r={'passed':True,'parts_replayed':num_parts,'vertices_replayed':len(nodes),'exact_edges_replayed':len(actual),'associations_replayed':sum(map(len,actual.values())),'scipy_independent_components':int(count),'terrain_references_replayed':len(observed),'manifest_sha256':sha(out/'graph-manifest.json'),'runtime_mapped':0,'gameplay_verified':0,'limits':'Graph matches source vertex equality; no proof of grade-aware connectivity, access or legal turn.'}
(out/'graph-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
