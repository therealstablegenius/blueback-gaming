"""Pinned Dec 24 OSM exact source geometry + full same-name class comparison. Reference only."""
import argparse,csv,hashlib,json,math,pathlib,statistics
from collections import Counter,defaultdict
import osmium
from shapely.geometry import LineString, Point, box
from shapely.ops import transform,unary_union
from pack import require,sha,dump,emit
from london_offsets import BOX,FWD,parts,distances,SOURCE_PIN
from atlas119 import quantiles
SOURCE='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf'
KEYS=('name','highway','bridge','tunnel','layer','level','oneway','junction','access','vehicle','motor_vehicle','motorcar','foot','bicycle','area','covered','service','surface','ref','alt_name','old_name')
def normalize(x):return ' '.join(x.casefold().split())
def source_records(pbf):
 require(sha(pbf)==SOURCE_PIN,'pinned OSM source mismatch')
 for w in osmium.FileProcessor(str(pbf)).with_locations():
  if not w.is_way() or not w.tags.get('highway') or not w.tags.get('name'):continue
  if w.tags.get('highway')=='corridor' or w.tags.get('indoor')=='yes':continue
  if len(w.nodes)<2 or not all(n.location.valid() for n in w.nodes):continue
  pos=[(n.lon,n.lat) for n in w.nodes]
  if max(x for x,y in pos)<BOX.bounds[0] or min(x for x,y in pos)>BOX.bounds[2] or max(y for x,y in pos)<BOX.bounds[1] or min(y for x,y in pos)>BOX.bounds[3]:continue
  g=LineString(pos)
  if g.is_empty or g.length<=0 or not g.intersects(BOX) or g.intersection(BOX).length<=0:continue
  yield dict(id=str(w.id),nodes=[n.ref for n in w.nodes],coordinates=pos,tags={k:w.tags[k] for k in KEYS if k in w.tags},timestamp=str(w.timestamp),source_url=f'https://www.openstreetmap.org/way/{w.id}',reference_only=True)
def compare(src,pack,ledger,out,prev):
 rows=list(source_records(src));require(len({x['id'] for x in rows})==len(rows),'source IDs duplicate')
 ids={x['id']:x for x in rows};rels=defaultdict(list);metric={};canonical=defaultdict(set)
 for r in rows:
  g=transform(FWD,LineString(r['coordinates']).intersection(BOX));require(g.length>0,'empty projected overlap')
  metric[r['id']]=g
  t=r['tags']
  if t.get('area')!='yes':rels[(normalize(t['name']),t['highway'])].append(r['id'])
 london=[r for r in csv.DictReader(ledger.open()) if r['atlas_city']=='ldn']
 require(len(london)==976,'canonical London size drift')
 links=[]
 for row in london:
  # Join only actual OSM numeric source aliases, with independently checked name equality.
  keys=set(x.strip() for x in row['all_source_ids'].split('|'))|{row['source_id']}
  for i in sorted(keys&ids.keys()):
   r=ids[i];t=r['tags'];match=normalize(t['name']) in {normalize(row['street']),*(normalize(x) for x in row['source_spellings'].split('|'))}
   if match:canonical[i].add(row['street_key'])
   ref=Point(float(row['longitude']),float(row['latitude'])) if row['longitude'] and row['latitude'] else None
   links.append(dict(street_key=row['street_key'],street=row['street'],source_way=i,name_matches_exact=match,area=t.get('area')=='yes',existing_mapping=row['mapping'],existing_verification=row['verification'],reference_to_clipped_line_m=round(transform(FWD,ref).distance(metric[i]),3) if ref is not None else None,source_url=r['source_url'],source_timestamp=r['timestamp'],reference_only=True))
 previous={r['pack_id']:r for r in csv.DictReader(prev.open())}
 results=[]
 for w in json.loads(pack.read_text())['ways']:
  if w['id'] not in previous:continue
  p=previous[w['id']];require(p['pack_name']==w['name'],'pack changed')
  g=transform(FWD,LineString(w['line']).intersection(BOX))
  require(abs(g.length-float(p['clipped_m']))<.002,'pack geometry changed')
  candidates=sorted(rels[(normalize(w['name']),w['kind'])])
  # same name/class union is a proximity screen, not a unique identity or a level-compatible match
  q=dict(pack_id=w['id'],name=w['name'],kind=w['kind'],clipped_m=round(g.length,3),old_status=p['status'],old_selected=p['unique_candidate_osm_way'],candidates=candidates,priority=any(x in w['name'].casefold() for x in ('bridge','queen street place','king william','lancaster','approach')) or any(ids[i]['tags'].get('bridge','no')!='no' or ids[i]['tags'].get('tunnel','no')!='no' for i in candidates),review_only=True)
  if candidates:
   h=unary_union([metric[i] for i in candidates])
   v=[v for l in parts(g) for v,_ in distances(l,h)]
   if v:q['pack_to_complete_same_name_class_union']=quantiles(v)
  results.append(q)
 require(len(results)==len(previous)==114,'bundle review count')
 flags=[r for r in results if r.get('pack_to_complete_same_name_class_union',{}).get('max_m',0)>8 or not r.get('pack_to_complete_same_name_class_union')]
 union_ok=[r for r in results if r.get('pack_to_complete_same_name_class_union',{}).get('max_m',math.inf)<=8]
 # Keep every named source road and any exact ID join, including area and grade holds.
 files=[emit(out,'london-full-inbox-source-ways.jsonl.gz',rows),emit(out,'london-canonical-exact-source-links.jsonl.gz',links),emit(out,'london-complete-name-class-review.jsonl.gz',results)]
 summary=dict(source=SOURCE,source_sha256=SOURCE_PIN,source_date='2026-12-24',license='ODbL 1.0 © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',bbox=list(BOX.bounds),source_crs='EPSG:4326',metric_crs='EPSG:32630',pack_sha256=sha(pack),ledger_sha256=sha(ledger),prior_comparison_sha256=sha(prev),source_ways=len(rows),source_name_groups=len({normalize(r['tags']['name']) for r in rows}),source_bridge_ways=sum(r['tags'].get('bridge','no')!='no' for r in rows),source_tunnel_ways=sum(r['tags'].get('tunnel','no')!='no' for r in rows),source_area_ways=sum(r['tags'].get('area')=='yes' for r in rows),exact_id_links=len(links),name_matched_id_links=sum(r['name_matches_exact'] for r in links),name_matched_canonical_identities=len({r['street_key'] for r in links if r['name_matches_exact']}),identified_only_exact_names=len({r['street_key'] for r in links if r['name_matches_exact'] and r['existing_mapping']=='Identified only'}),bundle_ways_reviewed=len(results),under_8m_full_union=len(union_ok),held_union_over8_or_missing=len(flags),old_held_now_under8=sum(not r['old_selected'] for r in union_ok),priority_rows=sum(r['priority'] for r in results),priority_held=sum(r['priority'] for r in flags),new_playable=0,runtime_mapped=0,gameplay_verified=0,files=files,scope='Full named outdoor highway source-way intersection scan of retained comparison box, excluding indoor corridors, including policy-held/area features. Exact ID and exact name links for existing ledger only. 5m or finer sampled same-name/class proximity; no unique match resolution, level/turn/access/speed or collision verification. No runtime modification.')
 (out/'london120-summary.json').write_text(dump(summary)+'\n');print(dump(summary),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for x in ('pbf','pack','ledger','out','prior'):p.add_argument(x,type=pathlib.Path)
 a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True);compare(a.pbf,a.pack,a.ledger,a.out,a.prior)
