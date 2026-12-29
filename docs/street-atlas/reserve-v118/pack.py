"""Offline, reference-only geometry index for exact v116 artifacts.
A common coordinate is only a junction candidate. No turns, grade, lanes,
direction, access, safe spawn, speed or real-world route are inferred.
"""
import argparse, collections, csv, gzip, hashlib, json, math, pathlib, shutil
from collections import defaultdict, Counter

def require(condition, message):
    if not condition: raise ValueError(message)

def sha(path):
    with open(path, 'rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()

def dump(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',',':'), allow_nan=False)

def emit(root,name,rows):
    p=root/name
    with p.open('wb') as raw, gzip.GzipFile(fileobj=raw,mode='wb',filename='',mtime=0) as f:
        for row in rows: f.write((dump(row)+'\n').encode())
    return dict(path=name,sha256=sha(p),bytes=p.stat().st_size)

def lines(geo):
    candidates=[geo['coordinates']] if geo['type']=='LineString' else geo['coordinates'] if geo['type']=='MultiLineString' else []
    require(bool(candidates),'empty or nonline geometry')
    result=[]
    for line in candidates:
        require(len(line)>=2,'short line')
        pts=[]
        for point in line:
            require(len(point)==2 and all(isinstance(x,(int,float)) and math.isfinite(x) for x in point),'coordinate')
            x,y=point
            require(-180<=x<=180 and -90<=y<=90,'range')
            pts.append((x,y))
        require(len(set(pts))>=2,'zero extent')
        result.append(tuple(pts))
    return tuple(result)

def geomkey(geo):
    # Same physical coordinates regardless of stored orientation/order of parts.
    return tuple(sorted(min(p,tuple(reversed(p))) for p in lines(geo)))

def tile(p):
    # WGS84 geographic grid; not a metric square. Exact conservative bounds.
    return math.floor(p[0]*100),math.floor(p[1]*100)

def cells(parts):
    selected=set()
    for part in parts:
        for a,b in zip(part,part[1:]):
            x,y=tile(a);u,v=tile(b)
            require(abs(x-u)<=50 and abs(y-v)<=50,'unexpected segment extent')
            selected.update((i,j) for i in range(min(x,u),max(x,u)+1) for j in range(min(y,v),max(y,v)+1))
    return selected

def feature_rows(path, compressed=False):
    with (gzip.open(path,'rt',encoding='utf-8') if compressed else path.open(encoding='utf-8')) as f:
        for line in f:
            if line.strip(): yield json.loads(line)

