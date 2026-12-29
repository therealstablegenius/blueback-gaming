#!/usr/bin/env python3
"""TIGER/Line 2026 screened POINTLM reference points. Reserve only.
Run from repo root: acquire-pointlm-v106.py OUTPUT RAW_CACHE [--offline]
Raw archives can contain sensitive or private classes; never upload RAW_CACHE.
Reference geography, not directions, public access, entrances, spawns, or routes.
"""
import concurrent.futures as cf
import gzip, hashlib, io, json, math, pathlib, re, subprocess, sys, zipfile
from collections import Counter, defaultdict
from itertools import zip_longest
import fiona
from fiona.transform import transform as gdal_transform
import shapefile
from pyproj import CRS, Transformer
from shapely.geometry import Point, LineString

out=pathlib.Path(sys.argv[1]).resolve()
raw=pathlib.Path(sys.argv[2]).resolve()
if out==raw or out in raw.parents or raw in out.parents:
    raise ValueError('raw source must be isolated from artifact tree')
out.mkdir(parents=True,exist_ok=True)
raw.mkdir(parents=True,exist_ok=True)
offline='--offline' in sys.argv
base='https://www2.census.gov/geo/tiger/TIGER2026/POINTLM/'
terms='https://www2.census.gov/geo/tiger/TIGER2026/Documentation/'
classification='https://www.census.gov/library/reference/code-lists/mt-feature-class-codes.html'
states='29 01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split()
assert len(states)==len(set(states))==51
# Only named natural summits, monuments, libraries and public park classes.
# Exclude quasi-public/private parks, schools, all critical infrastructure and
# other facility classes, even when the source supplies an exact point.
allowed={'C3022','C3078','K2181','K2184','K2185','K2186','K2187','K2188','K2195'}
denied=re.compile(r'\b(?:private|residen(?:ce|tial)|home of|house of|military|arsenal|barracks|munition|air force|naval|army|prison|penitentiary|correction(?:al|s)?|detention|jail|restricted|police|sheriff|power plant|substation|water treatment|nuclear|school|hospital|clinic|shelter|cemetery|burial)\b',re.I)
def eligible(name,mtfcc):
    return mtfcc in allowed and bool(name and name.strip()) and not denied.search(name)
assert eligible('Library of Congress','K2195')
assert not eligible('Private Park','K2184') and not eligible('School Library','K2195')
assert not eligible('Public-looking name','K9999') and not eligible('','K2195')

def dump(p, a):
    tmp=p.with_suffix(p.suffix+'.partial')
    tmp.write_text(json.dumps(a,indent=2,sort_keys=True,ensure_ascii=False)+'\n',encoding='utf-8')
    tmp.replace(p)
def sha(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def valid_zip(p,stem):
    # Bound compressed and expanded sizes; reject ZIP member paths and CRC corruption.
    if p.stat().st_size>12_000_000:return False
    with zipfile.ZipFile(p) as z:
        infos=z.infolist()
        return (len(infos)<=16 and sum(i.file_size for i in infos)<=100_000_000
            and all('/' not in i.filename and '\\' not in i.filename for i in infos)
            and all(stem+'.'+e in z.namelist() for e in ('shp','shx','dbf','prj'))
            and z.testzip() is None)
pin=raw/'fetch.json'
prev={r['state_fips']:r for r in json.loads(pin.read_text())} if pin.exists() else {}
online_manifest=json.loads((out/'manifest.json').read_text()) if offline and (out/'manifest.json').exists() else None
if offline and not online_manifest: raise ValueError('offline replay requires prior manifest')
def fetch(st):
    stem=f'tl_2026_{st}_pointlm'
    url=base+stem+'.zip'; p=raw/(stem+'.zip')
    common=dict(state_fips=st,url=url,archive_index_date='2026-10-06')
    old=prev.get(st,{})
    try:
        if old.get('status')=='zip-ok' and old.get('url')==url and sha(p)==old['sha256'] and valid_zip(p,stem):
            return old
    except (OSError,zipfile.BadZipFile): pass
    if offline:return dict(common,status='held',reason='missing checksum-pinned cache')
    tmp=p.with_suffix('.partial')
    for _ in range(2):
        try:
            r=subprocess.run(['curl','-fLsS','--connect-timeout','10','--max-time','50','--max-filesize','12000000','-o',str(tmp),url],capture_output=True)
            if r.returncode or not valid_zip(tmp,stem):raise ValueError('invalid archive')
            tmp.replace(p)
            return dict(common,status='zip-ok',bytes=p.stat().st_size,sha256=sha(p))
        except (ValueError,OSError,zipfile.BadZipFile):tmp.unlink(missing_ok=True)
    return dict(common,status='held',reason='two bounded retries failed')
def norm(v):return str(v or '').strip()
keys=('POINTID','STATEFP','ANSICODE','FULLNAME','MTFCC')
tr=Transformer.from_crs(4269,4326,always_xy=True)
utm=Transformer.from_crs(4326,26915,always_xy=True)
route_path=pathlib.Path('docs/street-atlas/sources/i70-v93-cross-source.json')
route_rows=json.loads(route_path.read_text())['rows']
assert len(route_rows)==1002 and len({r['mile'] for r in route_rows})==1002
route=LineString([utm.transform(r['lon'],r['lat']) for r in sorted(route_rows,key=lambda r:r['mile'])])
assert route.is_valid and route.length>0
def segment_distance(p,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1];l2=dx*dx+dy*dy
    t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2)) if l2 else 0
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
assert segment_distance((3,4),(0,0),(6,0))==4 and segment_distance((0,3),(4,0),(4,3))==4
route_segments=list(zip(route.coords,list(route.coords)[1:]))

