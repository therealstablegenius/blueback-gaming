#!/usr/bin/env python3
"""Reference-only 2026 Census COUNTY / STATE polygons, plus bounded 3-road-archive retry.
Source EPSG:4269 -> WGS84, public statistical boundaries; no legal or gameplay route inference.
Run: python acquire-admin-v108.py EVIDENCE RAW_CACHE [--offline].
"""
import sys, pathlib, json, hashlib, zipfile, subprocess, gzip, io, math, re
from collections import Counter, defaultdict
import shapefile
from pyproj import CRS,Transformer
from shapely.geometry import shape,LineString,Point
from shapely.validation import explain_validity
out=pathlib.Path(sys.argv[1]).resolve(); raw=pathlib.Path(sys.argv[2]).resolve(); offline='--offline' in sys.argv
assert out!=raw and out not in raw.parents and raw not in out.parents
out.mkdir(parents=True,exist_ok=True);raw.mkdir(parents=True,exist_ok=True)
states=set('01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split()); assert len(states)==51
territories={'60','66','69','72','78'}
source='https://www2.census.gov/geo/tiger/TIGER2026/'
terms='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
prior=json.loads((out/'manifest.json').read_text()) if offline and (out/'manifest.json').exists() else {}
prior_fetch={x['filename']:x for x in prior.get('fetch',[])}
def sha(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def dump(p,obj):
    t=p.with_suffix(p.suffix+'.partial');t.write_text(json.dumps(obj,indent=2,sort_keys=True)+'\n');t.replace(p)
def valid_zip(p,stem,cap):
    with zipfile.ZipFile(p) as z:
        return p.stat().st_size<=cap and len(z.infolist())<=16 and sum(i.file_size for i in z.infolist())<=1_300_000_000 and all('/' not in i.filename and chr(92) not in i.filename for i in z.infolist()) and z.testzip() is None and all(stem+'.'+x in z.namelist() for x in ('shp','shx','dbf','prj'))
def fetch(layer,stem,cap):
    url=source+layer+'/'+stem+'.zip';p=raw/(stem+'.zip')
    record=dict(layer=layer,filename=p.name,url=url)
    old=prior_fetch.get(p.name,{})
    if offline:
        if old.get('status')=='zip-ok' and p.exists() and sha(p)==old['sha256'] and valid_zip(p,stem,cap):return dict(old,cache_revalidated=True)
        return dict(record,status='held',reason='no pinned valid local ZIP')
    for attempt in range(2):
        tmp=p.with_suffix('.partial'); tmp.unlink(missing_ok=True)
        proc=subprocess.run(['curl','-fLsS','--connect-timeout','10','--max-time','150','--max-filesize',str(cap),'-w','%{http_code} %{content_type}','-o',str(tmp),url],capture_output=True,text=True)
        try:
            if proc.returncode or not valid_zip(tmp,stem,cap):raise ValueError('not verified ZIP')
            tmp.replace(p);return dict(record,status='zip-ok',sha256=sha(p),bytes=p.stat().st_size,http=proc.stdout,cache_revalidated=False)
        except (OSError,zipfile.BadZipFile,ValueError):
            tmp.unlink(missing_ok=True)
    return dict(record,status='held',http=proc.stdout,reason='bounded two attempts did not yield verified ZIP')
TOL=1e-8
def isclose(a,b):return max(abs(a[0]-b[0]),abs(a[1]-b[1]))<=TOL
def match_ring(a,b):
    if len(a)!=len(b) or len(a)<4 or not isclose(a[0],a[-1]) or not isclose(b[0],b[-1]):return False
    a=a[:-1];b=b[:-1];n=len(a)
    for i,x in enumerate(a):
        if isclose(x,b[0]):
            for d in (1,-1):
                if all(isclose(a[(i+d*j)%n],y) for j,y in enumerate(b)):return True
    return False
def parts(g,tr=None):
    if g['type']=='Polygon':ps=[g['coordinates']]
    elif g['type']=='MultiPolygon':ps=g['coordinates']
    else: raise ValueError('nonpolygon')
    result=[]
    for poly in ps:
        rings=[]
        for ring in poly:
            if tr:
                x,y=tr.transform([r[0] for r in ring],[r[1] for r in ring]); r=list(zip(x,y))
            else:r=[tuple(p[:2]) for p in ring]
            if len(r)<4 or not all(math.isfinite(v) and -180<=p[0]<=180 and -90<=p[1]<=90 for p in r for v in p):raise ValueError('invalid or out of range coordinate')
            rings.append(r)
        if not rings:raise ValueError('empty polygon')
        result.append(rings)
    return result
def match_set(a,b,pred):
    if len(a)!=len(b):return False
    remaining=list(b)
    for x in a:
        hit=next((i for i,y in enumerate(remaining) if pred(x,y)),None)
        if hit is None:return False
        remaining.pop(hit)
    return True
def same_topology(a,b):
    return match_set(a,b,lambda p,q:len(p)==len(q) and match_ring(p[0],q[0]) and match_set(p[1:],q[1:],match_ring))
sq=[(0,0),(3,0),(3,3),(0,3),(0,0)];reversed_sq=sq[::-1];scramble=[sq[i] for i in (0,2,1,3,0)]
assert match_ring(sq,reversed_sq) and not match_ring(sq,scramble)
shift=sq[2:-1]+sq[:2]+[sq[2]];assert match_ring(sq,shift)
perturbed=[(x+4e-9,y-4e-9) for x,y in sq];assert match_ring(sq,perturbed)
outside=[(x+2e-8,y) for x,y in sq];assert not match_ring(sq,outside)
hole=[(1,1),(2,1),(2,2),(1,2),(1,1)];other=[(4,0),(7,0),(7,3),(4,3),(4,0)]
assert not same_topology([[sq,hole],[other]],[[sq],[other,hole]])
print('ADMIN_TOPOLOGY_SELFTEST reorder/reversal/tolerance/hole assignment PASS',flush=True)
route=LineString([(r['lon'],r['lat']) for r in json.loads(pathlib.Path('docs/street-atlas/sources/i70-v93-cross-source.json').read_text())['rows']]);points=[Point(p) for p in route.coords];assert len(points)==1002
def build(meta):
    layer=meta['layer'];stem=meta['filename'][:-4];p=raw/meta['filename'];path=out/(layer.lower()+'-raw.ogr.geojsonl')
    assert meta['status']=='zip-ok'
    path.unlink(missing_ok=True)
    subprocess.run(['ogr2ogr','-f','GeoJSONSeq','-t_srs','EPSG:4326','-lco','COORDINATE_PRECISION=9',str(path),'/vsizip/'+str(p)+'/'+stem+'.shp'],check=True,timeout=300)
    bystate={s:Counter() for s in sorted(states)};seen=set();held=[];outside=Counter();handles={}; targets={};mo_hits=set();mo_intersects=[]
    def mark(st,gid,why,**details):
        bystate[st]['held']+=1;held.append(dict(state=st,geoid=gid,reason=why,**details))
    try:
        with zipfile.ZipFile(p) as z, path.open(encoding='utf8') as lines:
            crs=CRS.from_wkt(z.read(stem+'.prj').decode('ascii'));assert crs.equals(CRS.from_epsg(4269),ignore_axis_order=True)
            tr=Transformer.from_crs(crs,4326,always_xy=True)
            reader=shapefile.Reader(shp=z.open(stem+'.shp'),shx=z.open(stem+'.shx'),dbf=z.open(stem+'.dbf'))
            for r in reader.iterShapeRecords():
                line=lines.readline();assert line,'OGR output truncated'
                f=json.loads(line.lstrip(chr(30)));prop=r.record.as_dict();st=str(prop.get('STATEFP',''));gid=str(prop.get('GEOID',''))
                assert gid==str(f['properties'].get('GEOID','')),'source/OGR order or identity mismatch'
                assert gid not in seen,'duplicate GEOID';seen.add(gid)
                if st in territories:outside[st]+=1;continue
                assert st in states,'unexpected state FIPS'
                bystate[st]['raw']+=1
                expected=st+(str(prop.get('COUNTYFP','')) if layer=='COUNTY' else '')
                if gid!=expected or not re.fullmatch(r'\d{5}' if layer=='COUNTY' else r'\d{2}',gid) or not str(prop.get('NAME','')).strip():mark(st,gid,'identity');continue
                keys=['GEOID','STATEFP','NAME','NAMELSAD','ALAND','AWATER']+(['COUNTYFP'] if layer=='COUNTY' else ['STUSPS'])
                assert all(f['properties'].get(k)==prop.get(k) for k in keys),'attribute drift '+gid
                try:a=parts(r.shape.__geo_interface__,tr);b=parts(f['geometry'])
                except (ValueError,TypeError,AttributeError,KeyError):mark(st,gid,'nonpolygon_or_bounds');continue
                if not same_topology(a,b):mark(st,gid,'source_topology_mismatch',source_parts=len(a),output_parts=len(b),source_vertices=sum(len(r) for q in a for r in q),output_vertices=sum(len(r) for q in b for r in q));continue
                geom=shape(f['geometry'])
                if geom.is_empty or not geom.is_valid:mark(st,gid,'invalid_polygon',validity=explain_validity(geom));continue
                if st not in handles:
                    dest=out/(layer.lower()+'-'+st+'.geojsonl.gz');targets[st]=dest
                    fp=dest.open('wb');handles[st]=(fp,gzip.GzipFile(filename='',mode='wb',fileobj=fp,mtime=0))
                clean={'type':'Feature','id':gid,'geometry':f['geometry'],'properties':{k:prop.get(k) for k in keys}}
                handles[st][1].write((json.dumps(clean,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
                bystate[st]['accepted']+=1;bystate[st]['parts']+=len(b);bystate[st]['vertices']+=sum(len(r) for q in b for r in q)
                if st=='29' and geom.intersects(route):
                    mo_intersects.append(gid);mo_hits.update(i for i,t in enumerate(points) if geom.covers(t))
            assert not lines.readline().strip(),'OGR extra features'
    finally:
        for fp,gz in handles.values():gz.close();fp.close()
        path.unlink(missing_ok=True)
    for st,v in bystate.items():assert v['raw']==v['accepted']+v['held']
    assert len(seen)==sum(v['raw'] for v in bystate.values())+sum(outside.values())
    rows=[dict(state_fips=st,counts=dict(v),output=targets[st].name if st in targets else None,sha256=sha(targets[st]) if st in targets else None) for st,v in bystate.items()]
    return dict(layer=layer,source_sha256=meta['sha256'],source_crs='EPSG:4269',output_crs='EPSG:4326',states=rows,territories_excluded=dict(outside),held=held,accepted=sum(v['accepted'] for v in bystate.values()),raw=sum(v['raw'] for v in bystate.values()),states_with_accepted=sum(bool(v['accepted']) for v in bystate.values()),vertices=sum(v['vertices'] for v in bystate.values()),polygon_parts=sum(v['parts'] for v in bystate.values()),mo_i70_reference_intersections=mo_intersects,mo_i70_reference_points_covered=len(mo_hits))
fetches=[];layers=[]
for layer,stem,cap in [('COUNTY','tl_2026_us_county',120_000_000),('STATE','tl_2026_us_state',30_000_000)]:
    m=fetch(layer,stem,cap);fetches.append(m);print('ADMIN_FETCH '+json.dumps(m),flush=True)
    if m['status']=='zip-ok':
        try:result=build(m);layers.append(result);print('ADMIN_LAYER '+json.dumps({k:v for k,v in result.items() if k not in ('states','held')}),flush=True)
        except Exception as e:
            (out/(layer.lower()+'-raw.ogr.geojsonl')).unlink(missing_ok=True)
            for f in out.glob(layer.lower()+'-*.geojsonl.gz'): f.unlink(missing_ok=True)
            print('ADMIN_HOLD '+layer+' '+str(e),flush=True)
# Retest only previously missing 2026 road archives, not all counties. If accessible,
# checksum-pin raw ZIP only, do not count geometry or update mixed-vintage ledger until independent line replay.
for county in ('13303','32005','40067'):
    m=fetch('ROADS','tl_2026_'+county+'_roads',8_000_000);fetches.append(m);print('ROAD_RETRY '+json.dumps(m),flush=True)
    if m['status']=='zip-ok':
        # archive bytes preserved for independent future line and cross-vintage union checks
        (out/m['filename']).write_bytes((raw/m['filename']).read_bytes())
manifest=dict(source='U.S. Census Bureau 2026 TIGER/Line®',terms=terms,source_root=source,index_date='2026-10-06',source_release='2026-10-14',boundary_vintage='2026-01-01',scope='Reference-only; 50 states/DC; territories counted separately, no ownership, legal jurisdiction, routes, or gameplay inference.',fetch=fetches,layers=layers,new_playable_streets=0,runtime_mapped=0,gameplay_verified=0)
if offline:
    before={l['layer']:[(r['state_fips'],r['sha256'],r['counts']) for r in l['states']] for l in prior.get('layers',[])}
    after={l['layer']:[(r['state_fips'],r['sha256'],r['counts']) for r in l['states']] for l in layers}
    assert before==after,'offline geometry checksum or count drift'
    manifest['offline_exact_replay']=True
dump(out/'manifest.json',manifest)
(out/'README.md').write_text('Source: U.S. Census Bureau 2026 TIGER/Line®. Source attribution; statistical boundaries only, not legal land description or operational road routes.\n'+terms+'\n')
print('ADMIN_SUMMARY '+json.dumps({'layers':[{k:v for k,v in l.items() if k not in ('states','held')} for l in layers],'road_retry_usable':sum(m['layer']=='ROADS' and m['status']=='zip-ok' for m in fetches),'raw_cache_revalidated':sum(m.get('cache_revalidated',False) for m in fetches),'new_playable_streets':0}),flush=True)
# A partial reference result is retained; never declare archive-complete on missing source or held geometry.
if len(layers)!=2 or any(l['states_with_accepted']!=51 or l['held'] for l in layers):sys.exit(2)
