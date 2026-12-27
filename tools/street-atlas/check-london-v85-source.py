#!/usr/bin/env python3
"""Independent OGR replay of pinned raw coordinate arrays and matched approach legs."""
import hashlib,json,math,sys
from pathlib import Path
from osgeo import gdal,ogr
pbf,conf,root=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
g=json.loads((root/'candidate.json').read_text());assert sha(pbf)==g['source_sha256']
ways={r['source_id']:r for r in g['ways']}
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
r=dict(passed=True,independent_ogr_ways=len(seen),full_way_vertices=vertices,limitations='Full raw geometry only; no road-deck, grade or access claims.')
(root/'source-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
