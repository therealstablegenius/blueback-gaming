"""Extract exact London source-edge crossings of unchanged offline box.
Reference-only seam data; no routing, collision, public-access or expansion assertion.
"""
import csv,hashlib,json,math,re,sys,unicodedata
from collections import Counter,defaultdict
from pathlib import Path
import osmium
pbf,inventory,runtime,out=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(pbf)=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
box=(-.1295,51.499,-.073,51.514)
def inside(p):return box[0]<=p[0]<=box[2] and box[1]<=p[1]<=box[3]
def norm(s):
 a=re.sub(r'[^\w\s]','',unicodedata.normalize('NFKC',s).casefold()).split()
 if a:a[-1]={'st':'street','rd':'road','ave':'avenue','av':'avenue','ln':'lane','ct':'court','pl':'place','sq':'square','dr':'drive','cres':'crescent','ter':'terrace','blvd':'boulevard','cl':'close','gdns':'gardens','pk':'park'}.get(a[-1],a[-1])
 return ' '.join(a)
def clip(a,b):
 t0,t1=0.,1.
 for x,y,lo,hi in ((a[0],b[0],box[0],box[2]),(a[1],b[1],box[1],box[3])):
  d=y-x
  if d==0:
   if x<lo or x>hi:return
   continue
  u,v=sorted(((lo-x)/d,(hi-x)/d));t0=max(t0,u);t1=min(t1,v)
  if t1<=t0:return
 return [t0,t1]
def interp(a,b,t):return [a[j]+t*(b[j]-a[j]) for j in range(2)]
def distance(a,b):
 x,y=map(math.radians,a);u,v=map(math.radians,b)
 return 12742017.6*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
ids=defaultdict(set);names=defaultdict(set)
for r in csv.DictReader(inventory.open()):
 if r['atlas_city']!='ldn':continue
 for n in {r['street'],*r['source_spellings'].split(' | ')}:names[norm(n)].add(r['street_key'])
 for i in {r['source_id'],*r['all_source_ids'].split(' | ')}:
  if i.isdigit():ids[int(i)].add(r['street_key'])
src=runtime.read_text()+'\n'+runtime.with_name('london-crossings.js').read_text()
bundled={int(x) for x in re.findall(r'\[\s*(\d{4,})\s*,\s*["\']',src)}
rows=[];counts=Counter()
class Handler(osmium.SimpleHandler):
 def way(self,w):
  name=w.tags.get('name');cls=w.tags.get('highway')
  if not (name and cls):return
  if not all(n.location.valid() for n in w.nodes):return
  pts=[[n.lon,n.lat] for n in w.nodes]
  if not pts or max(p[0] for p in pts)<box[0] or min(p[0] for p in pts)>box[2] or max(p[1] for p in pts)<box[1] or min(p[1] for p in pts)>box[3]:return
  if all(map(inside,pts)):return
  for i,(a,b) in enumerate(zip(pts,pts[1:])):
   if a==b or inside(a) and inside(b):continue
   t=clip(a,b)
   if t is None or (t[0]==0 and t[1]==1):continue
   p,q=[interp(a,b,s) for s in t]
   if distance(p,q)<.001:continue
   if w.tags.get('area')=='yes' or w.tags.get('indoor')=='yes' or w.tags.get('access') in ('private','no') or cls in ('proposed','construction','corridor'):
    counts['restricted_or_noncenterline_held']+=1;continue
   matches=ids[w.id]&names[norm(name)]
   status='exact source ID + normalized name' if len(matches)==1 and len(names[norm(name)])==1 else 'identity held'
   tags={k:w.tags[k] for k in ('name','highway','bridge','tunnel','layer','level','oneway','access','motor_vehicle','motorcar','foot','bicycle','junction','covered','area','indoor','surface','lanes') if k in w.tags}
   rows.append(dict(way_id=w.id,version=w.version,source_timestamp=str(w.timestamp),source_url=f'https://www.openstreetmap.org/way/{w.id}',edge_index=i,node_ids=[w.nodes[i].ref,w.nodes[i+1].ref],source_coordinates=[a,b],inside_coordinates=[p,q],inside_length_m=round(distance(p,q),3),way_has_inside_vertex=any(map(inside,pts)),identity_status=status,identity_keys=sorted(matches) if status.startswith('exact') else [],present_in_bundled_source_id_list=w.id in bundled,tags=tags,runtime_mapped=False,gameplay_verified=False))
Handler().apply_file(str(pbf),locations=True,idx='flex_mem')
rows.sort(key=lambda r:(r['way_id'],r['edge_index']))
f=out/'boundary-crossings.jsonl';f.write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows))
counts=dict(restricted_or_noncenterline_held=counts['restricted_or_noncenterline_held'],edges=len(rows),ways=len({r['way_id'] for r in rows}),no_inside_vertex_edges=sum(not r['way_has_inside_vertex'] for r in rows),existing_id_edges=sum(r['identity_status'].startswith('exact') for r in rows),existing_identities=len({k for r in rows for k in r['identity_keys']}),unbundled_exact_edges=sum(r['identity_status'].startswith('exact') and not r['present_in_bundled_source_id_list'] for r in rows),bridge_edges=sum(r['tags'].get('bridge','no')!='no' for r in rows),tunnel_edges=sum(r['tags'].get('tunnel','no')!='no' for r in rows),length_m=round(sum(r['inside_length_m'] for r in rows),3))
g=dict(version=86,source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_date='2026-12-24',source_sha256=sha(pbf),license='ODbL 1.0; © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',bounds=box,output_sha256=sha(f),inventory_sha256=sha(inventory),counts=counts,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Every eligible named highway edge crossing the exact approved offline box; restricted, indoor, area or non-operational classes held without exporting geometry, including edges without any in-box source vertex. Identity match requires unique historical exact ID/name. The source ID list is not a claim of rendered boundary geometry. Interior length is source-reference only; outside geometry, access, elevations, routing and collisions not verified.')
(out/'boundary-gate.json').write_text(json.dumps(g,indent=2)+'\n');print(g)
