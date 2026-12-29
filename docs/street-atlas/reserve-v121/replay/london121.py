"""London exact source-node junctions and bridge/tunnel approaches; no runtime routing.
Accept outdoor named and unnamed line highways in retained comparison box, not areas,
retain restrictions as data-only including unresolved via members. Only exact shared OSM
node IDs count as source incidence, never coordinate proximity.
"""
import argparse, json, pathlib, math
from collections import defaultdict, Counter
from itertools import combinations
import osmium
from shapely.geometry import LineString
from pack import require,sha,dump,emit,feature_rows
from london_offsets import BOX,SOURCE_PIN
from london120 import KEYS,SOURCE,normalize
LON0,LAT0,LON1,LAT1=BOX.bounds
def in_box(x,y):return LON0<=x<=LON1 and LAT0<=y<=LAT1
def is_structure(t):return any(t.get(k,'no') not in ('no','') for k in ('bridge','tunnel'))
def bounds_positive(coords):
    if len(coords)<2:return False
    xs,ys=zip(*coords)
    if max(xs)<LON0 or min(xs)>LON1 or max(ys)<LAT0 or min(ys)>LAT1:return False
    return LineString(coords).intersection(BOX).length>0
def records(p):
    for w in osmium.FileProcessor(str(p)).with_locations():
        if not w.is_way():continue
        tags=w.tags;h=tags.get('highway')
        if not h or h=='corridor' or tags.get('indoor')=='yes' or tags.get('area')=='yes':continue
        if len(w.nodes)<2 or not all(n.location.valid() for n in w.nodes):continue
        coords=[(n.lon,n.lat) for n in w.nodes]
        if not bounds_positive(coords):continue
        yield dict(id=str(w.id),nodes=[n.ref for n in w.nodes],coordinates=coords,
                   tags={k:tags[k] for k in KEYS if k in tags},timestamp=str(w.timestamp),
                   source_url=f'https://www.openstreetmap.org/way/{w.id}',reference_only=True)
def topology(ways):
    # Coordinate equality is checked for each source ID; equal coordinates alone do not join.
    coords={};inc=defaultdict(list)
    for i,r in ways.items():
        for j,(nid,xy) in enumerate(zip(r['nodes'],r['coordinates'])):
            xy=tuple(xy)
            if not in_box(*xy):continue
            require(nid not in coords or coords[nid]==xy,'conflicting exact node coordinates')
            coords[nid]=xy
            inc[nid].append(dict(way=i,vertex_index=j,endpoint=j in (0,len(r['nodes'])-1)))
    junctions=[];approaches=[];changes=[]
    for n,occ in sorted(inc.items()):
        ids=sorted({x['way'] for x in occ})
        if len(ids)<2:continue
        ts={i:ways[i]['tags'] for i in ids}
        junctions.append(dict(node=n,coordinate=coords[n],incidences=sorted(occ,key=lambda x:(x['way'],x['vertex_index'])),source_node_only=True))
        for a,b in combinations(ids,2):
            ta,tb=ts[a],ts[b];st=(is_structure(ta),is_structure(tb))
            names=(ta.get('name',''),tb.get('name',''));classes=(ta['highway'],tb['highway'])
            item=dict(node=n,coordinate=coords[n],ways=[a,b],names=names,classes=classes,
                      source_structure=st,source_layers=[ta.get('layer'),tb.get('layer')],
                      source_oneways=[ta.get('oneway'),tb.get('oneway')],
                      source_access=[{k:t[k] for k in ('access','vehicle','motor_vehicle','motorcar','foot','bicycle') if k in t} for t in (ta,tb)],
                      shared_node_reference_only=True,turn_or_grade_verified=False)
            if st[0]!=st[1]:approaches.append(item)
            if all(names) and normalize(names[0])!=normalize(names[1]):changes.append(item)
    return junctions,approaches,changes,len(coords)
def restrictions(p,ids,node_ids):
    for r in osmium.FileProcessor(str(p)):
        if not r.is_relation() or not r.tags.get('type','').startswith('restriction'):continue
        members=[dict(type=m.type,ref=str(m.ref),role=m.role) for m in r.members]
        if not any(m['type']=='w' and m['ref'] in ids for m in members):continue
        complete={'from','via','to'}<={m['role'] for m in members} and all((m['type']=='w' and m['ref'] in ids) or (m['type']=='n' and int(m['ref']) in node_ids) for m in members if m['role'] in ('from','via','to'))
        yield dict(id=str(r.id),members=members,tags={k:v for k,v in r.tags if k=='type' or k=='except' or k.startswith('restriction')},timestamp=str(r.timestamp),
                   complete_member_references=complete,source_url=f'https://www.openstreetmap.org/relation/{r.id}',reference_only=True,turn_verified=False)
def build(p,prev,out):
    require(sha(p)==SOURCE_PIN,'raw PBF checksum')
    namedfile=prev/'london-full-inbox-source-ways.jsonl.gz'
    pm=json.loads((prev/'london120-summary.json').read_text())
    require(sha(namedfile)==pm['files'][0]['sha256'],'v120 named output checksum')
    named={r['id']:r for r in feature_rows(namedfile,True)}
    ways={r['id']:r for r in records(p)}
    expected={i for i,r in named.items() if r['tags'].get('area')!='yes'}
    require({i for i,r in ways.items() if r['tags'].get('name')}==expected,'named source coverage vs v120')
    for i in expected:require(dump(ways[i])==dump(named[i]),'existing named geometry drift')
    j,a,c,n=topology(ways)
    r=list(restrictions(p,set(ways),{n for w in ways.values() for n,xy in zip(w['nodes'],w['coordinates']) if in_box(*xy)}))
    files=[emit(out,'london121-all-source-ways.jsonl.gz',(ways[i] for i in sorted(ways))),
           emit(out,'london121-source-junctions.jsonl.gz',j),emit(out,'london121-structure-approaches.jsonl.gz',a),
           emit(out,'london121-named-node-transitions.jsonl.gz',c),emit(out,'london121-turn-restriction-references.jsonl.gz',r)]
    d=dict(source=SOURCE,source_date='2026-12-24',source_sha256=SOURCE_PIN,license='ODbL 1.0 © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',bbox=list(BOX.bounds),source_crs='EPSG:4326',
           line_ways=len(ways),named_ways=len(expected),unnamed_ways=len(ways)-len(expected),vertices=sum(len(w['nodes']) for w in ways.values()),
           nodes_in_box=n,shared_source_junctions=len(j),structure_approach_pairs=len(a),
           structure_approach_unnamed_pairs=sum(not all(x['names']) for x in a),
           structure_approach_named_changes=sum(all(x['names']) and normalize(x['names'][0])!=normalize(x['names'][1]) for x in a),
           named_transitions=len(c),named_transition_nodes=len({x['node'] for x in c}),
           restriction_relations=len(r),restriction_complete_members=sum(x['complete_member_references'] for x in r),
           prior_named_geometry_hash=sha(namedfile),files=files,new_playable=0,runtime_mapped=0,gameplay_verified=0,
           scope='Source line highways with positive clipped overlap; excludes area=yes, indoor=yes and corridor. Full source coordinates extend beyond box; junctions only within box. All pairs exact shared source node; distinct source node IDs never welded, no route, turn, lane or grade/access legality certified. Relation completeness means role member present in source extract/box only, not a legal turn or route.')
    (out/'london121-summary.json').write_text(dump(d)+'\n');print(dump(d),flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('pbf',type=pathlib.Path);p.add_argument('prev',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args();build(a.pbf,a.prev,a.out)
