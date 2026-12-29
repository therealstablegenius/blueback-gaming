#!/usr/bin/env python3
"""National Census public railway line reference; no runtime integration or access/route/safety claims."""
import sys,pathlib,json,hashlib,zipfile,subprocess,gzip,math,re,time,csv
from collections import Counter,defaultdict
import shapefile
from pyproj import CRS,Transformer
from shapely.geometry import shape
from shapely.ops import transform,unary_union
out,cache,admin=(pathlib.Path(x).resolve() for x in sys.argv[1:4]);offline='--offline' in sys.argv
assert len({out,cache,admin})==3 and all(a not in b.parents for a in (out,cache,admin) for b in (out,cache,admin) if a!=b)
out.mkdir(parents=True,exist_ok=True);cache.mkdir(parents=True,exist_ok=True)
ROOT='https://www2.census.gov/geo/tiger/TIGER2026/'
TERMS='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
PRIMARY='ed7c8e47344d45ecf73694e92d5d105fe6955983733e3a57317c318f80a159ef'
COUNTY='b527c9ba7aeb8f17ef118f026eae5e5a938aa1d00b873bc32342d0dce59321c0'
STATES=['29','20','17','18','39','54','42','24','08','49'];assert len(set(STATES))==10
MAX_COUNTIES=160;MAX_TOTAL=450_000_000;PART_CAP=35_000_000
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
def parts(g,tr=None):
    if g['type']=='LineString':ps=[g['coordinates']]
    elif g['type']=='MultiLineString':ps=g['coordinates']
    else:raise ValueError('nonlinear')
    result=[]
    for part in ps:
        if tr:
            x,y=tr.transform([p[0] for p in part],[p[1] for p in part]);part=list(zip(x,y))
        else:part=[tuple(p[:2]) for p in part]
        if len(part)<2 or not all(math.isfinite(v) and -180<=p[0]<=180 and -90<=p[1]<=90 for p in part for v in p):raise ValueError('invalid coordinate')
        if all(p==part[0] for p in part):raise ValueError('zero-length part')
        result.append(part)
    if not result:raise ValueError('empty multi-line')
    return result
def same_line(a,b):
    return len(a)==len(b) and (all(isclose(x,y) for x,y in zip(a,b)) or all(isclose(x,y) for x,y in zip(a,reversed(b))))
def same_parts(a,b):
    if len(a)!=len(b):return False
    remaining=list(b)
    for x in a:
        hit=next((i for i,y in enumerate(remaining) if same_line(x,y)),None)
        if hit is None:return False
        remaining.pop(hit)
    return True
line=[(0,0),(1,2),(3,4),(5,6)]
assert same_parts([line],[line[::-1]]) and not same_parts([line],[[line[i] for i in (0,2,1,3)]])
assert same_parts([line,[(1,1),(2,2)]],[[(2,2),(1,1)],line])
assert not same_parts([line],[[(x+2e-8,y) for x,y in line]])
assert same_parts([line],[[(x+4e-9,y) for x,y in line]])
print('LINE_TOPOLOGY_SELFTEST reversal/part order/tolerance/order mismatch PASS',flush=True)

from shapely.strtree import STRtree
from shapely.prepared import prep
from pyproj import Geod
GEO=Geod(ellps='WGS84')
RAIL='5f6213e3de8fcdd8f00d51081ed5ec4ab87e0b331b4137df393d3452ba9c1a76'
# Exact previously verified administrative artifact, no repeated state geometry acquisition.
am=json.loads((admin/'manifest.json').read_text());assert am['offline_exact_replay']
state=next(x for x in am['layers'] if x['layer']=='STATE')
assert state['accepted']==51 and state['states_with_accepted']==51 and not state['held']
boundaries=[]
for r in state['states']:
    path=admin/r['output'];assert sha(path)==r['sha256']
    with gzip.open(path,'rt') as f: features=[json.loads(l) for l in f]
    assert len(features)==1 and features[0]['id']==r['state_fips']
    g=shape(features[0]['geometry']);assert g.is_valid and not g.is_empty
    boundaries.append((r['state_fips'],g))
boundaries.sort(key=lambda x:x[0]);polys=[x[1] for x in boundaries];index=STRtree(polys);prepared=[prep(g) for g in polys]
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

route=unary_union([g for _,g in selected]);band=route.buffer(1000);band_prepared=prep(band)
rmeta=fetch('RAILS','tl_2026_us_rails',45_000_000,RAIL)
assert rmeta['status']=='zip-ok' and rmeta['bytes']==33791836,rmeta
p=cache/rmeta['filename'];stem=p.stem;seq=out/'rails.ogr.tmp';seq.unlink(missing_ok=True)
subprocess.run(['ogr2ogr','-f','GeoJSONSeq','-t_srs','EPSG:4326','-lco','COORDINATE_PRECISION=9',str(seq),'/vsizip/'+str(p)+'/'+stem+'.shp'],check=True,timeout=300)
def metres(g):
    if g.geom_type in ('LineString','LinearRing'):return abs(GEO.geometry_length(g))
    if hasattr(g,'geoms'):return sum(metres(a) for a in g.geoms)
    return 0.0
