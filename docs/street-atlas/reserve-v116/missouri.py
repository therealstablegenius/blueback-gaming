"""Official TIGER 2026 FEATNAMES to EDGES exact TLID join in I-70 source buffer.
Catalog only. Do not export address ranges, inferred navigation, or claim new identities."""
import csv,gzip,hashlib,json,math,pathlib,re,subprocess,sys,time,zipfile,io
from collections import defaultdict,Counter
from concurrent.futures import ThreadPoolExecutor
import shapefile
from shapely.geometry import shape,mapping,LineString
from shapely.ops import transform,unary_union
from pyproj import CRS,Transformer
out,cache,names,prior=map(pathlib.Path,sys.argv[1:5]);out.mkdir(parents=True,exist_ok=True);cache.mkdir(parents=True,exist_ok=True)
offline='--offline' in sys.argv
ROOT='https://www2.census.gov/geo/tiger/TIGER2026/'
TERMS='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
PIN='ed7c8e47344d45ecf73694e92d5d105fe6955983733e3a57317c318f80a159ef'
PART_CAP=45_000_000
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def get(layer,stem,cap,pin=None):
    p=cache/(stem+'.zip');url=ROOT+layer+'/'+p.name
    if not p.exists():
        if offline:return None
        for i in range(2):
            tmp=p.with_suffix('.partial');tmp.unlink(missing_ok=True)
            c=subprocess.run(['curl','-fLsS','--connect-timeout','10','--max-time','90','--max-filesize',str(cap),'-o',str(tmp),url],capture_output=True)
            try:
                assert c.returncode==0 and tmp.stat().st_size<=cap
                with zipfile.ZipFile(tmp) as z:
                    assert len(z.infolist())<=20 and sum(i.file_size for i in z.infolist())<=800_000_000
                    assert all(stem+'.'+x in z.namelist() for x in ('shp','shx','dbf','prj')) and z.testzip() is None
                if pin:assert sha(tmp)==pin
                tmp.rename(p);break
            except Exception:tmp.unlink(missing_ok=True);time.sleep(1)
    if not p.exists():return None
    assert p.stat().st_size<=cap
    if pin:assert sha(p)==pin
    return p
def reader(z,stem):
    crs=CRS.from_wkt(z.read(stem+'.prj').decode('ascii'))
    assert crs.equals(CRS.from_epsg(4269),ignore_axis_order=True)
    return shapefile.Reader(shp=z.open(stem+'.shp'),shx=z.open(stem+'.shx'),dbf=z.open(stem+'.dbf'),encoding='latin1')
metric=Transformer.from_crs(4269,5070,always_xy=True).transform
wgs=Transformer.from_crs(4269,4326,always_xy=True).transform
pattern=re.compile(r'^(?:I|INTERSTATE(?: HIGHWAY| HWY)?)[ -]*70(?:[ -]+(?:EAST|WEST|E|W))?$',re.I)
p=get('PRIMARYROADS','tl_2026_us_primaryroads',65_000_000,PIN);assert p
route=[]
with zipfile.ZipFile(p) as z:
    for r in reader(z,p.stem).iterShapeRecords():
        a=r.record.as_dict()
        if pattern.fullmatch(str(a.get('FULLNAME') or '').strip()):
            assert a['MTFCC']=='S1100' and a['RTTYP']=='I'
            g=shape(r.shape.__geo_interface__);assert g.is_valid and g.length>0
            route.append(transform(metric,g))
assert route
band=unary_union(route).buffer(1000)
pm=json.loads((prior/'manifest.json').read_text());assert pm['offline_exact_replay'] and pm['primary_source_sha256']==PIN
fips=sorted({x['fips'] for x in pm['selection'] if x['state']=='29'})
assert 1<=len(fips)<=18 and len(fips)*PART_CAP<=810_000_000
nm=json.loads((names/'manifest.json').read_text());assert nm['summary']['archives_valid']==114
index={x['fips']:x for x in nm['county_records'] if 'held' not in x}
def check_clip(line,band):
    if not line.intersects(band):return 0
    return line.intersection(band).length
