#!/usr/bin/env python3
"""Acquire public water reference polygons in selected I-70 counties beyond Missouri.
Inputs exact pinned national PRIMARYROADS archive and validated prior COUNTY geometry.
No route, flood, access, bridge or spawn certification, no gameplay credit.
Usage: script OUTPUT CACHE PRIOR_ADMIN [--offline].
"""
import sys,pathlib,json,hashlib,zipfile,subprocess,gzip,math,re,time,csv
from collections import Counter,defaultdict
import shapefile
from pyproj import CRS,Transformer
from shapely.geometry import shape,LineString,MultiLineString
from shapely.ops import transform,unary_union
from shapely.validation import explain_validity
out,cache,admin=(pathlib.Path(x).resolve() for x in sys.argv[1:4]);offline='--offline' in sys.argv
assert len({out,cache,admin})==3 and all(a not in b.parents for a in (out,cache,admin) for b in (out,cache,admin) if a!=b)
out.mkdir(parents=True,exist_ok=True);cache.mkdir(parents=True,exist_ok=True)
ROOT='https://www2.census.gov/geo/tiger/TIGER2026/'
TERMS='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
PRIMARY='ed7c8e47344d45ecf73694e92d5d105fe6955983733e3a57317c318f80a159ef'
COUNTY='b527c9ba7aeb8f17ef118f026eae5e5a938aa1d00b873bc32342d0dce59321c0'
STATES=['29','20','17','18','39','54','42','24','08','49'];assert len(set(STATES))==10
MAX_COUNTIES=160;MAX_TOTAL=350_000_000;PART_CAP=35_000_000
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def dump(p,data):
    tmp=p.with_suffix(p.suffix+'.partial');tmp.write_text(json.dumps(data,sort_keys=True,indent=2)+'\n');tmp.replace(p)
def zip_ok(p,stem,cap):
    with zipfile.ZipFile(p) as z:
        return p.stat().st_size<=cap and len(z.infolist())<=16 and sum(i.file_size for i in z.infolist())<=800_000_000 and all('/' not in i.filename and chr(92) not in i.filename for i in z.infolist()) and z.testzip() is None and all(stem+'.'+x in z.namelist() for x in ('shp','shx','dbf','prj'))
prior=json.loads((out/'manifest.json').read_text()) if offline else {}
old={x['filename']:x for x in prior.get('fetch',[])}
def fetch(layer,stem,cap,pin=None):
    url=ROOT+layer+'/'+stem+'.zip';p=cache/(stem+'.zip');base=dict(layer=layer,filename=p.name,url=url)
    if offline:
        o=old.get(p.name,{})
        if o.get('status')=='zip-ok':
            assert p.exists() and sha(p)==o['sha256'] and zip_ok(p,stem,cap)
            if pin:assert o['sha256']==pin
            return {**o,'cache_revalidated':True}
        return o or {**base,'status':'held','reason':'not acquired in pinned run'}
    for k in range(2):
        tmp=p.with_suffix('.partial');tmp.unlink(missing_ok=True)
        time.sleep(1.0)
        c=subprocess.run(['curl','-fLsS','--connect-timeout','10','--max-time','90','--max-filesize',str(cap),'-w','%{http_code} %{content_type}','-o',str(tmp),url],capture_output=True,text=True)
        try:
            if c.returncode or not zip_ok(tmp,stem,cap):raise ValueError('not validated ZIP')
            h=sha(tmp)
            if pin and h!=pin:raise ValueError('source checksum changed')
            tmp.replace(p)
            return dict(base,status='zip-ok',sha256=h,bytes=p.stat().st_size,http=c.stdout,cache_revalidated=False)
        except (OSError,ValueError,zipfile.BadZipFile):tmp.unlink(missing_ok=True)
    return dict(base,status='held',http=c.stdout,reason='bounded retry failed ZIP/checksum gate')
def readshape(z,stem):
    crs=CRS.from_wkt(z.read(stem+'.prj').decode('ascii'))
    assert crs.equals(CRS.from_epsg(4269),ignore_axis_order=True)
    return shapefile.Reader(shp=z.open(stem+'.shp'),shx=z.open(stem+'.shx'),dbf=z.open(stem+'.dbf')),crs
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

