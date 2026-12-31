import osmium,json,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1]);assert hashlib.file_digest(p.open('rb'),'sha256').hexdigest()=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
ids={1534825158,106290413,10024718602};ways=[];coord={}
class H(osmium.SimpleHandler):
 def node(self,n):
  if n.id in ids:coord[n.id]=[n.location.lon,n.location.lat]
 def way(self,w):
  if not any(n.ref in ids for n in w.nodes):return
  tags={k:v for k,v in w.tags if k in ('name','highway','bridge','tunnel','covered','layer','oneway','access','motorcar','motor_vehicle','vehicle','lanes','junction','width','service') or 'conditional' in k}
  if not tags.get('highway'):return
  ways.append(dict(source_id=w.id,source_url=f'https://www.openstreetmap.org/way/{w.id}',timestamp=str(w.timestamp),version=w.version,tags=tags,nodes=[n.ref for n in w.nodes]))
h=H();h.apply_file(str(p));assert set(coord)==ids
out=dict(source_sha256='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289',source_date='2026-12-24',source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',nodes=coord,ways=ways,limitations='Exact public OSM node membership; no grade, routing or access claim.')
(Path(__file__).resolve().parents[2]/'docs/street-atlas/sources/london-v62-whitegrounds-junction.json').write_text(json.dumps(out,indent=2)+'\n')
for w in ways: print(w['source_id'],w['tags'],sorted(set(w['nodes'])&ids))
