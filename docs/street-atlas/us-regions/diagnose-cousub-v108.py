#!/usr/bin/env python3
"""Targeted v108 diagnostic: pinned Hawaii and Alaska COUSUB archives; no runtime activation.
Run from repository root: python .../acquire-cousub-v107.py OUTPUT RAW_CACHE [--offline].
Requires pyshp, pyproj, shapely and GDAL's ogr2ogr. Public statistical boundaries
are not authoritative jurisdiction/ownership, street boundaries, or routes.
"""
import concurrent.futures as cf
import csv, gzip, hashlib, io, json, math, pathlib, re, subprocess, sys, zipfile
from collections import Counter
from datetime import datetime, timezone
import shapefile
from pyproj import CRS, Transformer
from shapely.geometry import shape, LineString, Point
from shapely.validation import explain_validity

out = pathlib.Path(sys.argv[1]).resolve()
raw = pathlib.Path(sys.argv[2]).resolve()
if out==raw or out in raw.parents or raw in out.parents: raise ValueError('separate artifact and raw cache required')
out.mkdir(parents=True,exist_ok=True)
(out/'README.md').write_text('Source: U.S. Census Bureau 2026 TIGER/Line® COUSUB. Statistical boundaries only; no legal ownership or access inference. Public-domain source; see manifest for citation and terms.\\n',encoding='utf-8')
raw.mkdir(parents=True, exist_ok=True)
offline = '--offline' in sys.argv
base = 'https://www2.census.gov/geo/tiger/TIGER2026/COUSUB/'
terms = 'https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
# Missouri and the remaining I-70 states first; then every remaining state/DC.
priority = '29 20 17 18 39 42 54 24 08 49'.split()
all_states = '01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split()
requested = ['15','02']
assert all(f in all_states for f in requested)
prior_evidence=json.loads(pathlib.Path('docs/street-atlas/us-regions/cousub-v107-evidence.json').read_text())
pinned={r['state_fips']:r['sha256'] for r in prior_evidence['states'] if r['state_fips'] in requested}
assert len(pinned)==2

def canonical_ring(ring, transform=None):
    # Normalize only cyclic rotation or reversal; preserve the edge order and ring closure.
    xy = [tuple(p[:2]) for p in ring]
    if transform:
        xx, yy = transform.transform([p[0] for p in xy], [p[1] for p in xy])
        xy = list(zip(xx, yy))
    xy = [(round(x, 8), round(y, 8)) for x,y in xy]
    if len(xy)<4 or xy[0]!=xy[-1]: raise ValueError('nonclosed ring')
    seq=xy[:-1]
    def min_rotation(a):
        minimum=min(a)
        return min(tuple(a[i:]+a[:i]) for i,p in enumerate(a) if p==minimum)
    return min(min_rotation(seq),min_rotation(seq[::-1]))

def topology_signature(g, transform=None):
    c=g['coordinates']; ps=[c] if g['type']=='Polygon' else c if g['type']=='MultiPolygon' else None
    if not ps: raise ValueError('nonpolygon')
    return sorted((canonical_ring(p[0],transform),tuple(sorted(canonical_ring(r,transform) for r in p[1:]))) for p in ps)

# Same point set and ring length are not sufficient evidence for an unchanged boundary.
square=[(0,0),(3,0),(3,3),(0,3),(0,0)]
shift=square[2:-1]+square[:2]+[square[2]]
scramble=[square[i] for i in [0,2,1,3,0]]
assert canonical_ring(square)==canonical_ring(shift)==canonical_ring(square[::-1])
assert canonical_ring(square)!=canonical_ring(scramble)
hole=[(1,1),(2,1),(2,2),(1,2),(1,1)]
other=[(4,0),(7,0),(7,3),(4,3),(4,0)]
p1={'type':'MultiPolygon','coordinates':[[square,hole],[other]]}
p2={'type':'MultiPolygon','coordinates':[[square],[other,hole]]}
assert topology_signature(p1)!=topology_signature(p2)
print('COUSUB_TOPOLOGY_SELFTEST cyclic/reverse accepted; reordered edges and reassigned hole rejected',flush=True)

