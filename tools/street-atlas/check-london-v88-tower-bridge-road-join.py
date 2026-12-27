"""Backfill one existing Tower Bridge Road source-ID from exact shared OSM nodes."""
import osmium,json,hashlib,sys
from pathlib import Path
pbf,out=map(Path,sys.argv[1:])
assert hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest()=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
wanted={971954889,444829918,52066806,61995638};ways={}
class H(osmium.SimpleHandler):
 def way(self,w):
  if w.id in wanted:
   assert w.tags.get('name')=='Tower Bridge Road'
   ways[w.id]={'source_way':w.id,'nodes':[{ 'node':n.ref,'coord':[n.lon,n.lat]} for n in w.nodes],'source_version':w.version,'source_timestamp':str(w.timestamp),'name':w.tags.get('name'),'tags':{k:w.tags[k] for k in ('highway','oneway','bridge','tunnel','layer','access') if k in w.tags},'url':f'https://www.openstreetmap.org/way/{w.id}'}
H().apply_file(str(pbf),locations=True,idx='flex_mem')
assert len(ways)==len(wanted)
j=ways[971954889];a,b=j['nodes'][0],j['nodes'][-1]
assert a in ways[444829918]['nodes'] and b in ways[52066806]['nodes'] and b in ways[61995638]['nodes']
assert all(-.1295<=q['coord'][0]<=-.073 and 51.499<=q['coord'][1]<=51.514 for q in j['nodes'])
g={'passed':True,'source_id':971954889,'canonical_identity':'ldn-tower_bridge_rd','source_date':'2026-12-24','source_way':j,'source_join_ways':[ways[i] for i in [444829918,52066806,61995638]],'shared_endpoints':[a,b],'limitations':'Exact same-name OSM node associations at both endpoints; existing identity backfill only, no new street or grade/turn permission.'}
out.write_text(json.dumps(g,indent=2)+'\n');print(g['canonical_identity'],g['source_id'],a,b)
