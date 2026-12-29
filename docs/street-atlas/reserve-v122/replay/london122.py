"""Reference-only crossing audit. Never infer road connectivity from XY intersection."""
import argparse, json, pathlib, math
from collections import Counter
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
from pack import require,sha,dump,emit,feature_rows
from london_offsets import BOX,SOURCE_PIN
from london121 import is_structure

TOL=1e-10 # degrees; comparison of computed intersection to identical source-node location only
def explicit_layer(t):
    s=t.get('layer')
    if s is None:return None
    try:return int(s)
    except (TypeError,ValueError):return None
def primitive(g):
    if g.is_empty:return
    if g.geom_type=='Point':yield ('point',list(g.coords[0]))
    elif g.geom_type=='LineString':yield ('line',[list(p) for p in g.coords])
    elif hasattr(g,'geoms'):
        for item in g.geoms:yield from primitive(item)
    else:raise ValueError('Unexpected intersection geometry '+g.geom_type)
def detail(a,b,inter):
    xy_a=dict(zip(a['nodes'], map(tuple,a['coordinates'])))
    xy_b=dict(zip(b['nodes'], map(tuple,b['coordinates'])))
    shared={n:xy_a[n] for n in set(xy_a)&set(xy_b)}
    require(all(xy_b[n]==p for n,p in shared.items()),'source-node coordinate conflict')
    ta,tb=a['tags'],b['tags']
    layers=[explicit_layer(t) for t in (ta,tb)]
    flags=[is_structure(t) for t in (ta,tb)]
    result=[]
    for kind,coords in primitive(inter):
        ids=sorted(n for n,p in shared.items() if kind=='point' and max(abs(p[0]-coords[0]),abs(p[1]-coords[1]))<=TOL)
        if kind=='line':classification='collinear_overlap_hold'
        elif ids:classification='shared_source_node_reference'
        elif None not in layers and layers[0]!=layers[1]:classification='different_explicit_layer_no_shared_node'
        elif any(flags):classification='structure_flag_no_shared_node'
        else:classification='unresolved_xy_only_no_shared_node'
        result.append(dict(kind=kind,coordinates=coords,shared_node_ids_at_point=ids,classification=classification))
    if not result:return None
    return dict(ways=[a['id'],b['id']],source_urls=[a['source_url'],b['source_url']],names=[t.get('name') for t in (ta,tb)],classes=[t['highway'] for t in (ta,tb)],source_layers=[t.get('layer') for t in (ta,tb)],source_bridge=[t.get('bridge') for t in (ta,tb)],source_tunnel=[t.get('tunnel') for t in (ta,tb)],components=sorted(result,key=dump),reference_only=True,grade_or_turn_verified=False)
def run(prev,out):
    meta=json.loads((prev/'london121-summary.json').read_text())
    p=prev/meta['files'][0]['path'];require(sha(p)==meta['files'][0]['sha256'],'prior source way pin')
    ways=list(feature_rows(p,True));require(len(ways)==meta['line_ways'],'prior count')
    geom=[LineString(r['coordinates']) for r in ways]
    # Query with clipped lines, intersect originals to avoid clipped-boundary precision artifacts.
    clips=[g.intersection(BOX) for g in geom];tree=STRtree(clips);totals=Counter();pairs=Counter();named=Counter()
    def allrows():
        for i,g in enumerate(clips):
            for j in sorted(int(j) for j in tree.query(g,predicate='intersects') if j>i):
                inter=geom[i].intersection(geom[j]).intersection(BOX)
                r=detail(ways[i],ways[j],inter)
                if r is None:continue
                cs=[x['classification'] for x in r['components']]
                totals.update(cs);pairs.update(set(cs))
                if all(r['names']) and r['names'][0]!=r['names'][1]:named.update(set(cs))
                yield r
    file=emit(out,'london122-crossing-review.jsonl.gz',allrows())
    rows=sum(1 for _ in feature_rows(out/file['path'],True))
    result=dict(source=meta['source'],source_date=meta['source_date'],source_sha256=SOURCE_PIN,source_way_file_sha256=sha(p),bbox=meta['bbox'],source_crs='EPSG:4326',ways=len(ways),intersecting_way_pairs=rows,intersection_components_by_class=dict(totals),distinct_way_pairs_by_class=dict(pairs),differing_named_pairs_by_class=dict(named),files=[file],new_playable=0,runtime_mapped=0,gameplay_verified=0,scope='Exact coordinate intersections only, clipped to existing comparison box; no XY-only joins, no proof of grade/turn/access/legal route. Note pairs can have multiple components with different classes. A shared node is source incidence, not legal traversal; layer/structure flags are source hints, not survey measurements.')
    (out/'london122-summary.json').write_text(dump(result)+'\n');print(dump(result),flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('prev',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args();run(a.prev,a.out)
