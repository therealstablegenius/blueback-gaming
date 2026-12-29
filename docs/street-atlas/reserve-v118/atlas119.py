"""Source-reference review only. No map runtime, routes, lanes, traffic directions or safe spawns."""
import argparse,csv,gzip,json,math,hashlib,statistics,zipfile,pathlib
from collections import Counter,defaultdict
from shapely.geometry import LineString,shape
from shapely.ops import transform,unary_union
import shapefile
from pack import require,sha,dump,emit,lines,geomkey,feature_rows
from london_offsets import BOX,FWD,parts,distances,SOURCE_PIN
from regional_edges import county, PINS,TERMS
ROOT='https://www2.census.gov/geo/tiger/TIGER2026/'
NAME_PINS={'29095':'72d5aec3613a8117923fec55370bcca4cc458521434a42186beafb27bff280dd','29510':'04b180c8e81535ea1c7a8808dfb1216179d7b07e4945e10147119739df8aefe5'}
def quantiles(ds):
    v=sorted(ds);return dict(samples=len(v),max_m=round(v[-1],3),p95_m=round(v[math.ceil(.95*len(v))-1],3),median_m=round(statistics.median(v),3),over8=sum(x>8 for x in v))
def measure(g,h):return [d for p in parts(g) for d,_ in distances(p,h)]
def london(src,pack,out):
    m=json.loads((src/'manifest.json').read_text());require(m['sha256']==SOURCE_PIN,'OSM extract pin')
    ways={str(w['id']):w for w in json.loads(pack.read_text())['ways']}
    fs={str(f['id']):f for f in feature_rows(src/'unique-source-candidates.geojsonl')}
    rows=list(csv.DictReader((src/'london-pack-source-comparison.csv').open()))
    refs={i:transform(FWD,shape(f['geometry']).intersection(BOX)) for i,f in fs.items()}
    by_name=defaultdict(list);by_pack=defaultdict(list)
    for i,f in fs.items():
        tags=f['properties']['tags'];by_name[(tags['name'].casefold(),tags.get('highway'))].append(i)
    for r in rows:
        w=ways[r['pack_id']];require(w['name']==r['pack_name'],'pack name drift')
        by_pack[w['name'].casefold()].append(transform(FWD,LineString(w['line']).intersection(BOX)))
    results=[]
    for r in rows:
        i=r['unique_candidate_osm_way']
        if not i:continue
        w=ways[r['pack_id']];g=transform(FWD,LineString(w['line']).intersection(BOX));h=refs[i];tags=fs[i]['properties']['tags']
        require(abs(g.length-float(r['clipped_m']))<.002 and h.length>0,'pack/source geometry')
        candidates=sorted(by_name[(tags['name'].casefold(),tags.get('highway'))])
        sameclass=unary_union([refs[j] for j in candidates]);packname=unary_union(by_pack[w['name'].casefold()])
        a,b,c,d=measure(g,h),measure(h,g),measure(g,sameclass),measure(h,packname)
        require(max(c)<=max(a)+1e-7 and max(d)<=max(b)+1e-7,'union distance increased')
        results.append(dict(pack_id=r['pack_id'],name=w['name'],source_way=i,source_url=r['osm_url'],canonical_exact_source=bool(r['existing_canonical_source_keys']),source_class=tags.get('highway'),source_tags=tags,source_way_length_m=round(h.length,3),pack_length_m=round(g.length,3),pack_to_selected=quantiles(a),source_to_selected_pack=quantiles(b),pack_to_retained_same_name_class_union=quantiles(c),source_to_retained_same_name_pack_union=quantiles(d),same_name_class_source_ways=candidates,review_only=True))
    n=sum(r['pack_to_selected']['max_m']>8 for r in results)
    flagged=[r for r in results if r['pack_to_selected']['max_m']>8]
    resolved=[r for r in flagged if r['pack_to_retained_same_name_class_union']['max_m']<=8]
    summary=dict(source= m['source'],source_date=m['source_date'],source_sha256=m['sha256'],terms=m['terms'],pack_sha256=sha(pack),input_hashes={x:sha(src/x) for x in ['manifest.json','unique-source-candidates.geojsonl','london-pack-source-comparison.csv']},sampled_pack_ways=len(results),sampled_source_ways=len({r['source_way'] for r in results}),original_over8=n,union_under8=len(resolved),union_still_over8=n-len(resolved),reverse_selected_over8=sum(r['source_to_selected_pack']['max_m']>8 for r in results),reverse_name_union_over8=sum(r['source_to_retained_same_name_pack_union']['max_m']>8 for r in results),sampled_reverse_stations=sum(r['source_to_selected_pack']['samples'] for r in results),held_without_unique_match=len(rows)-len(results),scope='Partial retained same-name/source-class references; union distances are geometry review only, never identity reassignment, coverage proof or road/runtime defect. Reverse comparison may extend beyond one pack line. No runtime activation.',new_playable=0)
    summary['rows']=emit(out,'london-directional-offset-review.jsonl.gz',results)
    return summary
