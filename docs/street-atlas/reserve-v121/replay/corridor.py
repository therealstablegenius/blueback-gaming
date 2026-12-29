"""Expand exact Census node references across all 12 I-70 band counties.
No inferred road access, travel direction, interchange turns or spawn suitability."""
import argparse,concurrent.futures,json,pathlib,re,shutil
from collections import Counter,defaultdict
from pyproj import Geod
from pack import require,sha,dump,emit,feature_rows,geomkey,lines
from source_nodes import run,PINS,TERMS
PILOT=('29095','29510')
GEOD=Geod(ellps='WGS84')
I70=re.compile(r'^(?:I|INTERSTATE(?: HIGHWAY| HWY)?)[ -]*70(?:[ -]+(?:EAST|WEST|E|W))?$',re.I)

def endpoints(row):
    return tuple(sorted(((row['TNIDF'],tuple(row['from_wgs84'])),(row['TNIDT'],tuple(row['to_wgs84'])))))
def component_sizes(records):
    parents={}
    def find(a):
        parents.setdefault(a,a)
        while parents[a]!=a:
            parents[a]=parents[parents[a]];a=parents[a]
        return a
    for r in records:
        a,b=map(find,(r['TNIDF'],r['TNIDT']))
        parents[b]=a
    groups=Counter(find(r['TNIDF']) for r in records)
    return sorted(groups.values(),reverse=True)
def reconcile(groups):
    conflicting=[];candidates=[]
    for tlid,g in sorted(groups.items()):
        if len({endpoints(r) for r in g})!=1 or len({geomkey(r['feature']['geometry']) for r in g})!=1:
            conflicting.append(dict(TLID=tlid,reason='repeated TLID disagrees in nodes or geometry',county_fips=sorted(r['county_fips'] for r in g)));continue
        r=g[0];ends=endpoints(r)
        tags=[s['feature']['properties'] for s in g]
        interstate=any(t['MTFCC']=='S1100' and any(cl=='S1100' and I70.fullmatch(name.strip()) for _,name,cl in t['exact_name_relationships']) for t in tags)
        x=dict(TLID=tlid,TNIDF=r['TNIDF'],TNIDT=r['TNIDT'],from_wgs84=r['from_wgs84'],to_wgs84=r['to_wgs84'],county_fips=sorted(s['county_fips'] for s in g),full_geometry_length_m=round(sum(GEOD.line_length(*zip(*p)) for p in lines(r['feature']['geometry'])),3),i70_exact_name_class=interstate,reference_only=True)
        candidates.append(x)
    coord=defaultdict(set)
    for r in candidates:
        for n,p in endpoints(r):coord[n].add(p)
    bad={n for n,ps in coord.items() if len(ps)!=1}
    accepted=[]
    for r in candidates:
        if {r['TNIDF'],r['TNIDT']}&bad:
            conflicting.append(dict(TLID=r['TLID'],reason='global source node coordinate disagreement',county_fips=r['county_fips']))
        else:accepted.append(r)
    return accepted,conflicting,bad