def pack(groups, out, prefix):
    # Group by exact source ID. Different source IDs stay distinct even with equal geometry.
    out.mkdir(parents=True,exist_ok=True)
    accepted={}; holds=[]; all_rel=set(); counts=Counter(); endpoints=defaultdict(set); index=defaultdict(set)
    for source_id, group in sorted(groups.items()):
        require(all(str(f['id'])==source_id for f in group),'source ID')
        keys={geomkey(f['geometry']) for f in group}
        if len(keys)!=1:
            holds.append(dict(id=source_id,reason='different geometry for repeated source ID',records=group))
            continue
        primary=group[0]; parts=lines(primary['geometry'])
        associations=[f['properties'] for f in group]
        row=dict(id=source_id,geometry=primary['geometry'],source_associations=associations,reference_only=True)
        accepted[source_id]=row
        counts['line_parts']+=len(parts)
        counts['vertices']+=sum(len(part) for part in parts)
        counts['input_associations']+=len(group)
        for p in parts:
            endpoints[p[0]].add(source_id);endpoints[p[-1]].add(source_id)
        for c in cells(parts): index[c].add(source_id)
        for props in associations:
            for relation in props.get('exact_name_relationships',[]):
                require(len(relation)==3 and relation[0],'malformed source relation')
                all_rel.add(relation[0])
    files=[]
    # Full source geometry once per tile bucket using the first stored coordinate.
    homes=defaultdict(list)
    for i,f in accepted.items(): homes[tile(lines(f['geometry'])[0][0])].append(f)
    lookup={f['id']:c for c,fs in homes.items() for f in fs}
    chunks=[]
    for c,fs in sorted(homes.items()):
        fs.sort(key=lambda f:f['id'])
        for offset in range(0,len(fs),1000):
            group=fs[offset:offset+1000]
            name=f'{prefix}-tile-{c[0]}-{c[1]}-{offset//1000}.jsonl.gz'
            meta=emit(out,name,group);files.append(meta)
            chunks.append(dict(tile=c,features=len(group),**meta))
            for f in group:lookup[f['id']]=name
    require(len(lookup)==len(accepted),'missing home')
    files.append(emit(out,prefix+'-lookup.jsonl.gz',({'id':i,'chunk':lookup[i]} for i in sorted(lookup))))
    files.append(emit(out,prefix+'-index.jsonl.gz',(dict(tile=c,ids=sorted(ids)) for c,ids in sorted(index.items()))))
    multi={p:ids for p,ids in endpoints.items() if len(ids)>1}
    files.append(emit(out,prefix+'-shared-endpoints.jsonl.gz',(dict(coordinate=c,ids=sorted(ids),candidate_only=True) for c,ids in sorted(multi.items()))))
    files.append(emit(out,prefix+'-held.jsonl.gz',holds))
    # Independent readback: all chunks and lookup IDs, exact geometry and associations,
    # all endpoints and positive segment bbox candidate tile coverage.
    replay={}; replay_end=defaultdict(set); checked_segments=0
    for meta in chunks:
        p=out/meta['path'];require(sha(p)==meta['sha256'],'chunk checksum')
        for f in feature_rows(p,True):
            i=f['id'];require(i not in replay and lookup[i]==meta['path'],'one home per identity')
            require(f==accepted[i],'source geometry or provenance changed')
            replay[i]=f
            for part in lines(f['geometry']):
                replay_end[part[0]].add(i); replay_end[part[-1]].add(i)
                for a,b in zip(part,part[1:]):
                    checked_segments+=1
                    # Alternate direct min/max bounds vs endpoint-cell helper.
                    for x in range(math.floor(min(a[0],b[0])*100),math.floor(max(a[0],b[0])*100)+1):
                        for y in range(math.floor(min(a[1],b[1])*100),math.floor(max(a[1],b[1])*100)+1):
                            require(i in index[x,y],'candidate lookup missed segment')
    require(set(replay)==set(accepted),'coverage')
    require(replay_end==endpoints,'endpoint replay')
    require({tuple(r['tile']):set(r['ids']) for r in feature_rows(out/(prefix+'-index.jsonl.gz'),True)}==index,'index readback')
    require({tuple(r['coordinate']):set(r['ids']) for r in feature_rows(out/(prefix+'-shared-endpoints.jsonl.gz'),True)}==multi,'endpoint readback')
    require(len(list(feature_rows(out/(prefix+'-held.jsonl.gz'),True)))==len(holds),'held readback')
    # Components of *candidate coordinate equality*, never a routable road graph.
    parent={i:i for i in accepted}
    def root(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]];i=parent[i]
        return i
    for ids in multi.values():
        it=iter(sorted(ids));first=next(it)
        for i in it:parent[root(i)]=root(first)
    sizes=Counter(root(i) for i in accepted)
    count=dict(counts,source_ids=len(groups),packed_source_ids=len(accepted),held_conflicting_source_ids=len(holds),
               name_relationship_linearids=len(all_rel),shared_coordinate_candidates=len(multi),
               exact_endpoint_coordinates=len(endpoints),candidate_components=len(sizes),
               largest_candidate_component=max(sizes.values(),default=0),index_tiles=len(index),home_chunks=len(chunks),
               max_chunk_features=max((x['features'] for x in chunks),default=0),max_chunk_bytes=max((x['bytes'] for x in chunks),default=0),
               independently_checked_segments=checked_segments,new_playable=0,runtime_mapped=0,gameplay_verified=0)
    return dict(counts=count,files=files,grid_degrees=.01,crs='EPSG:4326',
                warning='Exact coordinate equality and conservative bbox candidates only; no source node topology or traversable connection confirmed.')

