#!/usr/bin/env python3
"""Reconcile existing ID-only London records against the pinned OSM extract.
Exact OSM way ID and normalized name, no new identities, no runtime activation.
Requires pyosmium (osmium). All geometry is source way evidence, not routing.
"""
import collections,csv,hashlib,json,math,re,sys,unicodedata
from pathlib import Path
import osmium
atlas=Path(__file__).resolve().parents[2]/'docs/street-atlas'
pbf=Path(sys.argv[1]);out=Path(sys.argv[2])
source_hash=hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest()
assert source_hash=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
prior=json.loads((atlas/'sources/london-v62-reference-backfill.json').read_text())
prior_keys={r['street_key'] for r in prior['backfills']}
rows={r['street_key']:r for r in csv.DictReader((atlas/'ldn.csv').open()) if r['mapping']=='Identified only' and r['street_key'] not in prior_keys}
assert len(rows)==113
keys_by_id=collections.defaultdict(set)
for k,r in rows.items():
 for i in {r['source_id'],*r['all_source_ids'].split(' | ')}:
  if i.isdigit():keys_by_id[int(i)].add(k)
assert all(len(ks)==1 for ks in keys_by_id.values())
def norm(s):
 s=re.sub(r'[^\w\s]','',unicodedata.normalize('NFKC',s).casefold()).split()
 if s:s[-1]={'st':'street','rd':'road','ave':'avenue','av':'avenue','ln':'lane','ct':'court','pl':'place','sq':'square','dr':'drive','cres':'crescent','ter':'terrace','blvd':'boulevard','cl':'close','gdns':'gardens'}.get(s[-1],s[-1])
 return ' '.join(s)
fields=set('name highway bridge layer tunnel covered oneway access motor_vehicle vehicle junction foot bicycle service width surface lanes area indoor ford ref alt_name official_name old_name name:en motorcar access:conditional motor_vehicle:conditional vehicle:conditional oneway:conditional motorcar:conditional'.split())
ways={};wanted=set()
class Ways(osmium.SimpleHandler):
 def way(self,w):
  if w.id not in keys_by_id:return
  tags={t.k:t.v for t in w.tags if t.k in fields}
  ids=[n.ref for n in w.nodes];wanted.update(ids)
  ways[w.id]=dict(source_id=w.id,source_url=f'https://www.openstreetmap.org/way/{w.id}',source_way_timestamp=str(w.timestamp),source_way_version=w.version,tags=tags,nodes=ids)
Ways().apply_file(str(pbf))
nodes={}
class Nodes(osmium.SimpleHandler):
 def node(self,n):
  if n.id in wanted and n.location.valid():nodes[n.id]=[n.location.lon,n.location.lat]
Nodes().apply_file(str(pbf))
query=(-.13,51.4985,-.0725,51.5145);offline=(-.1295,51.499,-.073,51.514)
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
recs=[];counts=collections.Counter();way_counts=collections.Counter()
for k,r in sorted(rows.items()):
 evidence=[]
 for i in sorted(i for i,ks in keys_by_id.items() if k in ks):
  w=ways.get(i)
  if not w:
   evidence.append(dict(source_id=i,status='way absent in pinned extract'));way_counts['absent']+=1;continue
  w=dict(w);t=w['tags'];ids=w.pop('nodes')
  if not t.get('highway'):state='source no longer highway'
  elif norm(t.get('name',''))!=norm(r['street']):state='source name mismatch; held'
  elif not all(i in nodes for i in ids):state='missing source coordinate; held'
  elif any(t.get(a,'').lower() in ('private','no','customers','permit','restricted','military') for a in ('access','foot','vehicle','motor_vehicle','motorcar')):state='explicit access restriction; held'
  else:
   pts=[nodes[n] for n in ids]
   q=clipped(pts,query);o=clipped(pts,offline)
   if not q:state='outside existing query box or no positive line; held'
   else:
    state='dated reference geometry only'
    w.update(geometry_type='source area boundary trace, not centerline' if t.get('area')=='yes' else 'source way trace, grade/access unverified',query_geometry=q,offline_geometry=o,query_overlap=True,offline_overlap=bool(o))
  w['status']=state;evidence.append(w);way_counts[state]+=1
 matches=[w for w in evidence if w['status']=='dated reference geometry only']
 state='offline overlap reference' if any(w.get('offline_overlap') for w in matches) else 'query-only overlap reference' if matches else 'held, no dated in-bounds geometry'
 counts[state]+=1
 recs.append(dict(street_key=k,street=r['street'],municipality=r['municipality'],game_spaces=r['game_spaces'],previous_source_date=r['source_date'],source_id=r['source_id'],status=state,ways=evidence,runtime_mapped=False,gameplay_verified=False))
gate=dict(version=63,source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_sha256=source_hash,source_date='2026-12-24',terms='https://www.openstreetmap.org/copyright',license='ODbL 1.0, © OpenStreetMap contributors',crs='EPSG:4326 longitude,latitude',unchanged_query_box=query,unchanged_offline_box=offline,existing_identity_count=len(rows),source_ids_requested=len(keys_by_id),source_ids_found=len(ways),identity_status_counts=dict(counts),source_way_status_counts=dict(way_counts),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Exact historical way IDs/name only. Access/grade/width/lanes and route continuity unverified; restricted or changed sources held. Area boundary traces never treated as centerlines. No new identity or runtime geometry.')
out.write_text(json.dumps(dict(gate=gate,rows=recs),indent=2,sort_keys=True)+'\n')
print(json.dumps(gate,indent=2))