# Compare ordered source rings at the original 1e-8 degree tolerance.
# Sorting all vertices by exact float x then y may pair unrelated points after
# sub-nanodegree rounding flips nearly equal x order. Do not weaken the tolerance.
def ring_error(a,b,transform=None):
    a=[tuple(p[:2]) for p in a]; b=[tuple(p[:2]) for p in b]
    if transform:
        xx,yy=transform.transform([p[0] for p in a],[p[1] for p in a]);a=list(zip(xx,yy))
    def dist(x,y):return max(abs(x[0]-y[0]),abs(x[1]-y[1]))
    if len(a)!=len(b) or len(a)<4 or dist(a[0],a[-1])>1e-8 or dist(b[0],b[-1])>1e-8:return None
    if not all(math.isfinite(v) for p in a+b for v in p):return None
    a=a[:-1];b=b[:-1];n=len(a)
    for i,p in enumerate(a):
        if dist(p,b[0])>1e-8:continue
        for d in (1,-1):
            maxerr=0.0
            for j,q in enumerate(b):
                err=dist(a[(i+d*j)%n],q)
                if err>1e-8:break
                maxerr=max(maxerr,err)
            else:return maxerr
    return None

def matching_error(a,b,matcher):
    # Retain actual rings and their grouping; duplicates cannot satisfy two members.
    if len(a)!=len(b):return None
    remaining=list(b);err=0.
    for x in a:
        for i,y in enumerate(remaining):
            e=matcher(x,y)
            if e is not None:
                remaining.pop(i);err=max(err,e);break
        else:return None
    return err

