import osmium,csv,json,re,hashlib,math,sys,unicodedata
from collections import defaultdict,Counter
from pathlib import Path
pbf,inventory,runtime,out=map(Path,sys.argv[1:])
source_sha=hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest();assert source_sha=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
src=runtime.read_text()+'\n'+runtime.with_name('london-crossings.js').read_text()
existing={int(x) for x in re.findall(r'\[\s*(\d{4,})\s*,\s*["\']',src)}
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
counts=Counter();candidates=[]; incidence=defaultdict(set);bundled=defaultdict(list);all_names=defaultdict(set)
classes=('primary','secondary','tertiary','residential','unclassified','living_street')
allowed={'highway','name','surface','lanes','lit','maxspeed','sidewalk','smoothness','source','source:name','source:maxspeed','name:etymology:wikidata','wikidata','wikipedia','postal_code','source:lanes','source:surface'}
class H(osmium.SimpleHandler):
 def way(self,a):
  if not a.tags.get('highway'):return
  if not all(n.location.valid() for n in a.nodes):return
  coords=[[n.lon,n.lat] for n in a.nodes]
  if not any(inside(p) for p in coords):return
  for node,p in zip(a.nodes,coords):
   if inside(p):incidence[node.ref].add(a.id)
  if not a.tags.get('name'):return
  n=norm(a.tags['name']);nodes=[x.ref for x in a.nodes];tags=dict(a.tags);counts['named_ways_touching_box']+=1
  if a.id in existing:
   if tags['highway'] in classes and tags.get('layer','0')=='0' and not any(k in tags for k in ('bridge','tunnel','covered','indoor','level','access','motor_vehicle','motorcar','oneway')):
    for node in nodes:bundled[node].append((a.id,n,tags['highway']))
   return
  if not all(inside(p) for p in coords):counts['boundary_hold']+=1;return
  if tags['highway'] not in classes:counts['class_hold']+=1;return
  if tags.get('lanes','2')!='2' or tags.get('surface','asphalt') not in ('asphalt','paved'):counts['lane_surface_hold']+=1;return
  if any(k in tags for k in ('bridge','tunnel','covered','indoor','level','layer','access','motor_vehicle','motorcar','oneway','junction','lanes:forward','lanes:backward','vehicle','bus','psv')):counts['policy_or_other_tag_hold']+=1;return
  # Sidewalk/cycleway tags are only tolerated when no road-specific restrictions appear; cycle facilities not modeled.
  if len(coords)<2 or any(dist(p,q)<1 for p,q in zip(coords,coords[1:])):counts['short_edge_hold']+=1;return
  match=ids[a.id]&names[n]
  if len(match)!=1 or len(names[n])!=1:counts['identity_hold']+=1;return
  k=next(iter(match));schema=dict(source_id=a.id,source_url=f'https://www.openstreetmap.org/way/{a.id}',source_timestamp=str(a.timestamp),version=a.version,nodes=nodes,coordinates=coords,tags=tags,tag_keys=sorted(tags),identity_keys=[k],source_length_m=round(sum(dist(p,q) for p,q in zip(coords,coords[1:])),3),baseline_mapping=base[k]['mapping'],entire_way_inside_offline=True,review_flags=[],runtime_mapped=False,gameplay_verified=False)
  candidates.append(schema);counts['exact_id_name_safe_surface_candidates']+=1
H().apply_file(str(pbf),locations=True,idx='flex_mem')
# For name changes, require both endpoints to have a mapped surface neighbor.
selected=[]
for x in candidates:
 n=norm(x['tags']['name'])
 joins=[]
 for node in (x['nodes'][0],x['nodes'][-1]):
  joins.append({'node':node,'bundled_surface_neighbors':[{'id':r[0],'name_norm':r[1],'class':r[2]} for r in bundled[node]],'same_name':[r[0] for r in bundled[node] if r[1]==n]})
 x['joins']=joins
 for j in joins:j['all_highway_way_ids']=sorted(incidence[j['node']])
 x['terminal_candidate']=sum(bool(j['bundled_surface_neighbors']) for j in joins)==1 and any(len(j['all_highway_way_ids'])==1 for j in joins)
 selected.append(x)
manifest=dict(source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_date='2026-12-24',source_sha256=source_sha,license='ODbL 1.0; © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',offline_box=box,counts=dict(counts,reviewed_candidates=len(selected),terminal_candidates=sum(x['terminal_candidate'] for x in selected),held_nonterminal=len(candidates)-sum(x['terminal_candidate'] for x in selected)),ways=selected,limitations='Terminal screening: one shared mapped surface endpoint and one source endpoint with exactly one highway-way incidence (all highway classes); no lane, deck, access, traffic-control, turn or gameplay certification. Candidate geometry requires runtime regression before integration.')
out.write_text(json.dumps(manifest,indent=2)+'\n')
print(manifest['counts'])
for x in selected:
 if x['terminal_candidate']:print(x['source_id'],x['tags']['name'],x['tags']['highway'],len(x['coordinates'])-1,x['source_length_m'],x['tag_keys'])
