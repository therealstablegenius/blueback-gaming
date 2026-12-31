#!/usr/bin/env python3
"""Attach dated in-box evidence to identified-only London streets; audit residual source ways.
No runtime geometry, access or new street identity is inferred from this crosswalk.
"""
import collections,csv,gzip,hashlib,json,math,re,statistics,sys,zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[2]; atlas=root/'docs/street-atlas'; archive=Path(sys.argv[1]); output=Path(sys.argv[2]); output.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
rows={r['street_key']:r for r in csv.DictReader((atlas/'ldn.csv').open())}
assert len(rows)==976
z=zipfile.ZipFile(archive); gate=json.loads(z.read('data/gate.json')); blob=z.read('data/existing-play-box-reference.geojsonl.gz'); cross=z.read('data/existing-identity-reference-crosswalk.csv')
assert sha(cross)=='cfd6ffe6fdf2ccfdc10c8141684b040fb976e8d661beeaa3e93360ccbb63e00d'
features=[json.loads(l) for l in gzip.decompress(blob).splitlines()]; assert len(features)==3034
csvrows=list(csv.DictReader(cross.decode().splitlines())); canonical_by_way={}
for r in csvrows:
 for i in map(int,r['source_ids'].split(' | ')):
  assert i not in canonical_by_way;canonical_by_way[i]=r['street_key']
bykey=collections.defaultdict(list); ids=set(); box=(-.1295,51.499,-.073,51.514); live_box=tuple(gate['existingPlayBox']);assert live_box==(-.13,51.4985,-.0725,51.5145)
from osgeo import ogr
clip=ogr.CreateGeometryFromWkt(f'POLYGON (({box[0]} {box[1]}, {box[2]} {box[1]}, {box[2]} {box[3]}, {box[0]} {box[3]}, {box[0]} {box[1]}))')
def parts(g):
 if not g or g.IsEmpty(): return []
 if g.GetGeometryName()=='LINESTRING':
  pts=[list(p)[:2] for p in g.GetPoints()]
  return [pts] if len(set(map(tuple,pts)))>1 else []
 return [p for j in range(g.GetGeometryCount()) for p in parts(g.GetGeometryRef(j))] if g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION') else []
def offline(f):
 return parts(ogr.CreateGeometryFromJson(json.dumps(f['geometry'])).Intersection(clip))
for f in features:
 p=f['properties'];i=int(p['osm_way_id']);assert i not in ids; ids.add(i)
 k=canonical_by_way[i];assert k in rows and (p['existing_street_keys']==[k] or not p['existing_street_keys'] and k in ('ldn-dibdin_row','ldn-st_margaret_st','ldn-st_mary_axe'))
 assert p['source_date']=='2026-12-24' and p['source_url']==f'https://www.openstreetmap.org/way/{i}'
 assert f['geometry']['type']=='MultiLineString' and all(len(set(map(tuple,a)))>1 for a in f['geometry']['coordinates'])
 assert all(live_box[0]-1e-9<=x<=live_box[2]+1e-9 and live_box[1]-1e-9<=y<=live_box[3]+1e-9 for a in f['geometry']['coordinates'] for x,y in a)
 bykey[k].append(f)
assert len(bykey)==596
csvrows=list(csv.DictReader(cross.decode().splitlines()));assert {r['street_key'] for r in csvrows}==set(bykey)
for r in csvrows:
 assert set(map(int,r['source_ids'].split(' | ')))=={int(f['properties']['osm_way_id']) for f in bykey[r['street_key']]}
code=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text(); crossings=(root/'axiom0-casino/floor/london-crossings.js').read_text(); used={int(i) for i in re.findall(r'^\s*\[(\d+),"',code+'\n'+crossings,re.M)}
# Replay pre-correction screening even when the new exact approach is present.
used.discard(11523986)
review=set()
for p in (atlas/'sources').glob('london-v*-road-review*.json'):
 for w in json.loads(p.read_text())['ways']:review.add(int(w['source_id']))
backfills=[]; residual=[]; byflag=collections.Counter()
for k,fs in sorted(bykey.items()):
 if rows[k]['mapping']=='Identified only':
  assert not any(int(f['properties']['osm_way_id']) in used for f in fs)
  offline_ways=[]
  for f in fs:
   pts=offline(f);assert all(box[0]-1e-9<=x<=box[2]+1e-9 and box[1]-1e-9<=y<=box[3]+1e-9 for part in pts for x,y in part)
   offline_ways.append(dict(source_id=int(f['properties']['osm_way_id']),geometry={'type':'MultiLineString','coordinates':pts} if pts else None))
  backfills.append(dict(street_key=k,street=rows[k]['street'],municipality=rows[k]['municipality'],game_spaces=rows[k]['game_spaces'],mapping='identified; source geometry reference only',verification='gameplay unverified',offline_overlap=any(w['geometry'] for w in offline_ways),ways=fs,offline_ways=offline_ways))
 for f in fs:
  p=f['properties'];i=int(p['osm_way_id'])
  if i in used|review:continue
  flags=p['review_flags']; byflag['|'.join(flags) or 'existing OS geometry; no duplicate runtime way']+=1
  residual.append(dict(street_key=k,source_id=i,name=p['name'],source_url=p['source_url'],source_way_timestamp=p['source_way_timestamp'],source_way_version=p['source_way_version'],highway=p['highway'],review_flags=flags,status='held, no runtime change' if flags else 'exact short surface approach candidate; prior OS alignment and source node confirmed' if i==11523986 else 'already mapped by same-name OS reference; compare, do not add duplicate'))
