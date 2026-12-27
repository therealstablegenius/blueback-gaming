"""Pinned OSM evidence of exact node adjacency for missing Leadenhall source ways."""
import hashlib,json,re,sys
from pathlib import Path
import osmium
pbf,bundle,candidates,out=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
d=json.loads(candidates.read_text());assert sha(pbf)==d['source_sha256']
rows={x['source_id']:x for x in d['ways'] if x['tags']['name'] in ('Ludgate Hill','Southwark Street','Long Lane')};anchors={n for r in rows.values() for n in r['nodes']};bundled={int(x) for x in re.findall(r'\[\s*(\d{4,})\s*,\s*["\']',bundle.read_text()+bundle.with_name('london-crossings.js').read_text())}
items=[]
class Handler(osmium.SimpleHandler):
 def way(self,w):
  hits=[n.ref for n in w.nodes if n.ref in anchors]
  if (not hits) or not w.tags.get('highway'):return
  tags={k:v for k,v in w.tags if k.startswith(('highway','name','ref','oneway','lanes','bus','cycleway','bicycle','motor_vehicle','vehicle','access','foot','junction','bridge','tunnel','layer','level','covered','area','indoor','construction','maxheight','sidewalk','surface','maxspeed','width','dual_carriageway','turn'))}
  # keep only geographic metadata relevant to road structure; exclude freeform notes.
  items.append(dict(id=w.id,timestamp=str(w.timestamp),version=w.version,tags=tags,shared_nodes=hits,nodes=[[n.ref,n.lon,n.lat] for n in w.nodes],bundled=w.id in bundled))
Handler().apply_file(str(pbf),locations=True,idx='flex_mem')
out.write_text(json.dumps(dict(source_sha256=sha(pbf),source_url=d['source'],license=d['license'],anchors=sorted(anchors),ways=items,limitations='Exact source-node adjacency only, not grade/access/turn permission.'),indent=2)+'\n')
for r in items:print(r['id'],r['tags'],r['shared_nodes'],r['bundled'])