# Recover already validated county geometry from exact prior artifact, no duplicate COUNTY download.
am=json.loads((admin/'manifest.json').read_text());assert am['offline_exact_replay']
county=next(x for x in am['layers'] if x['layer']=='COUNTY')
assert county['source_sha256']==COUNTY and county['accepted']==3144 and not county['held']
pmeta=fetch('PRIMARYROADS','tl_2026_us_primaryroads',65_000_000,PRIMARY)
assert pmeta['status']=='zip-ok',pmeta
p=cache/pmeta['filename'];to_metric=Transformer.from_crs(4326,5070,always_xy=True).transform
raw_metric=Transformer.from_crs(4269,5070,always_xy=True).transform
selected=[];names=Counter();excluded_names=Counter();seen=set()
pattern=re.compile(r'^(?:I|INTERSTATE(?: HIGHWAY| HWY)?)[ -]*70(?:[ -]+(?:EAST|WEST|E|W))?$',re.I)
with zipfile.ZipFile(p) as z:
    reader,crs=readshape(z,p.stem)
    for r in reader.iterShapeRecords():
        a=r.record.as_dict();name=str(a.get('FULLNAME') or '').strip()
        if not pattern.fullmatch(name):
            if re.search(r'(?:^|\b)(?:I|Interstate)[ -]*70(?:\b|$)',name,re.I):excluded_names[name]+=1
            continue
        assert a.get('MTFCC')=='S1100' and a.get('RTTYP')=='I',(name,a.get('MTFCC'),a.get('RTTYP'))
        gid=str(a.get('LINEARID') or '').strip();assert gid and gid not in seen;seen.add(gid)
        g=shape(r.shape.__geo_interface__)
        assert not g.is_empty and g.is_valid and g.geom_type in ('LineString','MultiLineString')
        m=transform(raw_metric,g);assert m.length>0
        selected.append((gid,m));names[name]+=1
assert selected,'No exact named I-70 primary geometry; do not substitute guessed route'
# County selection is independent of playable boundaries. 1km overlap includes nearby counties.
route=unary_union([g for _,g in selected]);band=route.buffer(1000)
selection=[]
for st in STATES:
    row=next(x for x in county['states'] if x['state_fips']==st);src=admin/row['output'];assert sha(src)==row['sha256']
    n=0
    with gzip.open(src,'rt') as f:
        for line in f:
            x=json.loads(line);g=transform(to_metric,shape(x['geometry']));gid=x['id'];assert gid.startswith(st)
            if not g.intersects(band):continue
            overlap=g.intersection(route).length
            selection.append(dict(fips=gid,county=x['properties']['NAMELSAD'],state=st,source_line_intersection_m=round(overlap,3),buffer_only=overlap<=0,prior_missouri=st=='29'));n+=1
    assert n>0,'no I-70 reference county in '+st
