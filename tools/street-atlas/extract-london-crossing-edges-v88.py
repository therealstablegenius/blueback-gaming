"""Replay existing short London crossing edges against pinned OSM source."""
import hashlib,json,re,math,sys
from pathlib import Path
import osmium
pbf,src,out=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(pbf)=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
text=src.read_text()
rows=[json.loads(s) for s in re.findall(r'^\s*(\[\d+,.*\]\])[,]?$',text,re.M)]
assert len(rows)==294
requests={}
for sid,n,w,pts in rows:
 for i,(a,b) in enumerate(zip(pts,pts[1:])):
  d=math.hypot((a[0]-b[0])*69280,(a[1]-b[1])*111320)
  if .01<=d<1:requests.setdefault(sid,[]).append(dict(source_id=sid,expected_runtime_name=n,width_m_approx=w,source_coordinates=[a,b],bundle_edge_index=i))
results=[];held=[]
class Handler(osmium.SimpleHandler):
 def way(self,w):
  if w.id not in requests:return
  pts=[[n.lon,n.lat] for n in w.nodes];tags={k:w.tags[k] for k in ('name','highway','bridge','layer','tunnel','oneway','foot','access','motor_vehicle','area','covered') if k in w.tags}
  for r in requests.pop(w.id):
   ab=r['source_coordinates'];ii=[i for i in range(len(pts)-1) if pts[i:i+2] in (ab,ab[::-1])]
   if len(ii)!=1 or tags.get('name','').upper()!=r['expected_runtime_name']:
    held.append({**r,'source_name':tags.get('name'),'reason':'source edge/name mismatch'});continue
   i=ii[0];results.append({**r,'node_ids':[w.nodes[i].ref,w.nodes[i+1].ref], 'tags':tags,'source_version':w.version,'source_timestamp':str(w.timestamp),'source_edge_index':i,'source_url':f'https://www.openstreetmap.org/way/{w.id}'})
Handler().apply_file(str(pbf),locations=True,idx='flex_mem')
assert not requests,requests
assert not held,held
results.sort(key=lambda r:(r['source_id'],r['bundle_edge_index']))
p=out/'crossing-short-edges.json';p.write_text(json.dumps(results,indent=2)+'\n')
g={'source':'https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf','source_date':'2026-12-24','source_sha256':sha(pbf),'license':'ODbL 1.0 © OpenStreetMap contributors','terms':'https://www.openstreetmap.org/copyright','bundle_sha256':sha(src),'output_sha256':sha(p),'edges':len(results),'ways':len({r['source_id'] for r in results}),'names':sorted({r['expected_runtime_name'] for r in results}),'new_playable_identities':0,'grade_verified':False}
(out/'gate.json').write_text(json.dumps(g,indent=2)+'\n')
print(g)
