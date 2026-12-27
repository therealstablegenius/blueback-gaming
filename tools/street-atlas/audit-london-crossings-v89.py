"""Audit all existing crossing source ways against pinned London PBF; no invented geometry."""
import csv,json,re,hashlib,sys,math
from pathlib import Path
import osmium
pbf,bundle,inventory,out=map(Path,sys.argv[1:])
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(pbf)=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
rows=[json.loads(s) for s in re.findall(r'^\s*(\[\d+,.*\]\])[,]?$',bundle.read_text(),re.M)]
assert len(rows)==294 and len({r[0] for r in rows})==294
names={r['street'].upper():r for r in csv.DictReader(inventory.open()) if r['atlas_city']=='ldn'}
def ids(r):return {int(x) for x in re.split(r'\s*\|\s*',r['all_source_ids']) if x.isdigit()}
requests={i:(n,p) for i,n,w,p in rows}
missing={i for i,(n,p) in requests.items() if i not in ids(names[n])}
wanted=set(requests)|set().union(*(ids(names[requests[i][0]]) for i in missing))
ways={}
class H(osmium.SimpleHandler):
 def way(self,w):
  if w.id in wanted:
   ways[w.id]={'id':w.id,'name':w.tags.get('name'),'timestamp':str(w.timestamp),'version':w.version,'nodes':[[n.ref,n.lon,n.lat] for n in w.nodes],'tags':{k:w.tags[k] for k in ('highway','bridge','layer','tunnel','oneway','foot','access','motor_vehicle','area','covered') if k in w.tags}}
H().apply_file(str(pbf),locations=True,idx='flex_mem')
exact=[];holds=[];joins=[];drift=[]
for i,(name,points) in requests.items():
 if i not in ways:holds.append({'id':i,'name':name,'reason':'absent from pinned extract'});continue
 w=ways[i]; p=[q[1:] for q in w['nodes']]
 # Every bundled edge must be an actual source edge (in either orientation).
 edges={tuple(map(tuple,e)) for e in zip(p,p[1:])}
 exactedges=sum(tuple(map(tuple,e)) in edges or tuple(map(tuple,e[::-1])) in edges for e in zip(points,points[1:]))
 if name!=str(w['name']).upper() or exactedges!=len(points)-1:
  drift.append({'id':i,'bundle_name':name,'bundle_points':points,'exact_edges':exactedges,'source':w});continue
 exact.append(i)
 if i in missing:
  keys=ids(names[name]); endpoints={w['nodes'][0][0],w['nodes'][-1][0]}
  neighbor=[{'id':v['id'],'version':v['version'],'timestamp':v['timestamp'],'name':v['name'],'shared_endpoint_nodes':[q for q in v['nodes'] if q[0] in endpoints]} for k,v in ways.items() if k in keys and str(v['name']).upper()==name and any(q[0] in endpoints for q in v['nodes'])]
  if neighbor and all(-.1295<=q[1]<=-.073 and 51.499<=q[2]<=51.514 for q in w['nodes']):
   joins.append({'canonical_identity':names[name]['street_key'],'source':w,'neighbors':neighbor,'source_url':f'https://www.openstreetmap.org/way/{i}'})
  else:holds.append({'id':i,'name':name,'reason':'no same-name canonical shared endpoint or geometry outside existing box','source':w})
g={'source':'https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf','source_date':'2026-12-24','source_sha256':sha(pbf),'license':'ODbL 1.0 © OpenStreetMap contributors','terms':'https://www.openstreetmap.org/copyright','bundle_sha256':sha(bundle),'inventory_sha256':sha(inventory),'bundle_count':len(rows),'exact_ways':len(exact),'drift':drift,'identity_missing':sorted(missing),'backfill_joins':joins,'holds':holds,'new_playable_identities':0}
out.write_text(json.dumps(g,indent=2)+'\n');print('exact',len(exact),'drift',len(drift),'joins',len(joins),'holds',len(holds));print('drift',[(x['id'],x['bundle_name'],x['exact_edges'],len(x['bundle_points'])-1,x['source']['name']) for x in drift]); print('joins',[(j['canonical_identity'],j['source']['id']) for j in joins]);print('holds',[(h['id'],h['reason']) for h in holds])
