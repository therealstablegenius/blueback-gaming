"""Independent raw PBF selection; full original bounding-box query (not clipped query)."""
import argparse,json,pathlib
from collections import Counter
import osmium
from shapely.geometry import LineString,Point,box,shape
from shapely.strtree import STRtree
from pack import require,sha,dump,feature_rows
from london_offsets import SOURCE_PIN
def run(p,prev,out):
    summary=json.loads((out/'london122-summary.json').read_text());require(sha(p)==SOURCE_PIN,'PBF source pin')
    ref=prev/'london121-all-source-ways.jsonl.gz';require(sha(ref)==summary['source_way_file_sha256'],'previous source pin')
    old={r['id']:r for r in feature_rows(ref,True)};bounds=box(*summary['bbox']);raw={}
    class Read(osmium.SimpleHandler):
        def way(self,w):
            t=w.tags
            if not t.get('highway') or t.get('highway')=='corridor' or t.get('indoor')=='yes' or t.get('area')=='yes':return
            if len(w.nodes)<2 or not all(n.location.valid() for n in w.nodes):return
            xy=[(n.lon,n.lat) for n in w.nodes]
            line=LineString(xy)
            if not line.intersects(bounds) or line.intersection(bounds).length<=0:return
            i=str(w.id);v=old[i];require([list(x) for x in xy]==v['coordinates'] and [n.ref for n in w.nodes]==v['nodes'] and all(t[k]==val for k,val in v['tags'].items()),'raw coordinates/tag pin')
            raw[i]=(line,dict(zip(v['nodes'],xy)),{k:t[k] for k in ('name','highway','layer','bridge','tunnel') if k in t})
    h=Read();h.apply_file(str(p),locations=True);require(raw.keys()==old.keys(),'raw selected way population')
    path=out/summary['files'][0]['path'];require(sha(path)==summary['files'][0]['sha256'],'export checksum')
    exported=list(feature_rows(path,True));rows={tuple(r['ways']):r for r in exported};require(len(rows)==len(exported),'duplicate pair')
    ids=sorted(raw);lines=[raw[i][0] for i in ids];tree=STRtree(lines);counts=Counter();couples=Counter();seen=set()
    def explode(g):
        if g.is_empty:return []
        if g.geom_type in ('Point','LineString'):return [g]
        return [p for c in g.geoms for p in explode(c)]
    for i,line in enumerate(lines):
        for k0 in tree.query(line):
            k=int(k0)
            if i>=k:continue
            cross=lines[i].intersection(lines[k]).intersection(bounds)
            expected=explode(cross)
            if not expected:continue
            key=(ids[i],ids[k]);require(key in rows,'missing intersecting pair '+str(key))
            r=rows[key];seen.add(key)
            require(r['reference_only'] and not r['grade_or_turn_verified'],'unsupported claim')
            aa,bb=raw[key[0]],raw[key[1]]
            require(r['source_layers']==[a[2].get('layer') for a in (aa,bb)] and r['names']==[a[2].get('name') for a in (aa,bb)] and r['source_bridge']==[a[2].get('bridge') for a in (aa,bb)] and r['source_tunnel']==[a[2].get('tunnel') for a in (aa,bb)],'source metadata')
            observed=r['components'];require(len(expected)==len(observed),'intersection component count')
            classes=set()
            for c in observed:
                g=Point(c['coordinates']) if c['kind']=='point' else LineString(c['coordinates'])
                matches=[j for j,piece in enumerate(expected) if g.geom_type==piece.geom_type and g.equals(piece)]
                require(bool(matches),'coordinate geometry mismatch');expected.pop(matches[0])
                nodes=sorted(n for n in aa[1].keys()&bb[1].keys() if c['kind']=='point' and abs(aa[1][n][0]-g.x)<=1e-10 and abs(aa[1][n][1]-g.y)<=1e-10)
                require(c['shared_node_ids_at_point']==nodes,'actual shared source nodes')
                a,b=r['source_layers']
                def valid_layer(v):
                    try:return int(v)
                    except (ValueError,TypeError):return None
                al,bl=valid_layer(a),valid_layer(b)
                if c['kind']=='line':claim='collinear_overlap_hold'
                elif nodes:claim='shared_source_node_reference'
                elif al is not None and bl is not None and al!=bl:claim='different_explicit_layer_no_shared_node'
                elif any(v not in (None,'','no') for v in r['source_bridge']+r['source_tunnel']):claim='structure_flag_no_shared_node'
                else:claim='unresolved_xy_only_no_shared_node'
                require(c['classification']==claim,'classification mismatch');counts[claim]+=1;classes.add(claim)
            couples.update(classes)
    require(seen==rows.keys(),'extra pair')
    require(dict(counts)==summary['intersection_components_by_class'] and dict(couples)==summary['distinct_way_pairs_by_class'],'summary dispositions')
    j=dict(raw_verified_ways=len(raw),verified_intersecting_pairs=len(seen),verified_components=sum(counts.values()),classes=dict(counts),status='pass')
    (out/'validation-london122.json').write_text(dump(j)+'\n');print(dump(j))
if __name__=='__main__':
    p=argparse.ArgumentParser()
    for a in ('pbf','prev','out'):p.add_argument(a,type=pathlib.Path)
    a=p.parse_args();run(a.pbf,a.prev,a.out)