def screen(meta):
    st=meta['state_fips'];counts=Counter(); classes=Counter(); byid={}; conflict=set()
    result=dict(meta)
    if meta['status']!='zip-ok':return result,{}
    stem=f'tl_2026_{st}_pointlm';p=raw/(stem+'.zip')
    try:
        with zipfile.ZipFile(p) as z:
            crs=CRS.from_wkt(z.read(stem+'.prj').decode('ascii'))
            if not crs.equals(CRS.from_epsg(4269),ignore_axis_order=True):
                raise ValueError('unexpected CRS')
            reader=shapefile.Reader(shp=io.BytesIO(z.read(stem+'.shp')),shx=io.BytesIO(z.read(stem+'.shx')),dbf=io.BytesIO(z.read(stem+'.dbf')),encoding='utf-8')
            # Fiona/GDAL parses the same untouched archive independently.
            with fiona.open(f'zip://{p}!{stem}.shp',encoding='UTF-8') as ds:
                if not CRS.from_wkt(ds.crs_wkt).equals(crs,ignore_axis_order=True):
                    raise ValueError('CRS reader mismatch')
                for a,b in zip_longest(reader.iterShapeRecords(),ds):
                    if a is None or b is None:raise ValueError('reader row count mismatch')
                    counts['raw_rows']+=1
                    props={k:norm(a.record.as_dict().get(k)) for k in keys}
                    check={k:norm(b.properties.get(k)) for k in keys}
                    if props!=check:raise ValueError('attribute reader mismatch')
                    code=props['MTFCC'];name=props['FULLNAME'];id=props['POINTID']
                    if not eligible(name,code):
                        counts['excluded_class_or_name']+=1;continue
                    if (not re.fullmatch(r'\d{1,22}',id) or props['STATEFP']!=st or
                        a.shape.shapeType!=shapefile.POINT or len(a.shape.points)!=1 or
                        not b.geometry or b.geometry.type!='Point'):
                        counts['held_bad_id_state_or_geometry']+=1;continue
                    x,y=a.shape.points[0]; bx,by=b.geometry.coordinates
                    if (x,y)!=(bx,by):raise ValueError('raw point reader mismatch')
                    if not(-180<=x<=180 and -90<=y<=90):counts['held_invalid_coordinate']+=1;continue
                    gx,gy=tr.transform(x,y)
                    xx,yy=gdal_transform(ds.crs_wkt,'EPSG:4326',[bx],[by])
                    if not all(map(math.isfinite,[gx,gy,xx[0],yy[0]])) or not(-180<=gx<=180 and -90<=gy<=90):
                        counts['held_invalid_coordinate']+=1;continue
                    if max(abs(gx-xx[0]),abs(gy-yy[0]))>1e-7:
                        counts['held_transform_mismatch']+=1;continue
                    rec=dict(source_id=id,name=name,mtfcc=code,ansicode=props['ANSICODE'],
                        source_nad83_xy=[x,y],wgs84_lon_lat=[round(gx,8),round(gy,8)])
                    counts['dual_reader_valid_rows']+=1
                    if id in byid:
                        if byid[id]!=rec:conflict.add(id)
                        else:counts['same_id_duplicate_rows']+=1
                    else:byid[id]=rec
            reader.close()
        for id in conflict:byid.pop(id,None)
        counts['held_conflicting_ids']=len(conflict)
        for r in byid.values():classes[r['mtfcc']]+=1
        result.update(status='reference-screened',counts=dict(counts),class_counts=dict(classes))
        return result,byid
    except Exception as exc:
        # No raw name, coordinate, or other unsupported record is logged.
        result.update(status='held',reason='dual-reader validation failed: '+type(exc).__name__,counts=dict(counts))
        return result,{}

