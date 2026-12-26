#!/usr/bin/env python3
"""Exact source-node junction evidence for all accepted v71 London reference ways.
Separate source connectivity from legal turns, grade, runtime and gameplay.
"""
import collections,hashlib,json,sys
from pathlib import Path
import osmium

pbf,root,out=map(Path,sys.argv[1:])
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
g=json.loads((root/'gate.json').read_text())
assert sha(pbf)==g['source_sha256']
ways={w['source_id']:w for w in map(json.loads,(root/'ways.jsonl').open())}
nodes_by_way={}
class Ways(osmium.SimpleHandler):
    def way(self,w):
        if w.id not in ways:return
        assert w.tags.get('name')==ways[w.id]['tags']['name']
        nodes_by_way[w.id]=tuple(n.ref for n in w.nodes)
Ways().apply_file(str(pbf));assert set(nodes_by_way)==set(ways)
members=collections.defaultdict(set)
for i,nn in nodes_by_way.items():
    for n in nn:members[n].add(i)
wanted={n for n,ids in members.items() if len(ids)>1}
loc={}
class Nodes(osmium.SimpleHandler):
    def node(self,n):
        if n.id in wanted and n.location.valid():loc[n.id]=(n.location.lon,n.location.lat)
Nodes().apply_file(str(pbf));assert set(loc)==wanted
def inside(p,b):return b[0]<=p[0]<=b[2] and b[1]<=p[1]<=b[3]
def grade(i):
    t=ways[i]['tags'];return (t.get('layer','0'),t.get('bridge','no'),t.get('tunnel','no'),t.get('covered','no'))
def structured(i):return grade(i)!=('0','no','no','no')
def family(i):
    return 'walking-or-cycling' if ways[i]['tags']['highway'] in ('footway','pedestrian','path','steps','cycleway') else 'vehicle-class-unverified'
records=[]
for n,p in sorted(loc.items()):
    if not inside(p,g['query_box']):continue
    ids=sorted(members[n]);names=sorted({ways[i]['normalized_name'] for i in ids})
    end=[i for i in ids if n in (nodes_by_way[i][0],nodes_by_way[i][-1])]
    # Shared OSM nodes are actual source topology; do not silently merge grade differences.
    records.append(dict(node_id=n,source_url=f'https://www.openstreetmap.org/node/{n}',coordinates=list(p),offline=inside(p,g['offline_box']),way_ids=ids,endpoint_way_ids=end,normalized_names=names,name_change=len(names)>1,structure=any(structured(i) for i in ids),same_tagged_grade=len({grade(i) for i in ids})==1,same_highway_family=len({family(i) for i in ids})==1))
summary=dict(source_sha256=sha(pbf),reference_sha256=sha(root/'ways.jsonl'),source_date='2026-12-24',query_box=g['query_box'],offline_box=g['offline_box'],way_count=len(ways),shared_nodes=len(records),offline_nodes=sum(x['offline'] for x in records),name_change_nodes=sum(x['name_change'] for x in records),offline_name_change_nodes=sum(x['offline'] and x['name_change'] for x in records),structure_nodes=sum(x['structure'] for x in records),structure_name_change_nodes=sum(x['structure'] and x['name_change'] for x in records),offline_structure_name_change_nodes=sum(x['offline'] and x['structure'] and x['name_change'] for x in records),mixed_grade_nodes=sum(not x['same_tagged_grade'] for x in records),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,license='ODbL 1.0; © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',limitations='Exact shared OSM node IDs within existing boxes; not a connected turn graph or certification of road access, direction, elevations, clearance or game collision/route.')
assert len({r['node_id'] for r in records})==len(records)
for r in records:
    assert all(r['node_id'] in nodes_by_way[i] for i in r['way_ids'])
    assert r['name_change']==(len(r['normalized_names'])>1)
out.write_text(json.dumps(dict(summary=summary,junctions=records),separators=(',',':'))+'\n')
print(summary)