assert check_clip(LineString([(-2,0),(2,0)]),LineString([(0,-1),(0,1)]).buffer(1))==2
assert check_clip(LineString([(2,3),(3,3)]),LineString([(0,-1),(0,1)]).buffer(1))==0
def build(f):
    p=get('EDGES','tl_2026_'+f+'_edges',PART_CAP)
    if not p:return dict(fips=f,held='bounded EDGES download or ZIP validation failed')
    meta=index.get(f)
    if not meta:return dict(fips=f,held='name relationship archive unavailable')
    fp=names/'relations'/meta['output'];assert sha(fp)==meta['output_sha256']
    rel=defaultdict(set)
    with gzip.open(fp,'rt',encoding='utf-8') as s:
        for x in csv.DictReader(s):rel[x['TLID']].add((x['LINEARID'],x['FULLNAME'],x['MTFCC']))
    c=Counter();seen=set();matched=set();band_ids=set();band_linear=set();sha_path=out/(f+'.geojsonl.gz')
    with zipfile.ZipFile(p) as z,sha_path.open('wb') as h,gzip.GzipFile(fileobj=h,mode='wb',filename='',mtime=0) as dest:
        rr=reader(z,p.stem)
        for r in rr.iterShapeRecords():
            a=r.record.as_dict();tlid=str(a.get('TLID') or '').strip()
            if str(a.get('ROADFLG') or '').strip().upper()!='Y' and not str(a.get('MTFCC') or '').startswith('S1'):continue
            c['road_edges']+=1
            if not tlid.isdigit() or tlid in seen:c['missing_duplicate_tlid']+=1;continue
            seen.add(tlid)
            try:
                g=shape(r.shape.__geo_interface__)
                assert g.geom_type in ('LineString','MultiLineString') and not g.is_empty and g.is_valid and g.length>0
                m=transform(metric,g);assert math.isfinite(m.length) and m.length>0
            except Exception:c['invalid_geometry']+=1;continue
            refs=sorted(rel.get(tlid,set()))
            if refs:matched.add(tlid);c['exact_join']+=1
            else:c['no_named_relationship']+=1
            meters=check_clip(m,band)
            if meters<=1e-6:continue
            c['band_edges']+=1;band_ids.add(tlid);c['band_length_mm']+=round(meters*1000)
            if refs:c['band_named_edges']+=1
            else:c['band_unnamed_edges']+=1
            band_linear.update(x[0] for x in refs)
            # Retain full original line geometry, not invented clipped coordinates; name relationships are aliases, not unique streets.
            feature=dict(type='Feature',id=tlid,geometry=mapping(transform(wgs,g)),properties=dict(county_fips=f,source_url=ROOT+'EDGES/'+p.name,MTFCC=a.get('MTFCC'),exact_name_relationships=refs,band_positive_m=round(meters,3),reference_only=True))
            dest.write((json.dumps(feature,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode('utf-8'))
    assert c['road_edges']==c['missing_duplicate_tlid']+c['invalid_geometry']+c['exact_join']+c['no_named_relationship']
    assert c['band_edges']==c['band_named_edges']+c['band_unnamed_edges']
    return dict(fips=f,counts=dict(c),source_url=ROOT+'EDGES/'+p.name,source_sha256=sha(p),source_bytes=p.stat().st_size,name_sha256=meta['output_sha256'],output=sha_path.name,output_sha256=sha(sha_path),band_ids=sorted(band_ids),band_linear=sorted(band_linear),name_only_unmatched_tlid=len(set(rel)-matched))
rows=[]
with ThreadPoolExecutor(max_workers=3) as ex:
    for r in ex.map(build,fips):rows.append(r);print('MO116_COUNTY '+json.dumps({k:v for k,v in r.items() if k not in ('band_ids','band_linear')}),flush=True)
good=[r for r in rows if 'counts' in r];assert good
c=Counter();ids=set();linear=set()
for r in good:
    c.update(r['counts']);ids.update(r.pop('band_ids'));linear.update(r.pop('band_linear'))
summary=dict(c,selected_counties=len(fips),accepted_counties=len(good),held_counties=len(fips)-len(good),unique_band_TLIDs=len(ids),unique_band_LINEARIDs=len(linear),new_playable=0,runtime_mapped=0,gameplay_verified=0)
manifest=dict(summary=summary,source_root=ROOT,terms=TERMS,source_release='2026 TIGER/Line',source_crs='EPSG:4269',output_crs='EPSG:4326',metric_crs='EPSG:5070',primary_pin=PIN,selection_reference_run=52480071382,featnames_reference_artifact=18148755825,buffer_m=1000,scope='source geometry corridor reference; no lanes, route connectivity, access, bridge or spawn certification',county_records=rows)
dest=out/'manifest.json'
if offline:
    assert manifest==json.loads(dest.read_text()),'exact replay mismatch'
else:dest.write_text(json.dumps(manifest,sort_keys=True,indent=2)+'\n')
print('MO116 '+json.dumps(summary,sort_keys=True),flush=True)