selection.sort(key=lambda x:(STATES.index(x['state']),x['buffer_only'],x['fips']))
assert len({s['fips'] for s in selection})==len(selection)
print('I70_SELECTION '+json.dumps(dict(counties=len(selection),by_state=dict(Counter(x['state'] for x in selection)),named_source_ids=len(seen),name_counts=names,excluded_name_variants=excluded_names,union_length_km=route.length/1000)),flush=True)
allowed={'H2030','H2040','H2051','H3010','H3020'}
sensitive=re.compile(r'\b(?:treatment|sewage|wastewater|nuclear|military|prison|detention|refinery|chemical plant)\b',re.I)
def build(meta):
    stem=meta['filename'][:-4];p=cache/meta['filename'];fips=stem.split('_')[2]
    seq=out/(fips+'.ogr.tmp');seq.unlink(missing_ok=True)
    subprocess.run(['ogr2ogr','-f','GeoJSONSeq','-t_srs','EPSG:4326','-lco','COORDINATE_PRECISION=9',str(seq),'/vsizip/'+str(p)+'/'+stem+'.shp'],check=True,timeout=180)
    dest=out/(fips+'.geojsonl.gz');c=Counter();holds=[];ids=set();allids=set();near=set();cl=Counter()
    try:
        with zipfile.ZipFile(p) as z,seq.open() as lines,dest.open('wb') as buf,gzip.GzipFile(filename='',mode='wb',fileobj=buf,mtime=0) as gz:
            reader,crs=readshape(z,stem);tr=Transformer.from_crs(crs,4326,always_xy=True)
            for i,r in enumerate(reader.iterShapeRecords()):
                raw=lines.readline();assert raw,'OGR output truncated';f=json.loads(raw.lstrip(chr(30)));a=r.record.as_dict();b=f['properties']
                hid=str(a.get('HYDROID') or '').strip();cls=str(a.get('MTFCC') or '').strip();name=str(a.get('FULLNAME') or '').strip()
                c['raw']+=1;cl[cls]+=1
                if hid:allids.add(hid)
                assert str(b.get('HYDROID') or '').strip()==hid and str(b.get('MTFCC') or '').strip()==cls and str(b.get('FULLNAME') or '').strip()==name,'reader attribute mismatch'
                why=None
                if cls not in allowed or sensitive.search(name):why='excluded_water_class_or_name'
                elif not hid or hid in ids:why='missing_or_duplicate_HYDROID'
                else:
                    try:
                        aa=parts(r.shape.__geo_interface__,tr);bb=parts(f['geometry']);g=shape(f['geometry'])
                        if not same_topology(aa,bb):why='dual_reader_ring_mismatch'
                        elif g.is_empty or not g.is_valid:why='invalid_polygon'
                    except (ValueError,TypeError,AttributeError,KeyError):why='invalid_geometry'
                if why:
                    c['held']+=1;holds.append(dict(fid=i,hydroid=hid,mtfcc=cls,reason=why));continue
                ids.add(hid);c['accepted']+=1;c['vertices']+=sum(len(r) for q in bb for r in q);c['polygon_parts']+=len(bb)
                c['source_awater_m2']+=int(a.get('AWATER') or 0)
                metric=transform(to_metric,g)
                if metric.intersects(band) and metric.intersection(band).area>0:near.add(hid)
                item=dict(type='Feature',id=hid,geometry=f['geometry'],properties=dict(county_fips=fips,source_fid=i,MTFCC=cls,FULLNAME=name,AWATER=int(a.get('AWATER') or 0),within_i70_1km_reference=hid in near))
                gz.write((json.dumps(item,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
            assert not lines.readline().strip()
    finally:seq.unlink(missing_ok=True)
    assert c['raw']==c['accepted']+c['held']
    return dict(fips=fips,source=meta,counts=dict(c),class_counts=dict(cl),held=holds,accepted_ids=sorted(ids),raw_ids=len(allids),band_ids=sorted(near),output=dest.name,output_sha256=sha(dest),output_bytes=dest.stat().st_size)
fetches=[pmeta];results=[];held_archives=[];total=pmeta['bytes'];requested=0
for row in selection:
    if row['prior_missouri']:continue
    fips=row['fips']
    if requested>=MAX_COUNTIES or MAX_TOTAL-total<1_000_000:
        held_archives.append(dict(fips=fips,reason='bounded batch deferred'));continue
    requested+=1;meta=fetch('AREAWATER','tl_2026_'+fips+'_areawater',min(PART_CAP,MAX_TOTAL-total));fetches.append(meta)
    if meta['status']!='zip-ok':
        held_archives.append(dict(fips=fips,reason=meta['reason']));continue
    total+=meta['bytes']
    try:r=build(meta)
    except Exception as e:
        (out/(fips+'.geojsonl.gz')).unlink(missing_ok=True);held_archives.append(dict(fips=fips,reason='geometry replay failure: '+str(e)));continue
    results.append(r);print('WATER_COUNTY '+json.dumps(dict(fips=fips,counts=r['counts'],band_ids=len(r['band_ids']),sha256=r['output_sha256'])),flush=True)
by_state=defaultdict(Counter);overall=Counter();ids=set();bandids=set();assoc=Counter()
for r in results:
    c=Counter(r['counts']);c['archives']=1;overall.update(c);by_state[r['fips'][:2]].update(c);ids.update(r['accepted_ids']);bandids.update(r['band_ids']);assoc.update(r['accepted_ids'])
summary=dict(overall,county_selected=len(selection),mo_already_acquired=sum(x['prior_missouri'] for x in selection),requested=requested,accepted_archives=len(results),held_archives=len(held_archives),distinct_accepted_hydroids=len(ids),cross_county_hydroids=sum(v>1 for v in assoc.values()),i70_1km_distinct_hydroids=len(bandids),i70_1km_associations=sum(len(r['band_ids']) for r in results),states_with_water=len(by_state),raw_bytes=total,new_playable_street_ids=0,runtime_mapped=0,gameplay_verified=0)
for r in results:
    r['distinct_accepted_hydroids']=len(r.pop('accepted_ids'));r['i70_1km_hydroids']=len(r.pop('band_ids'))
manifest=dict(version=109,source='US Census Bureau 2026 TIGER/Line®',source_root=ROOT,terms=TERMS,source_archive_index_date='2026-10-06',source_release='2026-10-14',source_crs='EPSG:4269',output_crs='EPSG:4326',distance_crs='EPSG:5070',distance_scope='1km source-name corridor context; not route coverage or road/bridge access',county_source_sha256=COUNTY,county_artifact=18122754570,primary_source_sha256=PRIMARY,named_primary_road_ids=len(seen),names=dict(names),excluded_name_variants=dict(excluded_names),route_union_length_km=route.length/1000,selection=selection,fetch=fetches,counties=results,held_archives=held_archives,by_state={k:dict(v) for k,v in sorted(by_state.items())},summary=summary)
if offline:
    assert summary==prior['summary']
    assert [(r['fips'],r['output_sha256'],r['counts']) for r in results]==[(r['fips'],r['output_sha256'],r['counts']) for r in prior['counties']]
    assert selection==prior['selection'] and held_archives==prior['held_archives']
    manifest['offline_exact_replay']=True
dump(out/'manifest.json',manifest)
with (out/'county-coverage.csv').open('w') as f:
    w=csv.writer(f);w.writerow(['county_fips','accepted','held','vertices','polygon_parts','i70_1km_hydroids','source_sha256','output_sha256'])
    for r in results:
        c=r['counts'];w.writerow([r['fips'],c.get('accepted',0),c.get('held',0),c.get('vertices',0),c.get('polygon_parts',0),r['i70_1km_hydroids'],r['source']['sha256'],r['output_sha256']])
(out/'README.md').write_text('U.S. Census Bureau 2026 TIGER/Line® public reference water geometry; source names and IDs, no endorsement, access, flood, legal, route, bridge or gameplay assertion. '+TERMS+'\n')
print('I70_WATER_SUMMARY '+json.dumps(summary),flush=True)
assert results,'no validated water archive'
