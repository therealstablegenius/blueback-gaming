#!/usr/bin/env python3
"""Reproduce raw OSM node-tag and highway-incidence checks for selected terminal ways."""
import json,sys,osmium
from pathlib import Path
pbf,manifest,output=map(Path,sys.argv[1:])
m=json.loads(manifest.read_text());nodes={n for w in m['ways'] for n in w['nodes']};wanted={w['source_id'] for w in m['ways']};way_ids=set(wanted)
for w in m['ways']:
 for j in w['joins']:way_ids.update(j['all_highway_way_ids'])
raw_nodes={};raw_ways={};incidence={n:set() for n in nodes}
class H(osmium.SimpleHandler):
 def node(self,n):
  if n.id in nodes:raw_nodes[n.id]=dict(n.tags)
 def way(self,w):
  if not w.tags.get('highway'):return
  refs=[n.ref for n in w.nodes]
  if w.id in way_ids:raw_ways[w.id]={'tags':dict(w.tags),'nodes':refs}
  for n in set(refs)&nodes:incidence[n].add(w.id)
H().apply_file(str(pbf))
assert set(raw_nodes)==nodes
for w in m['ways']:
 assert raw_ways[w['source_id']]['nodes']==w['nodes'] and raw_ways[w['source_id']]['tags']==w['tags']
 for j in w['joins']:assert sorted(incidence[j['node']])==j['all_highway_way_ids']
 for j in w['joins']:
  if len(j['all_highway_way_ids'])==1:assert not raw_nodes[j['node']],(j['node'],raw_nodes[j['node']])
output.write_text(json.dumps({'status':'source endpoint incidence and node tags verified; no legal access or traffic control certification','nodes':raw_nodes,'ways':raw_ways,'incidence':{n:sorted(ids) for n,ids in incidence.items()}},indent=2)+'\n')
