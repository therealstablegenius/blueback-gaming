import osmium,json,sys
from pathlib import Path
pbf,out,boundaries=map(Path,sys.argv[1:])
# Explicit source IDs already in existing, source-backed game data.
ids={24951423:'TOWER BRIDGE',971616048:'TOWER BRIDGE APPROACH',971902662:'TOWER BRIDGE ROAD',8020674:'LAURENCE POUNTNEY LANE'}
rows=[]
class H(osmium.SimpleHandler):
 def way(self,w):
  if w.id not in ids:return
  assert all(n.location.valid() for n in w.nodes)
  pts=[[n.lon,n.lat] for n in w.nodes];assert len(pts)>1
  rows.append(dict(source_id=w.id,expected_runtime_name=ids[w.id],raw_source_name=w.tags.get('name'),source_url=f'https://www.openstreetmap.org/way/{w.id}',source_date='2026-12-24',coordinates=pts))
H().apply_file(str(pbf),locations=True,idx='flex_mem')
assert len(rows)==4
# Use exact in-bound clipped edge, not the full out-of-bound source segment.
for r in map(json.loads,boundaries.open()):
 if (r['way_id'],r['edge_index']) in ((4066358,3),(23486238,1)):
  rows.append(dict(source_id=r['way_id'],raw_source_name=r['tags']['name'],expected_runtime_name={4066358:'ST MARY AXE',23486238:'DIBDIN ROW'}[r['way_id']],source_url=r['source_url'],source_date='2026-12-24',coordinates=r['inside_coordinates']))
assert len(rows)==6
# Walking fixture deliberately last; other points are set-position source checks.
rows.sort(key=lambda r:r['source_id']==8020674)
out.write_text(json.dumps(rows,indent=2)+'\n')
