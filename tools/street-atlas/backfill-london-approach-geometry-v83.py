#!/usr/bin/env python3
"""Backfill exact pinned OSM ways/edges for prior London approach GPS samples.
No new identities, runtime roads, legal access or deck/collision claims."""
import collections,csv,hashlib,json,math,re,sys,unicodedata
from pathlib import Path
import osmium
pbf,model,inventory,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(pbf)=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
m=json.loads(model.read_text());assert m['count']==321
samples=[(r,k,r[k]) for r in m['detail'] for k in ('approach','structure')]
wanted={s['source'] for _,_,s in samples};ids=collections.defaultdict(set);identity={}
for row in csv.DictReader(inventory.open()):
 if row['frame']!='ldn':continue
 identity[row['street_key']]=row['street']
 for i in re.findall(r'\d+',row['source_id']+'|'+row['all_source_ids']):ids[int(i)].add(row['street_key'])
ways={};needed=set()
class Ways(osmium.SimpleHandler):
 def way(self,w):
  if w.id not in wanted:return
  nodes=[n.ref for n in w.nodes];needed.update(nodes)
  raw=dict(w.tags)
  allowed=set('name highway bridge tunnel covered layer level indoor location ford oneway junction service area construction proposed barrier access motor_vehicle vehicle motorcar foot bicycle surface lanes width'.split())
  tags={k:v for k,v in raw.items() if k in allowed or k.endswith(':conditional')}
  ways[w.id]=dict(source_id=w.id,source_url=f'https://www.openstreetmap.org/way/{w.id}',source_timestamp=str(w.timestamp),version=w.version,tags=tags,source_free_text_review=any(k in raw for k in ('note','description','fixme','FIXME')),nodes=nodes,identity_keys=sorted(ids[w.id]))
Ways().apply_file(str(pbf));assert set(ways)==wanted
nodes={}
class Nodes(osmium.SimpleHandler):
 def node(self,n):
  if n.id in needed and n.location.valid():nodes[n.id]=[n.location.lon,n.location.lat]
Nodes().apply_file(str(pbf));assert set(nodes)==needed
def distance(a,b):
 x,y=map(math.radians,a);X,Y=map(math.radians,b);q=math.sin((Y-y)/2)**2+math.cos(y)*math.cos(Y)*math.sin((X-x)/2)**2
 return 2*6371008.8*math.asin(min(1,math.sqrt(q)))
def norm(s):
 s=unicodedata.normalize('NFKC',s or '').casefold().split()
 if s:s[-1]={'st':'street','rd':'road','ave':'avenue','ln':'lane','ct':'court','pl':'place','sq':'square','dr':'drive','cres':'crescent','ter':'terrace','blvd':'boulevard','cl':'close','gdns':'gardens'}.get(s[-1].rstrip('.'),s[-1])
 return ' '.join(s)
def inside(p):return -.13<=p[0]<=-.0725 and 51.4985<=p[1]<=51.5145
def structure(t):return any(t.get(k,'no') not in ('','no','0','false') for k in ('bridge','tunnel','covered','layer','level','indoor','location','ford'))
def flags(t):
 f=[]
 if structure(t):f.append('grade/structure requires review')
 if t.get('highway') not in {'primary','secondary','tertiary','unclassified','residential','living_street'}:f.append('class requires review')
 if t.get('oneway','no') not in ('no','0','false'):f.append('directionality requires review')
 if any('conditional' in k or k in ('area','junction','service','construction','proposed','barrier') for k in t):f.append('conditional/road form requires review')
 if any(k in ('access','motor_vehicle','vehicle','motorcar','foot','bicycle') and v not in ('yes','designated','permissive') for k,v in t.items()):f.append('access requires review')
 return f
for w in ways.values():
 w['coordinates']=[nodes[n] for n in w['nodes']]
 w['source_length_m']=round(sum(distance(a,b) for a,b in zip(w['coordinates'],w['coordinates'][1:])),3)
 w['entire_way_inside_offline']=all(inside(p) for p in w['coordinates'])
 w['review_flags']=flags(w['tags'])+(['source free-text flag requires review'] if w['source_free_text_review'] else [])
 w['runtime_mapped']=False;w['gameplay_verified']=False
 # Full raw way geometry retained for provenance only, no expanded gameplay.