assert len(backfills)==72 and len(residual)==147
os=[json.loads(l.strip().removesuffix(',')) for l in code.splitlines() if re.match(r'^\s*\["os:',l) and 'WHITE\'S GROUNDS' in l]
assert len(os)==3
segs=[(a,b,w[0]) for w in os for a,b in zip(w[2],w[2][1:])]
def dist(p,a,b):
 x,y=(a[0]-p[0])*69200,(a[1]-p[1])*111132;u,v=(b[0]-p[0])*69200,(b[1]-p[1])*111132;dx,dy=u-x,v-y;q=dx*dx+dy*dy;t=max(0,min(1,-(x*dx+y*dy)/q)) if q else 0;return math.hypot(x+t*dx,y+t*dy)
comparison=[]
for f in bykey['ldn-whites_grounds']:
 p=f['properties'];i=int(p['osm_way_id'])
 if i not in (11523986,140081171):continue
 assert i in map(int,[x for x in rows['ldn-whites_grounds']['all_source_ids'].split(' | ') if x.isdigit()]) and not p['review_flags']
 for line in f['geometry']['coordinates']:
  for a,b in zip(line,line[1:]):
   if math.hypot((a[0]-b[0])*69200,(a[1]-b[1])*111132)<1:continue
   for t in (.1,.3,.5,.7,.9):
    q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];d,oid=min((dist(q,x,y),oid) for x,y,oid in segs);comparison.append(dict(osm_way_id=i,coordinates=q,offset_m=round(d,5),os_link_id=oid))
assert len(comparison)==70 and max(x['offset_m'] for x in comparison)<5
vals=[x['offset_m'] for x in comparison]
summary=dict(version=62,source_archive=archive.name,source_archive_sha256=sha(archive.read_bytes()),source_chunk_sha256=sha(blob),crosswalk_sha256=sha(cross),source_extract='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_extract_date='2026-12-24',source_terms='https://www.openstreetmap.org/copyright',source_attribution='© OpenStreetMap contributors; ODbL 1.0',source_crs='EPSG:4326 longitude, latitude',live_query_box=live_box,offline_play_box=box,offline_overlap_backfill_identities=sum(b['offline_overlap'] for b in backfills),offline_overlap_backfill_ways=sum(w['geometry'] is not None for b in backfills for w in b['offline_ways']),reviewed='2026-12-26 CST',source_ways=len(features),matched_existing_identities=len(bykey),id_only_reference_backfills=len(backfills),reference_backfill_ways=sum(len(b['ways']) for b in backfills),residual_ways=len(residual),residual_by_flag=byflag,verified_new_identities=0,new_runtime_geometry=0,white_grounds_candidate_source_way=11523986,white_grounds_comparison=dict(os_source='https://api.os.uk/downloads/v1/products/OpenRoads/downloads',os_vintage='October 2026; previously bundled OS TQ RoadLink geometry',os_attribution='Contains Ordnance Survey data © Crown copyright and database right 2026',os_terms='https://www.ordnancesurvey.co.uk/customer-services/terms-and-conditions/os-opendata-licence',name='White\'s Grounds',osm_source_name='Whites Grounds',samples=len(vals),median_offset_m=round(statistics.median(vals),5),max_offset_m=max(vals),checkpoints=comparison,limitations='Centerline correspondence only, not surveyed lane/access/grade data. OSM covered way 1379326093 remains held.'),limitations='Reference geometry is not a new runtime mapping. Boundary/structure/access/alias flags preserved; no new identity, no change in playable region.')
(output/'london-v62-reference-backfill.json').write_text(json.dumps(dict(summary=summary,backfills=backfills,residual=residual),indent=2)+'\n')
print({k:summary[k] for k in ('source_ways','matched_existing_identities','id_only_reference_backfills','reference_backfill_ways','offline_overlap_backfill_identities','offline_overlap_backfill_ways','residual_ways','residual_by_flag')});print('OSM versus OS',len(vals),statistics.median(vals),max(vals))
