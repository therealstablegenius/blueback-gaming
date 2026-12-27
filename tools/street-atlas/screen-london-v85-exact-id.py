import osmium,csv,json,re,hashlib,math,sys,unicodedata
from collections import defaultdict,Counter
from pathlib import Path
pbf,inventory,runtime,out=map(Path,sys.argv[1:])
assert hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest()=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
source=runtime.read_text()+'\n'+runtime.with_name('london-crossings.js').read_text()
existing={int(x) for x in re.findall(r'\[\s*(\d{4,})\s*,\s*["\']',source)}
box=(-.1295,51.499,-.073,51.514)
def inside(p):return box[0]<=p[0]<=box[2] and box[1]<=p[1]<=box[3]
def norm(s):
 a=re.sub(r'[^\w\s]','',unicodedata.normalize('NFKC',s).casefold()).split()
 if a:a[-1]={'st':'street','rd':'road','ave':'avenue','av':'avenue','ln':'lane','ct':'court','pl':'place','sq':'square','dr':'drive','cres':'crescent','ter':'terrace','blvd':'boulevard','cl':'close','gdns':'gardens','pk':'park'}.get(a[-1],a[-1])
 return ' '.join(a)
ids=defaultdict(set);names=defaultdict(set);base={}
for r in csv.DictReader(inventory.open()):
 if r['atlas_city']!='ldn':continue
 k=r['street_key'];base[k]=r
 for n in {r['street'],*r['source_spellings'].split(' | ')}:names[norm(n)].add(k)
 for i in {r['source_id'],*r['all_source_ids'].split(' | ')}:
  if i.isdigit():ids[int(i)].add(k)
assert len(base)==976
def dist(p,q):
 x,y=map(math.radians,p);u,v=map(math.radians,q)
 return 12742017.6*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
w=[];counts=Counter()
class Handler(osmium.SimpleHandler):
 def way(self,a):
  if not a.tags.get('highway') or not a.tags.get('name'):return
  if not all(n.location.valid() for n in a.nodes):return
  coords=[[n.lon,n.lat] for n in a.nodes]
  if not any(inside(p) for p in coords):return
  counts['named_ways_with_vertex_in_box']+=1
  if a.id in existing:counts['source_id_already_in_bundled_arrays']+=1;return
  if not all(inside(p) for p in coords):counts['boundary_hold']+=1;return
  tags=dict(a.tags)
  if tags['highway'] not in ('residential','unclassified','living_street'):counts['class_hold']+=1;return
  if any(k not in ('highway','name','surface','lanes','lit','maxspeed','sidewalk','smoothness','source','source:name','source:maxspeed','bicycle','cycleway','tactile_paving') for k in tags):counts['policy_or_other_tags_hold']+=1;return
  if any(k in tags for k in ('bicycle','cycleway','tactile_paving')):counts['special_use_hold']+=1;return
  if len(coords)<2 or any(dist(p,q)<1 for p,q in zip(coords,coords[1:])):counts['short_edge_hold']+=1;return
  match=ids[a.id]&names[norm(tags['name'])]
  if len(match)!=1 or len(names[norm(tags['name'])])!=1:counts['identity_hold']+=1;return
  k=next(iter(match));length=sum(dist(p,q) for p,q in zip(coords,coords[1:]))
  counts['exact_id_and_name_surface_candidates']+=1
  # Do not include miscellaneous non-geographic free text (source metadata only).
  w.append(dict(source_id=a.id,source_url=f'https://www.openstreetmap.org/way/{a.id}',source_timestamp=str(a.timestamp),version=a.version,nodes=[n.ref for n in a.nodes],coordinates=coords,tags={k:v for k,v in tags.items() if k in ('name','highway','surface','lanes','lit','maxspeed','sidewalk','smoothness')},identity_keys=[k],source_length_m=round(length,3),baseline_mapping=base[k]['mapping'],entire_way_inside_offline=True,review_flags=[],runtime_mapped=False,gameplay_verified=False))
Handler().apply_file(str(pbf),locations=True,idx='flex_mem')
m=dict(source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_date='2026-12-24',source_sha256='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289',terms='https://www.openstreetmap.org/copyright',license='ODbL 1.0; © OpenStreetMap contributors',offline_box=box,counts=dict(counts),ways=sorted(w,key=lambda x:(x['baseline_mapping'], -x['source_length_m'],x['source_id'])))
out.write_text(json.dumps(m,indent=2)+'\n');print(counts)