def names(c,cache,out):
    p=cache/f'tl_2026_{c}_featnames.zip';require(sha(p)==NAME_PINS[c],'FEATNAMES pin')
    with zipfile.ZipFile(p) as z:
        require(z.testzip() is None and sum(x.file_size for x in z.infolist())<=100_000_000,'name archive cap')
        f=shapefile.Reader(dbf=z.open(p.stem+'.dbf'),encoding='latin1')
        rows=set()
        for x in f.iterRecords():
            a=x.as_dict();row=tuple(str(a[k] or '').strip() for k in ('TLID','LINEARID','FULLNAME','MTFCC'))
            if row[0].isdigit() and row[1] and row[2] and row[3].startswith('S1'):rows.add(row)
    fn=f'{c}.csv.gz';dest=out/'relations'/fn
    with dest.open('wb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',filename='',mtime=0) as gz:
        import io
        with io.TextIOWrapper(gz,encoding='utf-8',newline='') as t:
            w=csv.writer(t,lineterminator='\n');w.writerow(('TLID','LINEARID','FULLNAME','MTFCC'));w.writerows(sorted(rows))
    return dict(fips=c,source_url=ROOT+'FEATNAMES/'+p.name,source_sha256=sha(p),output=fn,output_sha256=sha(dest),unique_name_relations=len(rows))
def keyedge(a,b,p,q):
    # Distinct source node IDs are never welded by geographic proximity.
    require(a and b and a.isdigit() and b.isdigit() and int(a)>0 and int(b)>0,'invalid node ID')
    p,q=tuple(p),tuple(q)
    require(all(len(t)==2 and all(math.isfinite(v) for v in t) and -180<=t[0]<=180 and -90<=t[1]<=90 for t in (p,q)),'bad node point')
    return min((a,b,p,q),(b,a,q,p))
def components(edges):
    parent={};sizes={}
    def root(x):
        if x not in parent:parent[x]=x;sizes[x]=1
        while parent[x]!=x:parent[x]=parent[parent[x]];x=parent[x]
        return x
    for a,b in edges:
        u,v=root(a),root(b)
        if u!=v:
            if sizes[u]<sizes[v]:u,v=v,u
            parent[v]=u;sizes[u]+=sizes[v]
    cs=Counter(root(a) for a,b in edges)
    return sorted(cs.values(),reverse=True)