counts=Counter();by_state={s:Counter() for s,_ in boundaries};held=[];seen=set();accepted=set();near=set();classes=Counter()
sensitive=re.compile(r'\b(?:military|detention|prison|nuclear|refinery|munition|arsenal)\b',re.I)
dest=out/'national-rails.geojsonl.gz';reg=out/'state-associations.csv'
try:
    with zipfile.ZipFile(p) as z,seq.open() as lines,dest.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as gz,reg.open('w',newline='') as rf:
        writer=csv.writer(rf);writer.writerow(['LINEARID','STATEFP','positive_overlap_mm','i70_1km_reference'])
        reader,crs=readshape(z,stem);tr=Transformer.from_crs(crs,4326,always_xy=True)
        for i,r in enumerate(reader.iterShapeRecords()):
            line=lines.readline();assert line,'OGR truncated';f=json.loads(line.lstrip(chr(30)));a=r.record.as_dict();b=f['properties']
            lid=str(a.get('LINEARID') or '').strip();cls=str(a.get('MTFCC') or '').strip();name=str(a.get('FULLNAME') or '').strip();counts['raw']+=1;classes[cls]+=1
            assert str(b.get('LINEARID') or '').strip()==lid and str(b.get('MTFCC') or '').strip()==cls and str(b.get('FULLNAME') or '').strip()==name
            why=None
            if not lid or lid in seen:why='missing_or_duplicate_source_id'
            elif cls!='R1011' or sensitive.search(name):why='policy_screen'
            seen.add(lid)
            if not why:
                try:
                    aa=parts(r.shape.__geo_interface__,tr);bb=parts(f['geometry']);g=shape(f['geometry'])
                    if not same_parts(aa,bb):why='dual_reader_mismatch'
                    elif g.is_empty or not g.is_valid or g.length<=0:why='invalid_line'
                    elif any(abs(q[0]-v[0])>180 for part in bb for q,v in zip(part,part[1:])):why='antimeridian_segment_hold'
                except (TypeError,KeyError,ValueError,AttributeError):why='invalid_geometry'
            if not why:
                length=metres(g)
                if not math.isfinite(length) or length<=0:why='invalid_geodesic_length'
            if not why:
                memberships=[]
                for k in sorted(map(int,index.query(g))):
                    if not prepared[k].intersects(g):continue
                    overlap=length if prepared[k].covers(g) else metres(g.intersection(polys[k]))
                    if overlap>0:memberships.append((boundaries[k][0],round(overlap*1000)))
                if not memberships:why='outside_51_state_dc_or_no_positive_overlap'
            if why:counts['held']+=1;held.append(dict(fid=i,linearid=lid,reason=why));continue
            # Whole national feature kept as reference, exact positive state overlaps separately.
            within=False;band_length=0
            if any(s in STATES for s,mm in memberships):
                g5070=transform(to_metric,g)
                if band_prepared.intersects(g5070):
                    band_length=g5070.intersection(band).length;within=band_length>0
            if within:near.add(lid);counts['band_length_mm']+=round(band_length*1000)
            counts['accepted']+=1;counts['vertices']+=sum(len(q) for q in bb);counts['line_parts']+=len(bb);counts['geodesic_source_length_mm']+=round(length*1000);counts['state_associations']+=len(memberships);counts['cross_state_ids']+=int(len(memberships)>1)
            for s,mm in memberships:
                by_state[s]['associated_ids']+=1;by_state[s]['overlap_length_mm']+=mm;by_state[s]['i70_associated_ids']+=int(within);writer.writerow([lid,s,mm,within])
            accepted.add(lid)
            item=dict(type='Feature',id=lid,geometry=f['geometry'],properties=dict(source_fid=i,MTFCC=cls,states=[s for s,_ in memberships],i70_1km_reference=within,reference_only=True))
            gz.write((json.dumps(item,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
        assert not lines.readline().strip()
finally:seq.unlink(missing_ok=True)
assert counts['raw']==111781 and counts['raw']==counts['accepted']+counts['held'] and len(accepted)==counts['accepted'] and sum(x['associated_ids'] for x in by_state.values())==counts['state_associations']
dump(out/'holds.json',held)
summary=dict(counts=dict(counts),states={k:dict(v) for k,v in by_state.items()},states_with_rail=sum(bool(v) for v in by_state.values()),classes=dict(classes),i70_1km_distinct_ids=len(near),held_reasons=dict(Counter(h['reason'] for h in held)),prior_missouri_corridor_distinct=193,prior_missouri_not_an_additive_total=True,new_playable_streets=0,runtime_mapped=0,gameplay_verified=0)
manifest=dict(source='U.S. Census Bureau 2026 TIGER/Line RAILS',source_crs='EPSG:4269',output_crs='EPSG:4326',corridor_crs='EPSG:5070',corridor_buffer_m=1000,terms=TERMS,source_release='2026-10-14',fetch=[pmeta,rmeta],admin_artifact_run=52471418221,summary=summary,output_sha256={n:sha(out/n) for n in ('national-rails.geojsonl.gz','state-associations.csv','holds.json')},scope='Reference-only; no legal access, trains, speeds, detailed facilities, bridge/road crossing or route certification. Features overlapping two states counted once nationally and in each association for region indexes.')
if offline:
    assert prior['summary']==summary and prior['output_sha256']==manifest['output_sha256'],'offline output drift'
    manifest['offline_exact_replay']=True
dump(out/'manifest.json',manifest)
print('NATIONAL_RAIL_SUMMARY',json.dumps({k:v for k,v in summary.items() if k!='states'},sort_keys=True),flush=True)
