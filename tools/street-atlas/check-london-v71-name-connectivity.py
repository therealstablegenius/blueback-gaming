#!/usr/bin/env python3
"""Verify same-name extra source way associations using exact shared OSM endpoint nodes.
Reference only: no route, access, grade certification or identity promotion."""
import json,sys,collections,hashlib
from pathlib import Path
import osmium
pbf,root,out=map(Path,sys.argv[1:]);g=json.loads((root/'gate.json').read_text());assert hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest()==g['source_sha256']
ways={w['source_id']:w for w in map(json.loads,(root/'ways.jsonl').open())};rows=json.loads((root/'existing-identities.json').read_text())
target={i for r in rows for i in r['source_ids_qualified']+r['additional_same_normalized_name_way_ids']}
nodes={}
class H(osmium.SimpleHandler):
 def way(self,w):
  if w.id in target:nodes[w.id]=tuple(n.ref for n in w.nodes)
H().apply_file(str(pbf));assert set(nodes)==target
def grade(i):
 t=ways[i]['tags'];return t.get('layer','0'),t.get('bridge','no'),t.get('tunnel','no'),t.get('covered','no')
def highway_family(i):
 h=ways[i]['tags']['highway']
 return 'walking' if h in ('footway','pedestrian','path','steps','cycleway') else 'vehicle'
records=[];counts=collections.Counter()
for r in rows:
 for i in r['additional_same_normalized_name_way_ids']:
  connected=[]
  for j in r['source_ids_qualified']:
   if ways[i]['normalized_name']!=ways[j]['normalized_name']:continue
   shared=(set(nodes[i])&{nodes[j][0],nodes[j][-1]}) | (set(nodes[j])&{nodes[i][0],nodes[i][-1]})
   if not shared:continue
   # Node membership and tagged level comparison are evidence, not verification of a legal turn.
   connected.append(dict(historical_way_id=j,shared_node_ids=sorted(shared),same_tagged_grade=grade(i)==grade(j),same_highway_family=highway_family(i)==highway_family(j)))
  supported=any(x['same_tagged_grade'] and x['same_highway_family'] for x in connected)
  status='same-name shared source endpoint and compatible tags; reference association' if supported else 'review only; no compatible historical endpoint evidence'
  records.append(dict(street_key=r['street_key'],additional_way_id=i,source_url=ways[i]['source_url'],offline_overlap=bool(ways[i]['offline_geometry']),status=status,links=connected))
  counts[status]+=1
# Ensure a compatible shared endpoint is actually inside the approved query box.
wanted={n for r in records for l in r['links'] if l['same_tagged_grade'] and l['same_highway_family'] for n in l['shared_node_ids']}
locations={}
class N(osmium.SimpleHandler):
 def node(self,n):
  if n.id in wanted and n.location.valid():locations[n.id]=(n.location.lon,n.location.lat)
N().apply_file(str(pbf));assert set(locations)==wanted
b=g['query_box'];counts=collections.Counter()
for r in records:
 for l in r['links']:
  l['shared_compatible_nodes_in_query']=[n for n in l['shared_node_ids'] if n in locations and b[0]<=locations[n][0]<=b[2] and b[1]<=locations[n][1]<=b[3] and l['same_tagged_grade'] and l['same_highway_family']]
 supported=any(l['shared_compatible_nodes_in_query'] for l in r['links'])
 r['status']='same-name shared source endpoint in query and compatible tags; reference association' if supported else 'review only; no compatible historical endpoint evidence in query'
 counts[r['status']]+=1
summary={'source_sha256':g['source_sha256'],'distinct_extra_ways':len({x['additional_way_id'] for x in records}),'associations':len(records),'status_counts':dict(counts),'supported_distinct_ways':len({x['additional_way_id'] for x in records if x['status'].startswith('same-name')}),'supported_existing_identities':len({x['street_key'] for x in records if x['status'].startswith('same-name')}),'supported_offline_ways':len({x['additional_way_id'] for x in records if x['status'].startswith('same-name') and x['offline_overlap']}),'runtime_mapped_new':0,'gameplay_verified_new':0,'new_playable_identities':0,'limitations':'Exact shared OSM node, normalized name and compatible tagged family/grade; source topology only, not independent access, elevations, turns, collision or routing. No automatic identity merges.'}
out.write_text(json.dumps({'summary':summary,'records':records},indent=2)+'\n');print(summary)
