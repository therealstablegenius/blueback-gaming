#!/usr/bin/env python3
"""Pinned OSM London query/offline box reconciliation for every existing identity.
New names are review candidates, not counted or mapped. Public way traces only.
No physical GPS, navigation, entrance, lane, level or route validation."""
import collections,csv,hashlib,json,math,re,sys,unicodedata
from pathlib import Path
import osmium
pbf,csvfile,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
source_hash=hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest()
assert source_hash=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
query=(-.13,51.4985,-.0725,51.5145);offline=(-.1295,51.499,-.073,51.514)
rows={r['street_key']:r for r in csv.DictReader(csvfile.open())};assert len(rows)==976
def norm(s):
 s=re.sub(r'[^\w\s]','',unicodedata.normalize('NFKC',s).casefold()).split()
 if s:s[-1]={'st':'street','rd':'road','ave':'avenue','av':'avenue','ln':'lane','ct':'court','pl':'place','sq':'square','dr':'drive','cres':'crescent','ter':'terrace','blvd':'boulevard','cl':'close','gdns':'gardens','pk':'park'}.get(s[-1],s[-1])
 return ' '.join(s)
keys=collections.defaultdict(set);names=collections.defaultdict(set)
for key,r in rows.items():
 for i in {r['source_id'],*r['all_source_ids'].split(' | ')}:
  if i.isdigit():keys[int(i)].add(key)
 for n in {r['street'],*r['source_spellings'].split(' | ')}:
  if norm(n):names[norm(n)].add(key)
# First pass remembers every source node in a one-degree-independent small margin.
# Exact existing ways are fetched even if no internal node is in the box.
inside=set()
class InBox(osmium.SimpleHandler):
 def node(self,n):
  if n.location.valid() and query[0]-.003<=n.location.lon<=query[2]+.003 and query[1]-.003<=n.location.lat<=query[3]+.003:inside.add(n.id)
InBox().apply_file(str(pbf))
fields=set('name highway bridge layer tunnel covered oneway access motor_vehicle vehicle junction foot bicycle service width surface lanes area indoor ford ref alt_name official_name old_name name:en motorcar access:conditional motor_vehicle:conditional vehicle:conditional oneway:conditional motorcar:conditional'.split())
ways={};wanted=set()
class Ways(osmium.SimpleHandler):
 def way(self,w):
  ids=[n.ref for n in w.nodes]
  if w.id not in keys and (not w.tags.get('highway') or not w.tags.get('name') or not any(n in inside for n in ids)):return
  wanted.update(ids);ways[w.id]={'source_id':w.id,'source_url':f'https://www.openstreetmap.org/way/{w.id}','source_way_timestamp':str(w.timestamp),'source_way_version':w.version,'tags':{t.k:t.v for t in w.tags if t.k in fields},'nodes':ids}
Ways().apply_file(str(pbf))
nodes={}
class Nodes(osmium.SimpleHandler):
 def node(self,n):
  if n.id in wanted and n.location.valid():nodes[n.id]=[n.location.lon,n.location.lat]
Nodes().apply_file(str(pbf))
def clip_segment(a,b,box):
 x,y=a;dx,dy=b[0]-x,b[1]-y;lo,hi=0.,1.
 for p,q in ((-dx,x-box[0]),(dx,box[2]-x),(-dy,y-box[1]),(dy,box[3]-y)):
  if p==0:
   if q<0:return None
  elif p<0:lo=max(lo,q/p)
  else:hi=min(hi,q/p)
  if lo>=hi:return None
 return [[round(x+dx*t,9),round(y+dy*t,9)] for t in (lo,hi)]
def clipped(points,box):
 lines=[]
 for a,b in zip(points,points[1:]):
  seg=clip_segment(a,b,box)
  if not seg or seg[0]==seg[1]:continue
  if lines and lines[-1][-1]==seg[0]:lines[-1].append(seg[1])
  else:lines.append(seg)
 return lines
