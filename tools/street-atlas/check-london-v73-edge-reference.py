#!/usr/bin/env python3
"""Independent exhaustive replay against pinned source; not turn or navigation certification."""
import collections,hashlib,json,sys,math
from pathlib import Path
import osmium
pbf,prior,pack=map(Path,sys.argv[1:])
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def lines(n):return list(map(json.loads,(pack/n).open()))
g=json.loads((pack/'gate.json').read_text());assert sha(pbf)==g['source_sha256'];assert sha(prior/'ways.jsonl')==g['reference_sha256']
for n,h in g['file_sha256'].items():assert sha(pack/n)==h
expected_ways={r['source_id']:r for r in map(json.loads,(prior/'ways.jsonl').open())}
ways={r['source_id']:r for r in lines('ways.jsonl')};nodes={r['node_id']:r['coordinates'] for r in lines('nodes.jsonl')}
edges={(r['way_id'],r['source_segment_index']):r for r in lines('edges.jsonl')}
assert len(edges)==g['edges']['query'] and len(nodes)==g['nodes'] and len(ways)==g['query_edge_ways']
relations={r['relation_id']:r for r in lines('restrictions.jsonl')};assert len(relations)==g['source_restriction_relations']
sequences={};wanted=set();seen_rel=set()
class Source(osmium.SimpleHandler):
    def way(self,w):
        if w.id not in expected_ways:return
        ids=tuple(n.ref for n in w.nodes);sequences[w.id]=ids;wanted.update(ids)
        if w.id in ways:
            for k,v in ways[w.id]['tags'].items():assert w.tags.get(k)==v,(w.id,k)
    def relation(self,r):
        if r.tags.get('type')!='restriction' or not any(m.type=='w' and m.ref in expected_ways for m in r.members):return
        row=relations[r.id];seen_rel.add(r.id)
        assert row['members']==[dict(type=m.type,ref=m.ref,role=m.role) for m in r.members]
        assert all(r.tags.get(k)==v for k,v in row['tags'].items())
        assert row['review_only'] is True
Source().apply_file(str(pbf));assert set(sequences)==set(expected_ways) and seen_rel==set(relations)
actual={}
class Nodes(osmium.SimpleHandler):
    def node(self,n):
        if n.id in wanted and n.location.valid():actual[n.id]=[n.location.lon,n.location.lat]
Nodes().apply_file(str(pbf));assert wanted==set(actual)
for n,p in nodes.items():assert p==actual[n]
q=g['query_box'];o=g['offline_box']
def within(p,b):return b[0]<=p[0]<=b[2] and b[1]<=p[1]<=b[3]
checked=set();counts=collections.Counter();dirs=collections.Counter();lengths=collections.Counter();node_ref=set()
for w,seq in sequences.items():
    t=expected_ways[w]['tags']
    for i,(a,b) in enumerate(zip(seq,seq[1:])):
        p,s=actual[a],actual[b]
        if a==b or p==s or not (within(p,q) and within(s,q)):continue
        k=w,i;row=edges[k];checked.add(k);assert (row['from_node'],row['to_node'])==(a,b)
        node_ref.update((a,b));assert row['offline']==(within(p,o) and within(s,o))
        # No inferred one-way or permission; every positive direction claim must match an explicit source tag.
        direction=row['direction_evidence']; dirs[direction]+=1
        if direction=='explicit-forward':assert t['oneway'] in ('yes','1','true')
        elif direction=='explicit-reverse':assert t['oneway']=='-1'
        elif direction=='explicit-bidirectional':assert t['oneway'] in ('no','0','false')
        else:assert direction.endswith('held')
        assert row['structure_tagged']==any(t.get(k,default)!=default for k,default in [('layer','0'),('bridge','no'),('tunnel','no'),('covered','no')])
        # Independent haversine over raw source coordinates (avoid a straight projected approximation).
        x,y=map(math.radians,p);u,v=map(math.radians,s);h=math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2
        m=2*6371008.8*math.asin(min(1,math.sqrt(h)));assert abs(m-row['length_m'])<.0000011
        counts['query']+=1;lengths['query']+=m
        if row['offline']:counts['offline']+=1;lengths['offline']+=m
assert checked==set(edges) and node_ref==set(nodes)
assert dict(counts)==g['edges'] and dict(dirs)==g['direction_evidence']
assert all(abs(lengths[k]/1000-g['source_length_km'][k])<.000001 for k in lengths)
for r in relations.values():
    assert r['all_way_members_in_reference']==all(m['ref'] in expected_ways for m in r['members'] if m['type']=='w')
    assert r['all_way_members_have_query_segments']==all(m['ref'] in ways for m in r['members'] if m['type']=='w')
    assert r['via_nodes_in_query_graph']==all(m['ref'] in nodes for m in r['members'] if m['type']=='n' and m['role']=='via')
assert g['new_playable_identities']==g['runtime_mapped']==g['gameplay_verified']==0
v=dict(passed=True,exact_source_segments=len(checked),exact_source_nodes=len(node_ref),exact_restriction_relations=len(seen_rel),offline_segments=counts['offline'],explicit_direction_segments=sum(n for k,n in dirs.items() if k.startswith('explicit-')),length_km={k:round(v/1000,6) for k,v in lengths.items()},new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
(pack/'validation.json').write_text(json.dumps(v,indent=2,sort_keys=True)+'\n');print(v)