detail=[];counts=collections.Counter();maxerror=0;candidates=set();backfill=set();unique_edges=set()
for r,k,s in samples:
 w=ways[s['source']];n=r['node'];p=nodes[n];assert distance(p,r['coordinates'])<.015,(n,p,r['coordinates'])
 expected=s['expectedName'];assert norm(expected)==norm(w['tags'].get('name','')),(w['source_id'],expected,w['tags'])
 q=[float(s['actual']['lon']),float(s['actual']['lat'])]
 c=[]
 for j,(a,b) in enumerate(zip(w['nodes'],w['nodes'][1:])):
  if n not in (a,b):continue
  other=b if a==n else a;z=nodes[other];mid=[(p[0]+z[0])/2,(p[1]+z[1])/2];c.append((distance(mid,q),j,other,mid))
 assert c
 err,j,other,mid=min(c);assert err<.15,(w['source_id'],n,err);maxerror=max(maxerror,err)
 assert inside(p) and inside(nodes[other]),(p,nodes[other])
 missing=s['status']=='source way not bundled';name_mismatch=norm(s['actual']['street'])!=norm(expected)
 ident=w['identity_keys'];matching=[i for i in ident if norm(identity[i])==norm(expected)]
 hold=w['review_flags'][:]
 if not matching:hold.append('canonical ID/name association absent')
 if not w['entire_way_inside_offline']:hold.append('way crosses existing offline boundary')
 if not missing:hold.append('already bundled source way')
 if missing:
  counts['absent_source_way_samples']+=1
  if matching:backfill.update(matching)
  if name_mismatch:counts['absent_way_nonmatching_HUD_samples']+=1
  if not hold:candidates.add(w['source_id'])
 else:counts['already_bundled_samples']+=1
 if name_mismatch:counts['nonmatching_HUD_samples']+=1
 if matching:counts['existing_canonical_association_samples']+=1
 else:counts['unresolved_identity_samples']+=1
 unique_edges.add((w['source_id'],j))
 detail.append(dict(node_id=n,side=k,way_id=w['source_id'],source_segment_index=j,other_node_id=other,coordinates=[p,nodes[other]],sample_midpoint=mid,model_sample_rounding_error_m=round(err,4),expected_name=expected,model_reported_street=s['actual']['street'],model_nearest_offset_m=s['nearest']['offset'],name_mismatch=name_mismatch,model_source_way_missing=missing,identity_keys=matching,review_flags=hold,geometry_review_candidate=not hold,runtime_mapped=False,gameplay_verified=False))
def write(name,rows):
 p=out/name;p.write_text(''.join(json.dumps(r,sort_keys=True,separators=(',',':'))+'\n' for r in rows));return sha(p)
hashes={'ways.jsonl':write('ways.jsonl',sorted(ways.values(),key=lambda w:w['source_id'])),'approach-edges.jsonl':write('approach-edges.jsonl',detail)}
g=dict(version=83,source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_date='2026-12-24',source_sha256=sha(pbf),license='ODbL 1.0; © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',crs='EPSG:4326 longitude,latitude',model_sha256=sha(model),inventory_sha256=sha(inventory),source_ways=len(ways),source_nodes=len(nodes),source_edge_refs=len(unique_edges),source_samples=len(detail),existing_identity_keys_with_missing_way_reference=len(backfill),candidate_way_ids=sorted(candidates),candidate_way_count=len(candidates),counts=dict(counts),max_model_midpoint_rounding_error_m=round(maxerror,4),file_sha256=hashes,new_playable_identities=0,runtime_additions=0,gameplay_verified_additions=0,limitations='Source-exact raw full geometry and prior model sample reference matching, not measured road-deck elevation or rendered driving. Candidate flags are conservative; no turn restriction, collisions or route validation. No road/identity activation. Full ways crossing outside the play box are explicitly held.')
(out/'gate.json').write_text(json.dumps(g,indent=2,sort_keys=True)+'\n');print(json.dumps(g,indent=2))