allowed=set('motorway motorway_link trunk trunk_link primary primary_link secondary secondary_link tertiary tertiary_link unclassified residential living_street service pedestrian footway cycleway path track steps'.split())
restricted=set('private no customers permit restricted military'.split())
def reason(tags,ids):
 if tags.get('highway') not in allowed:return 'unsupported or changed highway class'
 if not tags.get('name'):return 'missing name'
 if tags.get('area')=='yes' or tags.get('indoor')=='yes':return 'surface area or indoor, not centerline'
 if any(tags.get(a,'').lower() in restricted for a in ('access','foot','vehicle','motor_vehicle','motorcar')):return 'explicit access hold'
 if not all(i in nodes for i in ids):return 'missing source coordinates'
 return None
records={};way_status=collections.Counter();candidate_groups=collections.defaultdict(list);known_additional=collections.defaultdict(set)
for i,w0 in sorted(ways.items()):
 w=dict(w0);t=w['tags'];ids=w.pop('nodes');why=reason(t,ids)
 if why:way_status[why]+=1;continue
 q=clipped([nodes[n] for n in ids],query);o=clipped([nodes[n] for n in ids],offline)
 if not q:way_status['no positive query overlap']+=1;continue
 s=norm(t['name']);existing=names.get(s,set())
 w.update(query_geometry=q,offline_geometry=o,source_identity_keys=sorted(keys.get(i,set())),normalized_name=s,geometry_type='centerline trace; access, direction and grade unverified')
 records[i]=w;way_status['reference geometry']+=1
 if i not in keys:
  if existing:
   for key in existing:known_additional[key].add(i)
  else:candidate_groups[s].append(i)
bykey=collections.defaultdict(set)
for i,ks in keys.items():
 for k in ks:bykey[k].add(i)
seen=collections.Counter();inventory=[]
for k,r in rows.items():
 ids=sorted(bykey.get(k,[]));found=[i for i in ids if i in ways];qualified=[i for i in ids if i in records and k in names.get(records[i]['normalized_name'],set())];other=sorted(known_additional.get(k,set()))
 status='exact-id offline overlap' if any(records[i]['offline_geometry'] for i in qualified) else 'exact-id query-only overlap' if qualified else 'no verified exact OSM way-name overlap'
 if not ids:status='non-OSM source; not assessed'
 seen[status]+=1
 inventory.append(dict(street_key=k,street=r['street'],game_spaces=r['game_spaces'],baseline_mapping=r['mapping'],source_ids_requested=ids,source_ids_found=found,source_ids_qualified=qualified,additional_same_normalized_name_way_ids=other,status=status))
# Preserve all way geometry once; no OSM node/feature names outside query geometry.
with (out/'ways.jsonl').open('w') as f:
 for w in records.values():f.write(json.dumps(w,separators=(',',':'),sort_keys=True)+'\n')
(out/'existing-identities.json').write_text(json.dumps(inventory,indent=2)+'\n')
candidates=[dict(normalized_name=k,source_way_ids=v,source_names=sorted({records[i]['tags']['name'] for i in v}),offline_overlap=any(records[i]['offline_geometry'] for i in v),status='review-only; name normalization not municipality identity or access proof') for k,v in sorted(candidate_groups.items())]
(out/'unmatched-name-candidates.json').write_text(json.dumps(candidates,indent=2)+'\n')
gate=dict(version=71,source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_sha256=source_hash,source_date='2026-12-24',terms='https://www.openstreetmap.org/copyright',license='ODbL 1.0; © OpenStreetMap contributors',crs='EPSG:4326 lon,lat',query_box=query,offline_box=offline,existing_identity_count=len(rows),historical_osm_ids=len(keys),historical_osm_ids_found=sum(i in ways for i in keys),existing_identity_status=dict(seen),way_status=dict(way_status),reference_ways=len(records),offline_reference_ways=sum(bool(w['offline_geometry']) for w in records.values()),additional_name_matched_way_ids=len(set().union(*known_additional.values())) if known_additional else 0,existing_rows_with_additional_name_matched_ways=len(known_additional),unmatched_name_groups=len(candidates),unmatched_name_groups_offline=sum(c['offline_overlap'] for c in candidates),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Broad padded-box node + exact historical ID scan; ways crossing without any vertex in padded box not guaranteed. Normalized same-name ways are candidates, never merged automatically; explicit restrictions/area/indoor classes excluded; source traces are not certified navigable roads. Only query-clipped geometry recorded.')
(out/'gate.json').write_text(json.dumps(gate,indent=2,sort_keys=True)+'\n');print(json.dumps(gate,indent=2),flush=True)
