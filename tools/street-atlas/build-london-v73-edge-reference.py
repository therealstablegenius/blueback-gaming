#!/usr/bin/env python3
"""Source-node edge and restriction reference; NEVER a runtime routing graph."""
import collections,hashlib,json,math,sys
from pathlib import Path
import osmium
pbf,prior,junction_file,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
gate=json.loads((prior/'gate.json').read_text()); assert sha(pbf)==gate['source_sha256']
reference={w['source_id']:w for w in map(json.loads,(prior/'ways.jsonl').open())}
junction=json.loads(junction_file.read_text()); assert junction['summary']['source_sha256']==gate['source_sha256']
assert junction['summary']['reference_sha256']==sha(prior/'ways.jsonl')
way_nodes={};restrictions=[];needed=set()
class WaysAndRelations(osmium.SimpleHandler):
    def way(self,w):
        if w.id not in reference:return
        old=reference[w.id];assert w.tags.get('name')==old['tags']['name'] and str(w.timestamp)==old['source_way_timestamp']
        ns=tuple(n.ref for n in w.nodes);way_nodes[w.id]=ns;needed.update(ns)
    def relation(self,r):
        if r.tags.get('type')!='restriction':return
        members=[{'type':m.type,'ref':m.ref,'role':m.role} for m in r.members]
        if not any(m['type']=='w' and m['ref'] in reference for m in members):return
        tags={t.k:t.v for t in r.tags if t.k=='type' or t.k=='except' or t.k.startswith('restriction')}
        restrictions.append(dict(relation_id=r.id,source_url=f'https://www.openstreetmap.org/relation/{r.id}',source_timestamp=str(r.timestamp),tags=tags,members=members))
WaysAndRelations().apply_file(str(pbf));assert set(way_nodes)==set(reference)
loc={}
class Nodes(osmium.SimpleHandler):
    def node(self,n):
        if n.id in needed and n.location.valid():loc[n.id]=[n.location.lon,n.location.lat]
Nodes().apply_file(str(pbf));assert needed==set(loc)
def inside(p,b):return b[0]<=p[0]<=b[2] and b[1]<=p[1]<=b[3]
def metres(a,b):
    x,y=map(math.radians,a);u,v=map(math.radians,b)
    h=math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2
    return 12742017.6*math.asin(min(1,math.sqrt(h)))
def direction(tags):
    raw=tags.get('oneway')
    if any(k.endswith(':conditional') and k.startswith('oneway') for k in tags):return 'conditional-held'
    if raw in ('yes','1','true'):return 'explicit-forward'
    if raw=='-1':return 'explicit-reverse'
    if raw in ('no','0','false'):return 'explicit-bidirectional'
    if raw is not None:return 'other-tag-held'
    if tags.get('junction') in ('roundabout','circular'):return 'junction-tag-only-held'
    return 'untagged-held'
def intersects(a,b,box):
    lo,hi=0.,1.;dx=b[0]-a[0];dy=b[1]-a[1]
    for p,q in ((-dx,a[0]-box[0]),(dx,box[2]-a[0]),(-dy,a[1]-box[1]),(dy,box[3]-a[1])):
        if p==0:
            if q<0:return False
        elif p<0:lo=max(lo,q/p)
        else:hi=min(hi,q/p)
        if lo>=hi:return False
    return True
edge_file=out/'edges.jsonl';node_ids=set();used_ways=set();offline_ways=set();edge_counts=collections.Counter();direction_counts=collections.Counter();lengths=collections.Counter();boundary=collections.Counter();adj=collections.defaultdict(set);offline_adj=collections.defaultdict(set);structures=collections.Counter()
with edge_file.open('w') as f:
    for wid,ids in sorted(way_nodes.items()):
        tags=reference[wid]['tags'];d=direction(tags)
        structure=(tags.get('layer','0'),tags.get('bridge','no'),tags.get('tunnel','no'),tags.get('covered','no'))!=('0','no','no','no')
        for k,(a,b) in enumerate(zip(ids,ids[1:])):
            pa,pb=loc[a],loc[b]
            if a==b or pa==pb:continue
            qi=inside(pa,gate['query_box']) and inside(pb,gate['query_box'])
            oi=inside(pa,gate['offline_box']) and inside(pb,gate['offline_box'])
            if not qi:
                if intersects(pa,pb,gate['query_box']):boundary['query_crossing_held']+=1
                continue
            if not oi and intersects(pa,pb,gate['offline_box']):boundary['offline_crossing_held']+=1
            m=metres(pa,pb)
            row={'way_id':wid,'source_segment_index':k,'from_node':a,'to_node':b,'offline':oi,'direction_evidence':d,'structure_tagged':structure,'length_m':round(m,6)}
            f.write(json.dumps(row,separators=(',',':'))+'\n')
            node_ids.update((a,b));used_ways.add(wid);adj[a].add(b);adj[b].add(a);edge_counts['query']+=1;lengths['query']+=m;direction_counts[d]+=1
            if structure:structures['query']+=1
            if oi:
                offline_ways.add(wid);offline_adj[a].add(b);offline_adj[b].add(a);edge_counts['offline']+=1;lengths['offline']+=m
                if structure:structures['offline']+=1