def work(src,cache,pilot,out,offline):
    out.mkdir(parents=True,exist_ok=True);cache.mkdir(parents=True,exist_ok=True)
    m=json.loads((src/'manifest.json').read_text())
    pm=json.loads((pilot/'source-node-manifest.json').read_text())
    records={r['fips']:r for r in m['county_records']}
    old={r['fips']:r for r in pm['counties']}
    require(set(records)==set(PINS) and set(old)==set(PILOT),'county scope')
    def one(c):
        if c not in PILOT:return run(c,records[c],cache,out,offline,src)
        r=old[c];require(r['source_sha256']==PINS[c]==records[c]['source_sha256'],'pilot archive pin')
        for f in r['files']:
            source=pilot/f['path'];require(sha(source)==f['sha256'],'pilot node checksum')
            shutil.copyfile(source,out/f['path'])
        return r
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        county=list(ex.map(one,sorted(records)))
    groups=defaultdict(list);holds=[];source_edge_ids=set();association_count=0
    for c in county:
        f=c['fips'];record=records[f];p=src/record['output'];require(sha(p)==record['output_sha256'],'v116 geometry pin')
        geo={str(s['id']):s for s in feature_rows(p,True)}
        require(len(geo)==record['counts']['band_edges'],'prior TLID count');source_edge_ids.update(geo);association_count+=len(geo)
        if 'held' in c:
            holds.extend(dict(TLID=i,county_fips=f,reason=c['held']) for i in geo);continue
        for file in c['files']:require(sha(out/file['path'])==file['sha256'],'output checksum')
        seen=set()
        for r in feature_rows(out/(f+'-source-node-edges.jsonl.gz'),True):
            i=r['TLID'];require(i in geo and i not in seen,'county node association');seen.add(i)
            line=lines(geo[i]['geometry']);require(len(line)==1 and {line[0][0],line[0][-1]}=={p for n,p in endpoints(r)},'source endpoint mismatch')
            groups[i].append(dict(r,county_fips=f,feature=geo[i]))
        for r in feature_rows(out/(f+'-held.jsonl.gz'),True):
            i=r['TLID'];require(i in geo and i not in seen,'held duplicate');seen.add(i);holds.append(dict(r,county_fips=f))
        require(seen==set(geo),'county dispositions missing')
    valid,conf,bad=reconcile(groups)
    goodids={r['TLID'] for r in valid}
    require(len(goodids)==len(valid) and goodids<=source_edge_ids,'global unique TLIDs')
    require(sum(len(s) for s in groups.values())+len(holds)==association_count,'association accounting')
    coord=defaultdict(set);incident=defaultdict(set);counties=defaultdict(set)
    for r in valid:
        for n,p in endpoints(r):
            coord[p].add(n);incident[n].add(r['TLID']);counties[n].update(r['county_fips'])
    multi=[dict(node_id=n,edge_ids=sorted(v),county_fips=sorted(counties[n]),reference_only=True) for n,v in sorted(incident.items()) if len(v)>1]
    exact=[r for r in valid if r['i70_exact_name_class']]
    comps=component_sizes(valid);ic=component_sizes(exact)
    require(sum(comps)==len(valid) and sum(ic)==len(exact),'component accounting')
    files=[emit(out,'global-node-edge-reference.jsonl.gz',valid),emit(out,'cross-county-and-local-node-incidence.jsonl.gz',multi),emit(out,'held-county-associations.jsonl.gz',holds),emit(out,'held-global-tlids.jsonl.gz',conf)]
    for file in files:require(sha(out/file['path'])==file['sha256'],'file integrity')
    summary=dict(county_records=county,county_count=len(county),usable_counties=sum('checked_edges' in c for c in county),source_edge_associations=association_count,source_unique_tlids=len(source_edge_ids),accepted_unique_tlids=len(valid),accepted_associations=sum(len(r['county_fips']) for r in valid),new_county_associations=sum(c.get('node_verified_reference_edges',0) for c in county if c['fips'] not in PILOT),held_county_associations=len(holds),held_global_tlids=len(conf),unique_unaccepted_tlids=len(source_edge_ids-goodids),global_node_coordinate_conflicts=len(bad),unique_source_nodes=len(incident),equal_coordinate_distinct_node_groups=sum(len(v)>1 for v in coord.values()),nodes_with_multiple_county_associations=sum(len(v)>1 for v in counties.values()),cross_county_nodes_with_multiple_edges=sum(len(counties[n])>1 and len(es)>1 for n,es in incident.items()),all_undirected_reference_components=len(comps),largest_reference_component_edges=comps[0] if comps else 0,exact_i70_name_class_edges=len(exact),exact_i70_undirected_components=len(ic),exact_i70_component_sizes=ic,full_unique_edge_geometry_km=round(sum(r['full_geometry_length_m'] for r in valid)/1000,3),exact_i70_full_geometry_km=round(sum(r['full_geometry_length_m'] for r in exact)/1000,3),source='U.S. Census Bureau 2026 TIGER/Line All Lines; FEATNAMES exact joins retained from v116',terms=TERMS,source_crs='EPSG:4269',output_crs='EPSG:4326',input_manifests={'v116':sha(src/'manifest.json'),'v117_pilot':sha(pilot/'source-node-manifest.json')},files=files,new_playable=0,runtime_mapped=0,gameplay_verified=0,scope='Reference-only undirected source topology. Full retained geometry length includes all selected road edge sections and parallel lines, not unique route length; no routing direction, grade, access, ramps, collisions, safe spawns or network completeness certified.')
    dest=out/'corridor-node-summary.json'
    if offline:require(json.loads(dest.read_text())==summary,'offline replay differs')
    else:dest.write_text(dump(summary)+'\n')
    print('CORRIDOR118 '+dump({k:v for k,v in summary.items() if k not in ('county_records','exact_i70_component_sizes','files')}))
    return summary

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('cache',type=pathlib.Path);p.add_argument('pilot',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('--offline',action='store_true');a=p.parse_args();work(a.source,a.cache,a.pilot,a.out,a.offline)