def ordered_geometry_error(a,b,tr=None):
    def polygons(g):
        return [g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else []
    pa,pb=polygons(a),polygons(b)
    if not pa or not pb:return None
    def part(p,q):
        if not p or not q:return None
        shell=ring_error(p[0],q[0],tr)
        holes=matching_error(p[1:],q[1:],lambda x,y:ring_error(x,y,tr))
        return None if shell is None or holes is None else max(shell,holes)
    return matching_error(pa,pb,part)

# Reproduce the exact-sort pairing failure under sub-nanodegree x jitter.
near=[(0.0000000001,0),(0.0000000002,3),(3,3),(3,0),(0.0000000001,0)]
rounded=[(0.0000000003,0),(0.0000000001,3),(3,3),(3,0),(0.0000000003,0)]
assert max(max(abs(x-u),abs(y-v)) for (x,y),(u,v) in zip(sorted(near),sorted(rounded)))>1
assert ring_error(near,rounded)<1e-8
assert ring_error(near,rounded[::-1])<1e-8
assert ring_error(square,scramble) is None
far=[(x+2e-8,y) for x,y in square];assert ring_error(square,far) is None
assert ordered_geometry_error(p1,p2) is None
print('COUSUB_ORDERED_TOLERANCE_SELFTEST near-tie jitter reproduced; ordered vertex matching, closure, hole grouping and tolerance controls passed',flush=True)

def dump(p, obj):
    tmp = p.with_suffix(p.suffix + '.partial')
    tmp.write_text(json.dumps(obj, indent=2, sort_keys=True) + '\n')
    tmp.replace(p)
def sha(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()
def valid_zip(p, stem):
    with zipfile.ZipFile(p) as z:
        return (p.stat().st_size <= 60000000 and len(z.infolist())<=16 and
                sum(i.file_size for i in z.infolist())<=400000000 and
                all('/' not in i.filename and chr(92) not in i.filename for i in z.infolist()) and
                z.testzip() is None and all(stem + '.' + x in z.namelist() for x in ('shp','shx','dbf','prj')))
prior_manifest = json.loads((out/'manifest.json').read_text()) if offline and (out/'manifest.json').exists() else {}
prior_outputs = {r['state_fips']:r.get('output_sha256') for r in prior_manifest.get('states',[]) if r.get('geometry_status')=='reference-only'}
previous = {}
if (out/'fetch.json').exists():
    previous = {r['state_fips']:r for r in json.loads((out/'fetch.json').read_text())}
def fetch(st):
    stem = f'tl_2026_{st}_cousub'
    url = base + stem + '.zip'
    p = raw/(stem+'.zip')
    old = previous.get(st,{})
    if old.get('status') == 'zip-ok' and old.get('url') == url:
        try:
            if sha(p) == old['sha256'] == pinned[st] and valid_zip(p,stem):
                return dict(old, cache_revalidated=True)
        except (OSError,zipfile.BadZipFile): pass
    common = dict(state_fips=st,url=url,archive_index_date='2026-10-06',boundary_vintage='2026-01-01')
    if offline:
        return dict(common,status='held',reason='no valid checksum-pinned cache')
    ptmp = p.with_suffix('.partial')
    for _ in range(2):
        proc = subprocess.run(['curl','-fLsS','--connect-timeout','10','--max-time','100','--max-filesize','60000000',
                                 '-w','%{http_code} %{content_type}','-o',str(ptmp),url],capture_output=True,text=True)
        try:
            if proc.returncode != 0 or not valid_zip(ptmp,stem):
                raise ValueError('invalid ZIP')
            if sha(ptmp)!=pinned[st]: raise ValueError('source archive hash changed from v107')
            if ptmp.stat().st_size > 60_000_000:
                raise ValueError('archive limit')
            ptmp.replace(p)
            return dict(common,status='zip-ok',bytes=p.stat().st_size,sha256=sha(p),http=proc.stdout,cache_revalidated=False)
        except (OSError,ValueError,zipfile.BadZipFile): ptmp.unlink(missing_ok=True)
    return dict(common,status='held',reason='bounded download retries failed')
# Missouri completes fetch before other priority states; at most 3 concurrent requests.
fetches = [fetch(requested[0])]
with cf.ThreadPoolExecutor(max_workers=3) as pool:
    fetches.extend(pool.map(fetch,requested[1:]))
dump(out/'fetch.json',fetches)

def coords(g):
    """Compare every source vertex, retaining ring counts and polygon part counts."""
    c=g['coordinates']; poly=[c] if g['type']=='Polygon' else c if g['type']=='MultiPolygon' else None
    if poly is None: raise ValueError('nonpolygon')
    rings = [ring for part in poly for ring in part]
    vertices = [tuple(p[:2]) for ring in rings for p in ring]
    if not vertices or any(len(p)!=2 or not all(math.isfinite(v) for v in p) for p in vertices):
        raise ValueError('empty or nonfinite vertices')
    return vertices, sorted(len(r) for r in rings), len(poly)
route_path = pathlib.Path('docs/street-atlas/sources/i70-v93-cross-source.json')
route_rows = json.loads(route_path.read_text())['rows']
assert len(route_rows)==1002 and all(a['mile']<b['mile'] for a,b in zip(route_rows,route_rows[1:]))
route = LineString([(r['lon'],r['lat']) for r in route_rows])
route_points=[Point(r['lon'],r['lat']) for r in route_rows]

def build(meta):
    st=meta['state_fips']
    stats=dict(meta)
    if meta['status']!='zip-ok': return stats
    stem=f'tl_2026_{st}_cousub'; p=raw/(stem+'.zip')
    intermediate=out/(stem+'.ogr.partial.geojson')
    intermediate.unlink(missing_ok=True)
    # Separate implementation: GDAL performs actual conversion; pyshp+pyproj checks source vertices.
    subprocess.run(['ogr2ogr','-f','GeoJSON','-t_srs','EPSG:4326','-lco','RFC7946=YES','-lco','COORDINATE_PRECISION=9',
                    str(intermediate),'/vsizip/'+str(p)+'/'+stem+'.shp'],check=True,timeout=300)
    features=json.loads(intermediate.read_text())['features']
    counts=Counter(); holds=Counter(); accepted=[]; seen=set(); route_hits=set(); diagnostics=[]; max_ordered_error=0.0
    def hold(reason, **detail):
        holds[reason]+=1
        diagnostics.append(dict(geoid=id,reason=reason,**detail))
    byid={}
    for f in features:
        id=str(f.get('properties',{}).get('GEOID',''))
        if id in byid: raise ValueError('duplicate GDAL GEOID '+id)
        byid[id]=f
    with zipfile.ZipFile(p) as z:
        crs=CRS.from_wkt(z.read(stem+'.prj').decode('ascii'))
        if not crs.equals(CRS.from_epsg(4269),ignore_axis_order=True): raise ValueError('Unexpected CRS '+str(crs))
        tr=Transformer.from_crs(crs,4326,always_xy=True)
        reader=shapefile.Reader(shp=io.BytesIO(z.read(stem+'.shp')),shx=io.BytesIO(z.read(stem+'.shx')),dbf=io.BytesIO(z.read(stem+'.dbf')))
        for row in reader.iterShapeRecords():
            counts['raw_features']+=1
            prop=row.record.as_dict()
            id=str(prop.get('GEOID',''))
            if not re.fullmatch(st+r'\d{8}',id) or id!=str(prop.get('STATEFP',''))+str(prop.get('COUNTYFP',''))+str(prop.get('COUSUBFP','')) or not str(prop.get('NAME','')).strip():
                hold('bad_public_id_or_name', state=prop.get('STATEFP'), county=prop.get('COUNTYFP'), subdivision=prop.get('COUSUBFP'), name_present=bool(str(prop.get('NAME','')).strip()));continue
            if id in seen: raise ValueError('duplicate raw GEOID '+id)
            seen.add(id)
            try: f=byid[id]
            except KeyError: raise ValueError('OGR lost source GEOID '+id)
            for key in ('GEOID','STATEFP','COUNTYFP','COUSUBFP','NAME','NAMELSAD','CLASSFP','FUNCSTAT'):
                if f['properties'].get(key)!=prop.get(key): raise ValueError('attribute drift '+id+' '+key)
            try:
                a,ar,ap=coords(row.shape.__geo_interface__); b,br,bp=coords(f['geometry'])
            except (ValueError,TypeError,AttributeError,KeyError):
                hold('nonpolygon_or_nonfinite');continue
            # Preserve every source vertex and ring/part count; compare paired ordered
            # coordinates rather than lexicographic float sort/quantized signature.
            aa=sorted(a);bb=sorted(b)
            if ar!=br or ap!=bp or len(a)!=len(b):
                hold('source_geometry_count_mismatch',source_points=len(a),gdal_points=len(b),source_parts=ap,gdal_parts=bp);continue
            try:err=ordered_geometry_error(row.shape.__geo_interface__,f['geometry'],tr)
            except (ValueError,TypeError,IndexError,KeyError):
                err=None
            if err is None:
                hold('ordered_geometry_mismatch',source_points=len(a),gdal_points=len(b));continue
            max_ordered_error=max(max_ordered_error,err)
            if any(not (-180<=x<=180 and -90<=y<=90) for x,y in bb):
                hold('outside_wgs84');continue
            geom=shape(f['geometry'])
            if geom.is_empty or not geom.is_valid:
                hold('invalid_polygon',validity=explain_validity(geom));continue
            clean={'type':'Feature','id':id,'geometry':f['geometry'],
                   'properties':{k:prop.get(k) for k in ('GEOID','STATEFP','COUNTYFP','COUSUBFP','NAME','NAMELSAD','CLASSFP','FUNCSTAT','LSAD','ALAND','AWATER')}}
            accepted.append(clean);counts['accepted_features']+=1;counts['vertices']+=len(b);counts['polygon_parts']+=bp
            if st=='29' and geom.intersects(route):
                counts['i70_reference_line_intersections']+=1
                # Intersects the retained sample polyline; no legal route / road / spawn inference.
                for i,point in enumerate(route_points):
                    if geom.covers(point): route_hits.add(i)
    if counts['raw_features']!=len(features) or counts['raw_features']!=counts['accepted_features']+sum(holds.values()):
        raise ValueError('source/converted count mismatch '+st)
    dump(out/(st+'-diagnostic.json'),{'source_sha256':meta['sha256'],'counts':dict(counts),'holds':dict(holds),'held_features':diagnostics,'max_ordered_vertex_error_deg':max_ordered_error})
    if not accepted:
        intermediate.unlink()
        return dict(stats,geometry_status='held',reason='no accepted polygon geometry',counts=dict(counts),holds=dict(holds),diagnostic=st+'-diagnostic.json',runtime_mapped=0,gameplay_verified=0,new_playable_streets=0)
    target=out/(st+'.geojsonl.gz')
    tmp_target=target.with_suffix('.partial')
    with tmp_target.open('wb') as fp:
        with gzip.GzipFile(filename='',mode='wb',fileobj=fp,mtime=0) as gz:
            for f in sorted(accepted,key=lambda f:f['id']):
                gz.write((json.dumps(f,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
    tmp_target.replace(target)
    intermediate.unlink()
    return dict(stats,source_crs='EPSG:4269',output_crs='EPSG:4326',geometry_status='reference-only',
                counts=dict(counts),holds=dict(holds),max_ordered_vertex_error_deg=max_ordered_error,distinct_accepted_geoids=len(accepted),
                output=target.name,output_sha256=sha(target),i70_reference_checkpoints_covered=len(route_hits),
                runtime_mapped=0,gameplay_verified=0,new_playable_streets=0)
results=[]
for m in fetches:
    try:
        r=build(m)
    except (ValueError,RuntimeError,OSError,subprocess.SubprocessError) as ex:
        r=dict(m,geometry_status='held',reason=str(ex))
    if r.get('geometry_status')!='reference-only':
        (out/(r['state_fips']+'.geojsonl.gz')).unlink(missing_ok=True)
        (out/(f"tl_2026_{r['state_fips']}_cousub.ogr.partial.geojson")).unlink(missing_ok=True)
    if offline and (r.get('geometry_status')=='reference-only' or r['state_fips'] in prior_outputs) and r.get('output_sha256')!=prior_outputs.get(r['state_fips']):
        raise ValueError('offline output checksum drift '+r['state_fips'])
    results.append(r)
    print('COUSUB_RESULT '+json.dumps(r,sort_keys=True),flush=True)
    dump(out/'manifest.json',{'source':'U.S. Census Bureau 2026 TIGER/Line COUSUB','source_url':base,'terms':terms,
        'source_record_layout':'https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_F-S.pdf', 'release_date':'2026-10-14','boundary_vintage':'2026-01-01','attribution':'U.S. Census Bureau, 2026 TIGER/Line®; federal public-domain source.',
        'limitation':'Statistical county subdivision reference only; not legal jurisdiction, parcel ownership, access or navigation. No runtime or playable activation.',
        'route_reference_sha256':sha(route_path),'new_runtime_mapped':0,'new_gameplay_verified':0,'new_playable_streets':0,'states':results})
res={r['state_fips']:r for r in results}
with (out/'state-coverage.csv').open('w',newline='') as fp:
    wr=csv.writer(fp);wr.writerow(['state_fips','source_status','geometry_ready_distinct_geoids','runtime_mapped','gameplay_verified','new_playable_streets'])
    for st in requested:
        r=res.get(st,{})
        wr.writerow([st,r.get('geometry_status',r.get('status','not-requested')),r.get('distinct_accepted_geoids',0),0,0,0])
summary={'states_requested':len(requested),'states_downloaded':sum(r.get('status')=='zip-ok' for r in results),
         'states_geometry_validated':sum(r.get('geometry_status')=='reference-only' for r in results),
         'geoid_count':sum(r.get('distinct_accepted_geoids',0) for r in results),
         'vertices':sum(r.get('counts',{}).get('vertices',0) for r in results),
         'held_features':sum(sum(r.get('holds',{}).values()) for r in results),
         'cache_revalidated':sum(r.get('cache_revalidated',False) for r in results),
         'runtime_mapped':0,'gameplay_verified':0,'new_playable_streets':0}
dump(out/'summary.json',summary)
print('COUSUB_SUMMARY '+json.dumps(summary),flush=True)
# Held feature geometries remain excluded; incomplete archives fail the package gate.
if summary['states_geometry_validated']!=len(requested) or any(r.get('geometry_status')=='reference-only' and not r.get('distinct_accepted_geoids') for r in results): sys.exit(2)
