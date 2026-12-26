#!/usr/bin/env python3
"""Check v72 source graph against v71 accepted geometry and v60 structure evidence."""
import collections,hashlib,json,sys
from pathlib import Path
root,graph,old,out=map(Path,sys.argv[1:])
d=json.loads(graph.read_text());s=d['summary'];rows=d['junctions']
g=json.loads((root/'gate.json').read_text())
assert s['source_sha256']==g['source_sha256']
assert s['reference_sha256']==hashlib.file_digest((root/'ways.jsonl').open('rb'),'sha256').hexdigest()
ways={w['source_id']:w for w in map(json.loads,(root/'ways.jsonl').open())}
assert len(ways)==s['way_count']
# Every shared source node in the query must also be a vertex of each clipped way.
keys=set();by_way=collections.defaultdict(set);prior={x['osm_node_id']:x for x in json.loads(old.read_text())['junctions']}
for i,w in ways.items():
    by_way[i].update(tuple(p) for line in w['query_geometry'] for p in line)
def contains(p,b):return b[0]<=p[0]<=b[2] and b[1]<=p[1]<=b[3]
for r in rows:
    n=r['node_id'];p=tuple(r['coordinates']);ids=r['way_ids']
    assert n not in keys and len(set(ids))==len(ids)>=2 and set(r['endpoint_way_ids'])<=set(ids)
    keys.add(n)
    assert contains(p,g['query_box']) and r['offline']==contains(p,g['offline_box'])
    assert all(p in by_way[i] for i in ids),(n,p,ids)
    assert r['normalized_names']==sorted({ways[i]['normalized_name'] for i in ids})
    assert r['name_change']==(len(r['normalized_names'])>1)
    if n in prior:
        assert list(p)==prior[n]['coordinates'],n
        assert set(prior[n]['ways'])&set(ids),n
assert len(keys)==s['shared_nodes']
for name,predicate in [('offline_nodes',lambda x:x['offline']),('name_change_nodes',lambda x:x['name_change']),('offline_name_change_nodes',lambda x:x['offline'] and x['name_change']),('structure_nodes',lambda x:x['structure']),('structure_name_change_nodes',lambda x:x['structure'] and x['name_change']),('offline_structure_name_change_nodes',lambda x:x['offline'] and x['structure'] and x['name_change']),('mixed_grade_nodes',lambda x:not x['same_tagged_grade'])]:
    assert sum(predicate(r) for r in rows)==s[name]
v=dict(passed=True,exact_source_geometry_vertex_associations=sum(len(r['way_ids']) for r in rows),prior_v60_structure_nodes_reconciled=len(keys&set(prior)),prior_v60_structure_nodes=len(prior),summary=s,graph_sha256=hashlib.file_digest(graph.open('rb'),'sha256').hexdigest())
out.write_text(json.dumps(v,indent=2)+'\n');print(v)