# Missouri completes fetch and screening before all other states; no new service spend.
first=fetch(states[0]); fetched=[first]; results=[screen(first)]
with cf.ThreadPoolExecutor(max_workers=3) as worker:
    fetched.extend(worker.map(fetch,states[1:]))
dump(pin,fetched)
for meta in fetched[1:]:results.append(screen(meta))
global_ids={}; associations=defaultdict(set); conflict=set()
for meta,records in results:
    for id,r in records.items():
        if id in global_ids and global_ids[id]!=r:conflict.add(id)
        else:global_ids[id]=r
        associations[id].add(meta['state_fips'])
for id in conflict:
    global_ids.pop(id,None);associations.pop(id,None)
for meta,records in results:
    st=meta['state_fips']
    if meta['status']!='reference-screened':continue
    path=out/f'{st}-pointlm-v106.jsonl.gz'
    kept=[dict(r,state_fips=st,state_associations=sorted(associations[id]),source_url=meta['url'],
              source_archive_sha256=meta['sha256'],source_date=meta['archive_index_date'],
              status='reference-only; access unverified') for id,r in sorted(records.items()) if id in global_ids]
    corridor=0
    if st=='29':
        for r in kept:
            p=utm.transform(*r['wgs84_lon_lat'])
            d=Point(p).distance(route)
            dd=min(segment_distance(p,a,b) for a,b in route_segments)
            if abs(d-dd)>1e-6:raise ValueError('I70 independent distance mismatch')
            if d<=3000:
                r['i70_reference_offset_m']=round(d,3)
                corridor+=1
        meta['i70_reference_context_within_3km']=corridor
    with path.open('wb') as fp:
        with gzip.GzipFile(filename='',fileobj=fp,mode='wb',mtime=0) as f:
            for row in kept:f.write((json.dumps(row,sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n').encode())
    meta.update(geometry_status='reference-only',accepted_state_associations=len(kept),
        held_cross_state_conflicts=sum(id in conflict for id in records),output=path.name,output_sha256=sha(path))
    print('POINTLM_RESULT '+json.dumps(meta,sort_keys=True),flush=True)
for meta,_ in results:
    if meta['status']!='reference-screened':print('POINTLM_RESULT '+json.dumps(meta,sort_keys=True),flush=True)
summary=dict(state_archives_requested=51,archives_checksum_valid=sum(m['status']=='zip-ok' for m in fetched),
    state_archives_screened=sum(m['status']=='reference-screened' for m,_ in results),
    distinct_reference_point_ids=len(global_ids),state_associations=sum(len(v) for v in associations.values()),
    held_cross_state_conflicting_ids=len(conflict),class_counts=dict(Counter(x['mtfcc'] for x in global_ids.values())),
    mo_state_associations=results[0][0].get('accepted_state_associations',0),
    mo_i70_reference_context_within_3km=results[0][0].get('i70_reference_context_within_3km',0),
    runtime_mapped=0,gameplay_verified=0,new_playable_streets=0,spawn_eligible=0)
manifest=dict(version='v106',source='US Census Bureau TIGER/Line 2026 POINTLM',source_index=base,terms=terms,
    classification=classification,license='US Census Bureau public domain data; credit TIGER/Line 2026',
    source_crs='NAD83 EPSG:4269',output_crs='WGS84 EPSG:4326; longitude, latitude; precision not positional accuracy',
    allowed_mtfcc=sorted(allowed),i70_reference_sha256=sha(route_path),summary=summary,states=[m for m,_ in results])
if offline:
    if manifest!=online_manifest:raise ValueError('offline manifest/geometry hash mismatch')
    print('POINTLM_OFFLINE_REPLAY EXACT',flush=True)
dump(out/'manifest.json',manifest)
print('POINTLM_SUMMARY '+json.dumps(summary,sort_keys=True),flush=True)
if summary['state_archives_screened']!=51:sys.exit(2)
