#!/usr/bin/env python3
"""Bounded TIGER/Line 2026 PLACE reference acquisition; no runtime map activation.
Run from repository root: python .../acquire-place-v104.py OUTPUT [--offline].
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
raw = out / 'raw'
raw.mkdir(parents=True, exist_ok=True)
offline = '--offline' in sys.argv
base = 'https://www2.census.gov/geo/tiger/TIGER2026/PLACE/'
terms = 'https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
# Missouri first; remaining states crossed by I-70. No road layer duplicated.
requested = ['29','20','08','49','17','18','39','42','54','24']
all_states = '01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split()
def dump(p, obj):
    tmp = p.with_suffix(p.suffix + '.partial')
    tmp.write_text(json.dumps(obj, indent=2, sort_keys=True) + '\n')
    tmp.replace(p)
def sha(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()
def valid_zip(p, stem):
    with zipfile.ZipFile(p) as z:
        return z.testzip() is None and all(stem + '.' + x in z.namelist() for x in ('shp','shx','dbf','prj'))
prior_manifest = json.loads((out/'manifest.json').read_text()) if offline and (out/'manifest.json').exists() else {}
prior_outputs = {r['state_fips']:r.get('output_sha256') for r in prior_manifest.get('states',[]) if r.get('geometry_status')=='reference-only'}
previous = {}
if (out/'fetch.json').exists():
    previous = {r['state_fips']:r for r in json.loads((out/'fetch.json').read_text())}
def fetch(st):
    stem = f'tl_2026_{st}_place'
    url = base + stem + '.zip'
    p = raw/(stem+'.zip')
    old = previous.get(st,{})
    if old.get('status') == 'zip-ok' and old.get('url') == url:
        try:
            if sha(p) == old['sha256'] and valid_zip(p,stem):
                return dict(old, cache_revalidated=True)
        except (OSError,zipfile.BadZipFile): pass
    common = dict(state_fips=st,url=url,archive_index_date='2026-10-06',boundary_vintage='2026-01-01')
    if offline:
        return dict(common,status='held',reason='no valid checksum-pinned cache')
    ptmp = p.with_suffix('.partial')
    for _ in range(2):
        proc = subprocess.run(['curl','-fLsS','--connect-timeout','10','--max-time','50','--max-filesize','20000000',
                                 '-w','%{http_code} %{content_type}','-o',str(ptmp),url],capture_output=True,text=True)
        try:
            if proc.returncode != 0 or not valid_zip(ptmp,stem):
                raise ValueError('invalid ZIP')
            if ptmp.stat().st_size > 20_000_000:
                raise ValueError('archive limit')
            ptmp.replace(p)
            return dict(common,status='zip-ok',bytes=p.stat().st_size,sha256=sha(p),http=proc.stdout,cache_revalidated=False)
        except (OSError,ValueError,zipfile.BadZipFile): ptmp.unlink(missing_ok=True)
    return dict(common,status='held',reason='bounded download retries failed')
# First state completes its own fetch before other states, then at most 3 concurrent requests.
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
    stem=f'tl_2026_{st}_place'; p=raw/(stem+'.zip')
    intermediate=out/(stem+'.ogr.partial.geojson')
    intermediate.unlink(missing_ok=True)
    # Separate implementation: GDAL performs actual conversion; pyshp+pyproj checks source vertices.
    subprocess.run(['ogr2ogr','-f','GeoJSON','-t_srs','EPSG:4326','-lco','RFC7946=YES','-lco','COORDINATE_PRECISION=9',
                    str(intermediate),'/vsizip/'+str(p)+'/'+stem+'.shp'],check=True,timeout=150)
    features=json.loads(intermediate.read_text())['features']
    counts=Counter(); holds=Counter(); accepted=[]; seen=set(); route_hits=set()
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
            if not re.fullmatch(st+r'\d{5}',id) or not str(prop.get('NAME','')).strip():
                holds['bad_public_id_or_name']+=1;continue
            if id in seen: raise ValueError('duplicate raw GEOID '+id)
            seen.add(id)
            try: f=byid[id]
            except KeyError: raise ValueError('OGR lost source GEOID '+id)
            for key in ('GEOID','NAME','NAMELSAD','CLASSFP','FUNCSTAT'):
                if f['properties'].get(key)!=prop.get(key): raise ValueError('attribute drift '+id+' '+key)
            try:
                a,ar,ap=coords(row.shape.__geo_interface__); b,br,bp=coords(f['geometry'])
            except (ValueError,TypeError,AttributeError,KeyError):
                holds['nonpolygon_or_nonfinite']+=1;continue
            # RFC7946 may reverse ring winding, not add/remove source edges.
            ax,ay=tr.transform([v[0] for v in a],[v[1] for v in a]); aa=sorted(zip(ax,ay)); bb=sorted(b)
            if ar!=br or ap!=bp or len(aa)!=len(bb) or any(max(abs(x-u),abs(y-v))>1e-8 for (x,y),(u,v) in zip(aa,bb)):
                holds['source_geometry_mismatch']+=1;continue
            if any(not (-180<=x<=180 and -90<=y<=90) for x,y in bb):
                holds['outside_wgs84']+=1;continue
            geom=shape(f['geometry'])
            if geom.is_empty or not geom.is_valid:
                holds['invalid_polygon']+=1;continue
            clean={'type':'Feature','id':id,'geometry':f['geometry'],
                   'properties':{k:prop.get(k) for k in ('GEOID','NAME','NAMELSAD','CLASSFP','FUNCSTAT','LSAD','ALAND','AWATER')}}
            accepted.append(clean);counts['accepted_features']+=1;counts['vertices']+=len(b);counts['polygon_parts']+=bp
            if st=='29' and geom.intersects(route):
                counts['i70_reference_line_intersections']+=1
                # Intersects the retained sample polyline; no legal route / road / spawn inference.
                for i,point in enumerate(route_points):
                    if geom.covers(point): route_hits.add(i)
    if counts['raw_features']!=len(features) or counts['raw_features']!=counts['accepted_features']+sum(holds.values()):
        raise ValueError('source/converted count mismatch '+st)
    target=out/(st+'.geojsonl.gz')
    with target.open('wb') as fp:
        with gzip.GzipFile(filename='',mode='wb',fileobj=fp,mtime=0) as gz:
            for f in sorted(accepted,key=lambda f:f['id']):
                gz.write((json.dumps(f,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
    intermediate.unlink()
    return dict(stats,source_crs='EPSG:4269',output_crs='EPSG:4326',geometry_status='reference-only',
                counts=dict(counts),holds=dict(holds),distinct_accepted_geoids=len(accepted),
                output=target.name,output_sha256=sha(target),i70_reference_checkpoints_covered=len(route_hits),
                runtime_mapped=0,gameplay_verified=0,new_playable_streets=0)
results=[]
for m in fetches:
    try:
        r=build(m)
    except (ValueError,RuntimeError,OSError,subprocess.SubprocessError) as ex:
        r=dict(m,geometry_status='held',reason=str(ex))
    if offline and r.get('geometry_status')=='reference-only' and r.get('output_sha256')!=prior_outputs.get(r['state_fips']):
        raise ValueError('offline output checksum drift '+r['state_fips'])
    results.append(r)
    print('PLACE_RESULT '+json.dumps(r,sort_keys=True),flush=True)
    dump(out/'manifest.json',{'source':'U.S. Census Bureau 2026 TIGER/Line PLACE','source_url':base,'terms':terms,
        'release_date':'2026-10-14','boundary_vintage':'2026-01-01','attribution':'U.S. Census Bureau, 2026 TIGER/Line; federal public-domain source.',
        'limitation':'Statistical boundary reference only; no legal jurisdiction or ownership designation, no street/route or gameplay activation.',
        'route_reference_sha256':sha(route_path),'new_runtime_mapped':0,'new_gameplay_verified':0,'new_playable_streets':0,'states':results})
res={r['state_fips']:r for r in results}
with (out/'state-coverage.csv').open('w',newline='') as fp:
    wr=csv.writer(fp);wr.writerow(['state_fips','source_status','geometry_ready_distinct_geoids','runtime_mapped','gameplay_verified','new_playable_streets'])
    for st in all_states:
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
print('PLACE_SUMMARY '+json.dumps(summary),flush=True)
# Held feature geometries remain excluded; incomplete archives fail the package gate.
if summary['states_geometry_validated']!=len(requested): sys.exit(2)
