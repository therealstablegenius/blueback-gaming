#!/usr/bin/env python3
"""Independent OGR replay of pinned raw coordinate arrays and matched approach legs."""
import hashlib,json,math,sys
from pathlib import Path
from osgeo import gdal,ogr
pbf,conf,root=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
g=json.loads((root/'gate.json').read_text());assert sha(pbf)==g['source_sha256']
for name,h in g['file_sha256'].items():assert sha(root/name)==h
ways={r['source_id']:r for r in map(json.loads,(root/'ways.jsonl').open())}
gdal.SetConfigOption('OSM_CONFIG_FILE',str(conf.resolve()))
gdal.UseExceptions()
ds=gdal.OpenEx(str(pbf),gdal.OF_VECTOR,open_options=['CONFIG_FILE='+str(conf.resolve()),'INTERLEAVED_READING=YES']);layer=ds.GetLayerByName('lines');assert layer.GetSpatialRef().GetAuthorityCode(None)=='4326'
# Attribute filter reduces emitted features, rather than requesting an external service.
layer.SetAttributeFilter('osm_id IN ('+','.join("'"+str(i)+"'" for i in sorted(ways))+')')
seen=set();vertices=0
for li in range(ds.GetLayerCount()):
 other=ds.GetLayer(li)
 if other.GetName()!='lines':other.SetAttributeFilter('0=1')
while True:
 f,from_layer,*_=ds.GetNextFeature()
 if f is None:break
 if from_layer.GetName()!='lines':continue
 i=int(f['osm_id'])
 if i not in ways:continue
 assert i not in seen
 coords=[[x,y] for x,y,*_ in f.GetGeometryRef().GetPoints()]
 w=ways[i];assert len(coords)==len(w['coordinates']) and all(abs(a-b)<1e-9 for p,q in zip(coords,w['coordinates']) for a,b in zip(p,q)),i
 assert f['name']==w['tags'].get('name')
 seen.add(i);vertices+=len(coords)
assert seen==set(ways),(len(seen),len(ways),set(ways)-seen)
edges=set();samples=0
for r in map(json.loads,(root/'approach-edges.jsonl').open()):
 w=ways[r['way_id']];j=r['source_segment_index'];assert set(w['nodes'][j:j+2])=={r['node_id'],r['other_node_id']}
 raw=w['coordinates'][j:j+2];assert raw==r['coordinates'] or raw[::-1]==r['coordinates']
 assert all(-.13<=p[0]<=-.0725 and 51.4985<=p[1]<=51.5145 for p in raw)
 assert r['model_sample_rounding_error_m']<.15
 assert r['runtime_mapped']==r['gameplay_verified']==False
 edges.add((r['way_id'],j));samples+=1
assert len(edges)==g['source_edge_refs'] and samples==g['source_samples']
r=dict(passed=True,independent_ogr_ways=len(seen),full_way_vertices=vertices,exact_source_edges=len(edges),samples=samples,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Geometry and explicit approach node/edge references only; not physical access or deck-height proof.')
(root/'validation.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