def main():
    p=argparse.ArgumentParser();p.add_argument('london',type=pathlib.Path);p.add_argument('mo',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args()
    a.out.mkdir(parents=True,exist_ok=True)
    # London first; reconcile canonical way IDs, never auto-add or merge by name.
    lm=json.loads((a.london/'manifest.json').read_text())
    require(lm['sha256']=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289','London raw pin')
    require(lm['pack_ways']==114 and lm['unique_geometry_candidate']==59 and lm['ambiguous']==30 and lm['partial_or_unmatched']==25,'v116 London counts')
    canonical=defaultdict(set)
    with open('docs/street-atlas/ldn.csv',encoding='utf-8') as f:
        for row in csv.DictReader(f):
            for s in row['all_source_ids'].split('|'):
                if s.strip().isdigit():canonical[s.strip()].add(row['street_key'])
    le=defaultdict(list)
    for row in feature_rows(a.london/'unique-source-candidates.geojsonl'):
        i=str(row['id']);props=row['properties'];require(props['source_url']=='https://www.openstreetmap.org/way/'+i,'London way URL')
        props['canonical_exact_id_keys']=sorted(canonical[i]);props['reference_only']=True;le[i].append(row)
    review=list(csv.DictReader(open(a.london/'london-pack-source-comparison.csv',encoding='utf-8')))
    unique=[r for r in review if r['status']=='unique_geometry_candidate']
    require(len(review)==114 and len(unique)==59 and {r['unique_candidate_osm_way'] for r in unique}==set(le),'London review-to-geometry tie')
    lresult=pack(le,a.out/'london','london')
    lresult['input_manifest']=lm;lresult['input_sha256']=sha(a.london/'unique-source-candidates.geojsonl')
    lresult['canonical_exact_id_unique']=sum(len(canonical[i])==1 for i in le)
    lresult['canonical_exact_id_ambiguous']=sum(len(canonical[i])>1 for i in le)
    lresult['canonical_exact_id_missing']=sum(not canonical[i] for i in le)
    shutil.copyfile(a.london/'london-pack-source-comparison.csv',a.out/'london'/'source-comparison.csv')
    lresult['source_comparison_sha256']=sha(a.out/'london'/'source-comparison.csv')
    # Missouri 12-county I-70 reference; exact source ID and original clipped
    # positive-overlap evidence, with duplicate source IDs held if geometries disagree.
    mm=json.loads((a.mo/'manifest.json').read_text())
    require(mm['primary_pin']=='ed7c8e47344d45ecf73694e92d5d105fe6955983733e3a57317c318f80a159ef','MO national route pin')
    require(mm['summary']['accepted_counties']==12 and mm['summary']['band_edges']==31109 and mm['summary']['unique_band_TLIDs']==31084 and mm['summary']['unique_band_LINEARIDs']==8215,'v116 MO counts')
    me=defaultdict(list);allre=set();assoc=0
    for c in sorted(mm['county_records'],key=lambda c:c['fips']):
        f=a.mo/c['output'];require(sha(f)==c['output_sha256'],'source gzip hash')
        n=0
        for row in feature_rows(f,True):
            props=row['properties'];i=str(row['id'])
            require(i.isdigit() and props['county_fips']==c['fips'] and props['source_url']==c['source_url'] and props['band_positive_m']>=0,'source record')
            require(props['reference_only'],'reference flag')
            for r in props['exact_name_relationships']:allre.add(r[0])
            me[i].append(row);n+=1;assoc+=1
        require(n==c['counts']['band_edges'],'county association count')
    require(assoc==31109 and len(me)==31084 and len(allre)==8215,'exact aggregate')
    mresult=pack(me,a.out/'mo-i70','mo-i70')
    mresult['input_manifest']=mm
    result=dict(london=lresult,missouri=mresult,source_run=52539026494,source_head='33944d14329109a4248e70a275288bc911389faa',
                source_artifacts=[18150109927,18153716967],scope='Offline opt-in reference packages only; no geographic boundary or game changes; no new playable identities.')
    (a.out/'manifest.json').write_text(dump(result)+'\n',encoding='utf-8')
    for name,r in [('LONDON117',lresult),('MISSOURI117',mresult)]:
        print(name,dump({k:v for k,v in r.items() if k not in ('files','input_manifest')}))

if __name__=='__main__':
    main()