with (out/'nodes.jsonl').open('w') as f:
    for n in sorted(node_ids):f.write(json.dumps({'node_id':n,'coordinates':loc[n]},separators=(',',':'))+'\n')
with (out/'ways.jsonl').open('w') as f:
    for w in sorted(used_ways):
        r=reference[w];f.write(json.dumps({k:r[k] for k in ('source_id','source_url','source_way_timestamp','source_way_version','normalized_name','source_identity_keys','tags')},separators=(',',':'))+'\n')
with (out/'restrictions.jsonl').open('w') as f:
    for r in sorted(restrictions,key=lambda r:r['relation_id']):
        # Independent from legal-routing interpretation: keep ordered actual member roles.
        r['all_way_members_in_reference']=all(m['ref'] in reference for m in r['members'] if m['type']=='w')
        r['all_way_members_have_query_segments']=all(m['ref'] in used_ways for m in r['members'] if m['type']=='w')
        r['via_nodes_in_query_graph']=all(m['ref'] in node_ids for m in r['members'] if m['type']=='n' and m['role']=='via')
        r['review_only']=True
        f.write(json.dumps(r,separators=(',',':'))+'\n')
def components(graph):
    seen=set();sizes=[]
    for n in graph:
        if n in seen:continue
        q=[n];seen.add(n);size=0
        while q:
            u=q.pop();size+=1
            for v in graph[u]:
                if v not in seen:q.append(v);seen.add(v)
        sizes.append(size)
    return {'components':len(sizes),'largest_node_count':max(sizes,default=0),'nodes':len(seen)}
matched_junctions={r['node_id'] for r in junction['junctions'] if r['node_id'] in node_ids}
g=dict(source_date=gate['source_date'],source=gate['source'],source_sha256=sha(pbf),terms=gate['terms'],license=gate['license'],reference_sha256=sha(prior/'ways.jsonl'),junction_sha256=sha(junction_file),query_box=gate['query_box'],offline_box=gate['offline_box'],reference_ways=len(reference),query_edge_ways=len(used_ways),offline_edge_ways=len(offline_ways),edges=dict(edge_counts),nodes=len(node_ids),source_length_km={k:round(v/1000,6) for k,v in lengths.items()},source_tagged_structure_edges=dict(structures),direction_evidence=dict(direction_counts),boundary_held=dict(boundary),query_components=components(adj),offline_components=components(offline_adj),source_restriction_relations=len(restrictions),all_relation_way_members_in_reference=sum(r['all_way_members_in_reference'] for r in restrictions),all_relation_way_members_query_segments=sum(r['all_way_members_have_query_segments'] for r in restrictions),via_nodes_in_query_graph=sum(r['via_nodes_in_query_graph'] for r in restrictions),v72_source_junction_nodes=len(matched_junctions),v72_name_change_nodes=sum(r['node_id'] in matched_junctions and r['name_change'] for r in junction['junctions']),v72_structure_name_changes=sum(r['node_id'] in matched_junctions and r['name_change'] and r['structure'] for r in junction['junctions']),v72_mixed_tagged_grade_nodes=sum(r['node_id'] in matched_junctions and not r['same_tagged_grade'] for r in junction['junctions']),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,status='source topology reference only',limitations='Only consecutive exact source-node pairs wholly inside box; crossing edges held, no artificial node or snap. Structural tags not proven grade or elevation. Relations may refer to ways outside graph; no turn enforcement, access, direction inference, navigation or safe spawn. Components are undirected source adjacency, not routing connectivity; shared nodes can have mixed tagged grades. Outer London candidates retain zero playable credit.')
g['file_sha256']={n:sha(out/n) for n in ('edges.jsonl','nodes.jsonl','ways.jsonl','restrictions.jsonl')}
(out/'gate.json').write_text(json.dumps(g,indent=2,sort_keys=True)+'\n');print(json.dumps(g,indent=2,sort_keys=True))
