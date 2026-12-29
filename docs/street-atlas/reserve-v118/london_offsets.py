"""Compare exact retained London source geometries against current bundled lines.
Metric (EPSG:32630) review only; not field survey or proof of runtime selection."""
import argparse,csv,hashlib,json,math,pathlib,statistics
from collections import Counter
from shapely.geometry import LineString, shape, box
from shapely.ops import transform
from pyproj import Transformer
from pack import require, sha, dump

BOX=box(-.1300,51.4985,-.0725,51.5145)
FWD=Transformer.from_crs(4326,32630,always_xy=True).transform
REV=Transformer.from_crs(32630,4326,always_xy=True).transform
SOURCE_PIN='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'

def parts(g):
    if g.geom_type=='LineString' and g.length>0:return [g]
    if hasattr(g,'geoms'):return [p for s in g.geoms for p in parts(s)]
    return []

def distances(line,ref):
    n=max(1,math.ceil(line.length/5))
    require(n<=10000,'sample allocation limit')
    samples=[line.interpolate(i/n,normalized=True) for i in range(n+1)]
    return [(p.distance(ref),p) for p in samples]

def report(src,pack,out):
    out.mkdir(parents=True,exist_ok=True)
    manifest=json.loads((src/'manifest.json').read_text())
    require(manifest['sha256']==SOURCE_PIN,'wrong source extract')
    ways={str(w['id']):w for w in json.loads(pack.read_text())['ways']}
    features={str(f['id']):f for f in (json.loads(l) for l in (src/'unique-source-candidates.geojsonl').read_text().splitlines())}
    rows=list(csv.DictReader((src/'london-pack-source-comparison.csv').open()))
    require(len(rows)==manifest['pack_ways'] and len({r['pack_id'] for r in rows})==len(rows),'prior coverage')
    results=[];counts=Counter();all_dist=[];canon_dist=[]
    for r in rows:
        w=ways[r['pack_id']];require(w['name']==r['pack_name'],'current pack name drift')
        g=transform(FWD,LineString(w['line']).intersection(BOX))
        require(abs(g.length-float(r['clipped_m']))<.002,'current pack line length drift')
        k=r['unique_candidate_osm_way'];exact=bool(r['existing_canonical_source_keys'])
        row=dict(pack_id=r['pack_id'],name=w['name'],status=r['status'],canonical_exact_source=exact,source_way=k,source_url=r['osm_url'],source_date=manifest['source_date'],canonical_keys=r['existing_canonical_source_keys'],priority=any(t in w['name'].casefold() for t in ('bridge','queen street place','king william','lancaster','approach')),reference_only=True)
        counts[r['status']]+=1
        if k:
            f=features[k];require(f['properties']['source_url']==r['osm_url'],'source URL mismatch')
            h=transform(FWD,shape(f['geometry']).intersection(BOX))
            require(h.length>0,'empty clipped source')
            ds=[x for l in parts(g) for x in distances(l,h)]
            require(bool(ds),'no samples')
            vals=[v for v,_ in ds];worst=max(ds,key=lambda x:x[0]); all_dist.extend(vals)
            if exact:canon_dist.extend(vals)
            row.update(sample_count=len(vals),max_offset_m=round(max(vals),3),median_offset_m=round(statistics.median(vals),3),sampled_over_8m=sum(v>8 for v in vals),worst_wgs84=list(REV(worst[1].x,worst[1].y)),source_tags=f['properties']['tags'],source_timestamp=f['properties']['timestamp'])
            counts['sampled_pack_ways']+=1;counts['exact_canonical_pack_ways']+=int(exact)
            if max(vals)>8:counts['sampled_pack_ways_over_8m']+=1
            if row['priority']:counts['priority_sampled_pack_ways']+=1
        else:counts['held_pack_ways']+=1
        results.append(row)
    require(len(results)==len(rows) and counts['sampled_pack_ways']+counts['held_pack_ways']==len(rows),'row accounting')
    # One-to-many and unaligned sources deliberately remain held.
    def stats(v):
        return dict(samples=len(v),median_m=round(statistics.median(v),3),p95_m=round(sorted(v)[math.ceil(.95*len(v))-1],3),max_m=round(max(v),3),over_8_m=sum(d>8 for d in v)) if v else {}
    (out/'london-offsets.jsonl').write_text(''.join(dump(x)+'\n' for x in results))
    summary=dict(counts=dict(counts),all_unique_candidate_samples=stats(all_dist),exact_canonical_source_samples=stats(canon_dist),distinct_sampled_source_ways=len({r['source_way'] for r in results if r['source_way']}),source=manifest['source'],source_sha256=SOURCE_PIN,license='ODbL 1.0 © OpenStreetMap contributors',terms=manifest['terms'],source_date=manifest['source_date'],source_reference_hashes={name:sha(src/name) for name in ('manifest.json','london-pack-source-comparison.csv','unique-source-candidates.geojsonl')},current_pack_sha256=sha(pack),output_sha256=sha(out/'london-offsets.jsonl'),new_playable=0,scope='5m or finer sampled distance from bundled line to selected same-name OSM way, both clipped to offline box. Not continuous Hausdorff, road/lane alignment, runtime selection or physical accuracy; flagged values are review candidates not confirmed defects.')
    (out/'london-offset-summary.json').write_text(dump(summary)+'\n')
    print('LONDON118 '+dump(summary))
    return summary
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('pack',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args();report(a.source,a.pack,a.out)