def topology(prior,band,cache,nameout,out):
    # Every upstream generated archive validated by the retained v118 manifest.
    pm=json.loads((prior/'mo/corridor-node-summary.json').read_text());rm=json.loads((prior/'regional/regional-geometry-summary.json').read_text());bm=json.loads((band/'manifest.json').read_text())
    require(sha(band/'manifest.json')==pm['input_manifests']['v116'],'band manifest pin')
    nodep=prior/'mo/global-node-edge-reference.jsonl.gz';nodefile=next(x for x in pm['files'] if x['path']==nodep.name);require(sha(nodep)==nodefile['sha256'],'corridor node file')
    bandmeta={}
    for rec in bm['county_records']:
        p=band/rec['output'];require(sha(p)==rec['output_sha256'],'band geometry pin')
        for r in feature_rows(p,True):
            i=str(r['id']);a=r['properties'];g=geomkey(r['geometry']);k=hashlib.sha256(dump(g).encode()).hexdigest()
            x=bandmeta.setdefault(i,dict(classes=set(),keys=set(),names=set(),county=set()))
            x['classes'].add(a['MTFCC']);x['keys'].add(k);x['names'].update(n[0] for n in a['exact_name_relationships']);x['county'].add(rec['fips'])
    require(len(bandmeta)==pm['accepted_unique_tlids'],'prior band coverage')
    excluded=set(bandmeta); nameout.mkdir(parents=True,exist_ok=True);(nameout/'relations').mkdir(exist_ok=True)
    new_names=[names(c,cache,nameout) for c in sorted(NAME_PINS)]
    new_counties=[county(r['fips'],r,cache,nameout,out,excluded) for r in new_names]
    # Preserve per-county geometry, count every exact TLID once. Cross-county duplicate disagreement held.
    all_edges={};conflicts=set();county_assocs=0;new_ids=set();prior_ids=set();coords=defaultdict(set)
    for r in feature_rows(nodep,True):
        i=r['TLID'];m=bandmeta[i];require(len(m['keys'])==len(m['classes'])==1,'band source attributes conflict')
        key=keyedge(r['TNIDF'],r['TNIDT'],r['from_wgs84'],r['to_wgs84'])
        all_edges[i]=dict(key=key,geometry=next(iter(m['keys'])),classes=m['classes'],names=m['names'],county=m['county'],length=r['full_geometry_length_m'],i70=r['i70_exact_name_class'],band=True)
    require(set(all_edges)==excluded,'band exact source IDs')
    for rec,path in [(r,prior/'regional') for r in rm['county_records']]+[(r,out) for r in new_counties]:
        isnew=path==out;p=path/rec['geometry']['path'];require(sha(p)==rec['geometry']['sha256'],'regional county output hash')
        for r in feature_rows(p,True):
            i=r['id'];require(i not in excluded,'regional/corridor double count')
            (new_ids if isnew else prior_ids).add(i);county_assocs+=1
            ps=lines(r['geometry']);require(len(ps)==1,'multipart graph edge')
            k=keyedge(r['TNIDF'],r['TNIDT'],ps[0][0],ps[0][-1]);g=hashlib.sha256(dump(geomkey(r['geometry'])).encode()).hexdigest()
            n={x[0] for x in r['exact_name_relationships']}
            a=all_edges.get(i)
            if a:
                if a['key']!=k or a['geometry']!=g or a['classes']!={r['MTFCC']}:conflicts.add(i)
                a['names'].update(n);a['county'].add(rec['fips'])
            else:all_edges[i]=dict(key=k,geometry=g,classes={r['MTFCC']},names=n,county={rec['fips']},length=r['full_geometry_length_m'],i70=False,band=False)
    require(len(prior_ids)==rm['accepted_exact_unique_TLIDs'],'prior regional IDs')
    for i,r in all_edges.items():
        if i in conflicts:continue
        a,b,p,q=r['key'];coords[a].add(p);coords[b].add(q)
    badnodes={n for n,ps in coords.items() if len(ps)>1}
    held=set(conflicts)
    held.update(i for i,r in all_edges.items() if r['key'][0] in badnodes or r['key'][1] in badnodes)
    valid={i:r for i,r in all_edges.items() if i not in held}
    ep=[r['key'][:2] for r in valid.values()];cs=components(ep);require(sum(cs)==len(valid),'component accounting')
    segments_by_node=defaultdict(list)
    for i,r in valid.items():
        a,b,*_=r['key'];segments_by_node[a].append(i)
        if b!=a:segments_by_node[b].append(i)
    i70={i for i,r in valid.items() if r['i70']};near=set()
    for i in i70:
        for n in valid[i]['key'][:2]: near.update(segments_by_node[n])
    # Exact source adjacency only. A ramp/frontage may link another route and geometric direction is not permitted travel.
    ramp={i for i in near-i70 if valid[i]['classes']=={'S1630'}}
    frontage={i for i in near-i70 if valid[i]['classes']=={'S1640'}}
    references=[]
    for i in sorted(near-i70):
        r=valid[i];a,b,*_=r['key'];connections=sorted(set(segments_by_node[a]+segments_by_node[b])&i70)
        references.append(dict(TLID=i,classification=next(iter(r['classes'])),county_fips=sorted(r['county']),shared_source_I70_TLIDs=connections,LINEARIDs=sorted(r['names']),source_adjacency_only=True))
    assert len(references)==len(near-i70)
    files=[emit(out,'i70-exact-source-adjacencies.jsonl.gz',references),emit(out,'topology-holds.jsonl.gz',(dict(TLID=i,reason='conflicting duplicate edge or source-node coordinate') for i in sorted(held)))]
    classes=Counter(next(iter(r['classes'])) for r in valid.values())
    counts={c:sum(c in r['county'] for r in valid.values()) for c in sorted(PINS)}
    return dict(source='US Census 2026 TIGER/Line EDGES + FEATNAMES',terms=TERMS,source_crs='EPSG:4269',output_crs='EPSG:4326',new_names=new_names,new_counties=new_counties,prior_band_unique=len(excluded),prior_regional_unique=len(prior_ids),new_county_associations=sum(r['counts']['geometry_ready_associations'] for r in new_counties),new_county_distinct_source_TLIDs=len(new_ids),new_exact_TLIDs_vs_prior_reference=len(new_ids-prior_ids),overlap_new_and_prior=len(new_ids&prior_ids),combined_distinct_source_TLIDs=len(all_edges),graph_accepted_TLIDs=len(valid),held_TLIDs=len(held),duplicate_edge_conflicts=len(conflicts),conflicting_node_coordinates=len(badnodes),exact_source_nodes=len(segments_by_node),components=len(cs),largest_component_edges=cs[0],graph_unique_km=round(sum(r['length'] for r in valid.values())/1000,3),I70_exact_name_class_edges=len(i70),I70_direct_source_adjacent_other_edges=len(near-i70),I70_direct_adjacent_ramp_class_edges=len(ramp),I70_direct_adjacent_frontage_class_edges=len(frontage),by_county_edge_associations=counts,distinct_graph_associated_LINEARIDs=len(set().union(*(r['names'] for r in valid.values()))),graph_edges_with_exact_name_relationship=sum(bool(r['names']) for r in valid.values()),by_class=dict(classes),input_manifests={'band':sha(band/'manifest.json'),'prior_corridor':sha(prior/'mo/corridor-node-summary.json'),'prior_regional':sha(prior/'regional/regional-geometry-summary.json')},files=files,new_playable=0,runtime_mapped=0,gameplay_verified=0,scope='Undirected source-node topology only; not a navigable graph, complete Missouri map, verified interchanges, grade/turn/access/direction, or spawn certification. Full edge lengths across divided roads and parallel edges are not route mileage.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('prior',type=pathlib.Path);p.add_argument('band',type=pathlib.Path);p.add_argument('london_src',type=pathlib.Path);p.add_argument('london_pack',type=pathlib.Path);p.add_argument('cache',type=pathlib.Path);p.add_argument('names',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    s=london(a.london_src,a.london_pack,a.out);(a.out/'london-summary.json').write_text(dump(s)+'\n');print('LONDON',dump(s),flush=True)
    s=topology(a.prior,a.band,a.cache,a.names,a.out);(a.out/'missouri-summary.json').write_text(dump(s)+'\n');print('MISSOURI',dump({k:v for k,v in s.items() if k not in ('new_counties','new_names','files','by_county_edge_associations')}),flush=True)
