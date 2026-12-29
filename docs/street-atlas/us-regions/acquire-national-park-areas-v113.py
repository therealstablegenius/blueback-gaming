#!/usr/bin/env python3
"""National screened public park polygon reference; no access, entrance, route or gameplay claim."""
import sys,pathlib,json,hashlib,zipfile,subprocess,gzip,math,re,time,csv
from collections import Counter,defaultdict
import shapefile
from pyproj import CRS,Transformer
from shapely.geometry import shape,Polygon,MultiPolygon
from shapely.ops import transform,unary_union
from shapely.geometry.polygon import orient
out,cache,admin=(pathlib.Path(x).resolve() for x in sys.argv[1:4]);offline='--offline' in sys.argv
assert len({out,cache,admin})==3 and all(a not in b.parents for a in (out,cache,admin) for b in (out,cache,admin) if a!=b)
out.mkdir(parents=True,exist_ok=True);cache.mkdir(parents=True,exist_ok=True)
ROOT='https://www2.census.gov/geo/tiger/TIGER2026/'
TERMS='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
PRIMARY='ed7c8e47344d45ecf73694e92d5d105fe6955983733e3a57317c318f80a159ef'
STATES=['29','20','17','18','39','54','42','24','08','49'];assert len(set(STATES))==10
MAX_TOTAL=180_000_000;PART_CAP=35_000_000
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
from shapely.prepared import prep
from pyproj import Geod
GEO=Geod(ellps='WGS84')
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
boundaries.sort(key=lambda x:x[0]);polys=dict(boundaries);prepared={s:prep(g) for s,g in boundaries}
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

# Government-administered park classes only. Broad federal lands, tribal, private
# and quasi-public classes are retained only as aggregate holds, not downloaded output.
ALLOW={'K2180','K2181','K2184','K2185','K2186','K2187','K2188'}
SENSITIVE=re.compile(r'\b(?:military|munition|arsenal|armory|nuclear|detention|prison|correctional|refinery|water treatment|private|residence|school|academy|sacred|burial|cemetery)\b',re.I)
def rings(g):
    if g.geom_type=='Polygon':return [g.exterior,*g.interiors]
    if g.geom_type=='MultiPolygon':return [r for p in g.geoms for r in rings(p)]
    return []
def qualify(g):
    if g.geom_type not in ('Polygon','MultiPolygon') or g.is_empty or not g.is_valid or g.area<=0:return 'invalid_polygon'
    rr=rings(g)
    if any(not math.isfinite(x) or not math.isfinite(y) or not -180<=x<=180 or not -90<=y<=90 for r in rr for x,y in r.coords):return 'invalid_coordinate'
    if any(abs(a[0]-b[0])>180 for r in rr for a,b in zip(r.coords,list(r.coords)[1:])):return 'antimeridian_hold'
    return None
def area_m2(g):
    if g.geom_type=='Polygon':return abs(GEO.geometry_area_perimeter(orient(g,sign=1.0))[0])
    if hasattr(g,'geoms'):return sum(area_m2(p) for p in g.geoms)
    return 0.0
def geometry_equal(a,b):
    return a.normalize().equals_exact(b.normalize(),1e-8)
# Synthetic checks: topology, ring reversal, ring order, holes and antimeridian.
p0=Polygon([(0,0),(2,0),(2,2),(0,2)],holes=[[(.5,.5),(.5,1),(1,1),(1,.5)]])
p1=Polygon(list(p0.exterior.coords)[::-1],holes=[list(p0.interiors[0].coords)[::-1]])
assert qualify(p0) is None and geometry_equal(p0,p1) and area_m2(p0)>0
assert not geometry_equal(p0,Polygon(p0.exterior))
assert qualify(Polygon([(179,1),(-179,1),(-179,2),(179,2)]))=='antimeridian_hold'
assert qualify(Polygon([(0,0),(2,2),(0,2),(2,0)]))=='invalid_polygon'
assert SENSITIVE.search('Private Park') and not SENSITIVE.search('Public City Park')
assert not prepared['29'].intersects(Polygon([(0,0),(1,0),(1,1),(0,1)]))
print('PARK_POLYGON_SELFTEST ring reversal/hole/bowtie/antimeridian/privacy/outside PASS',flush=True)
fields=('STATEFP','AREAID','FULLNAME','MTFCC','PARTFLG')
def attrs(a):return tuple(str(a.get(k) or '').strip() for k in fields)
records=[];duplicate_pairs=set();fetches=[pmeta];by_state={s:Counter() for s,_ in boundaries}
held={s:Counter() for s,_ in boundaries};classes=Counter();total=0
# Missouri first, then remaining I-70 states, then every other state/DC.
order=STATES+[s for s,_ in boundaries if s not in STATES]
assert len(order)==51 and len(set(order))==51
for state in order:
    stem='tl_2026_'+state+'_arealm';p=cache/(stem+'.zip')
    if total>=MAX_TOTAL:
        meta=dict(layer='AREALM',filename=p.name,url=ROOT+'AREALM/'+p.name,status='held',reason='aggregate transfer bound')
    else:meta=fetch('AREALM',stem,min(PART_CAP,MAX_TOTAL-total))
    fetches.append(meta)
    if meta['status']!='zip-ok':
        held[state]['archive_unavailable']+=1;continue
    total+=meta['bytes'];assert total<=MAX_TOTAL
    by_state[state]['archives']=1
    seq=cache/'current.ogr.tmp';seq.unlink(missing_ok=True)
    subprocess.run(['ogr2ogr','-f','GeoJSONSeq','-t_srs','EPSG:4326','-lco','COORDINATE_PRECISION=9',str(seq),'/vsizip/'+str(p)+'/'+stem+'.shp'],check=True,timeout=180)
    state_seen=set()
    try:
        with zipfile.ZipFile(p) as z,seq.open() as lines:
            reader,crs=readshape(z,stem);tr=Transformer.from_crs(crs,4326,always_xy=True).transform
            for row,r in enumerate(reader.iterShapeRecords()):
                f=json.loads(lines.readline().lstrip(chr(30)));a=r.record.as_dict();b=f['properties']
                astate,gid,name,cls,part=attrs(a)
                assert attrs(b)==attrs(a)
                by_state[state]['raw']+=1;classes[cls]+=1
                reason=None
                if gid and gid in state_seen:duplicate_pairs.add((state,gid))
                if cls not in ALLOW or not name or SENSITIVE.search(name):reason='policy_screen'
                elif astate!=state or not gid:reason='source_state_or_id'
                elif gid in state_seen:reason='duplicate_within_state';duplicate_pairs.add((state,gid))
                state_seen.add(gid)
                if not reason:
                    try:
                        a_geo=transform(tr,shape(r.shape.__geo_interface__));g=shape(f['geometry'])
                        reason=qualify(g) or qualify(a_geo)
                        if not reason and not geometry_equal(a_geo,g):reason='dual_reader_mismatch'
                    except (TypeError,KeyError,ValueError,AttributeError):reason='invalid_geometry'
                if not reason:
                    if not prepared[state].intersects(g):reason='no_positive_state_overlap'
                    else:
                        overlap=g if prepared[state].covers(g) else g.intersection(polys[state])
                        am2=area_m2(overlap);source_area=area_m2(g)
                        if not math.isfinite(am2) or am2<=0 or not math.isfinite(source_area) or source_area<=0:reason='no_positive_state_overlap'
                if reason:held[state][reason]+=1;continue
                near=False;band_m2=0
                if state in STATES:
                    gm=transform(to_metric,overlap)
                    if band_prepared.intersects(gm):
                        band_m2=gm.intersection(band).area;near=band_m2>0
                records.append(dict(state=state,gid=gid,name=name,cls=cls,part=part,row=row,geometry=f['geometry'],vertices=sum(len(r.coords) for r in rings(g)),source_area_m2=round(source_area,3),state_overlap_m2=round(am2,3),band_m2=round(band_m2,3),near=near))
            assert not lines.readline().strip()
    finally:seq.unlink(missing_ok=True)
    print('PARK_STATE',state,'raw',by_state[state]['raw'],'screened',by_state[state]['raw']-sum(held[state].values()),flush=True)

# AREAID is the source identity, not a street name or an entrance. A cross-state
# part may legitimately have different polygon geometry. Hold conflicting class
# or name rather than choosing an arbitrary identity; never sum shapes as unique land cover.
groups=defaultdict(list)
for r in records:
    if (r['state'],r['gid']) in duplicate_pairs:
        held[r['state']]['duplicate_within_state']+=1
    else:groups[r['gid']].append(r)
accepted=[];cross=0
for gid,rs in sorted(groups.items()):
    if len({(r['cls'],r['name'].casefold()) for r in rs})!=1:
        for r in rs:held[r['state']]['cross_state_metadata_conflict']+=1
        continue
    assert len({r['state'] for r in rs})==len(rs)
    cross+=int(len(rs)>1);accepted.extend(rs)
dest=out/'park-area-reference.geojsonl.gz';assoc=out/'state-associations.csv';ids=set();near=set();vertices=0
with dest.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as gz,assoc.open('w',newline='') as af:
    writer=csv.writer(af);writer.writerow(['AREAID','STATEFP','MTFCC','PARTFLG','state_overlap_m2','i70_overlap_m2'])
    for r in sorted(accepted,key=lambda x:(x['state'],x['gid'])):
        s,gid=r['state'],r['gid'];ids.add(gid);vertices+=r['vertices']
        if r['near']:near.add(gid)
        by_state[s]['accepted']+=1;by_state[s]['vertices']+=r['vertices'];by_state[s]['i70_associations']+=int(r['near'])
        writer.writerow([gid,s,r['cls'],r['part'],r['state_overlap_m2'],r['band_m2']])
        item=dict(type='Feature',id=gid,geometry=r['geometry'],properties=dict(STATEFP=s,FULLNAME=r['name'],MTFCC=r['cls'],PARTFLG=r['part'],source_row=r['row'],reference_only=True,i70_1km_reference=r['near']))
        gz.write((json.dumps(item,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
for s in order:
    assert by_state[s]['raw']==by_state[s]['accepted']+sum(n for k,n in held[s].items() if k!='archive_unavailable')
assert accepted and by_state['29']['accepted']>0
summary=dict(archives=sum(x['archives'] for x in by_state.values()),states_with_geometry=sum(x['accepted']>0 for x in by_state.values()),raw=sum(x['raw'] for x in by_state.values()),accepted_associations=len(accepted),distinct_areaids=len(ids),cross_state_areaids=cross,vertices=vertices,i70_1km_distinct_areaids=len(near),missouri_accepted=by_state['29']['accepted'],missouri_i70_associations=by_state['29']['i70_associations'],raw_classes=dict(classes),held_by_reason=dict(sum(held.values(),Counter())),state_counts={s:dict(c) for s,c in by_state.items()},state_holds={s:dict(c) for s,c in held.items()},new_playable_streets=0,runtime_mapped=0,gameplay_verified=0,civic_menu_integrated=0)
manifest=dict(source='U.S. Census Bureau 2026 TIGER/Line AREALM',trademark='TIGER/Line is a registered trademark of the U.S. Census Bureau',terms=TERMS,source_index=ROOT+'AREALM/',source_release='2026-10-14',source_archive_date='2026-10-06 directory listing',feature_class_reference='https://www2.census.gov/geo/pdfs/reference/mtfccs2026.pdf',field_reference='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_F-S.pdf',source_crs='EPSG:4269',output_crs='EPSG:4326',corridor_crs='EPSG:5070',corridor_buffer_m=1000,admin_artifact_run=52471418221,fetch=fetches,raw_area_zip_bytes=total,allow_mtfcc=sorted(ALLOW),summary=summary,output_sha256={n:sha(out/n) for n in ('park-area-reference.geojsonl.gz','state-associations.csv')},scope='Named government park polygon source reference only. No public-access or park entrance, roadway, legal boundary, building footprint, service availability, verified spawn or gameplay claims. Source area IDs may have state parts; state associations are not independent identities or unique land coverage. Raw unfiltered source archives not included.')
if offline:
    assert prior['summary']==summary and prior['output_sha256']==manifest['output_sha256'],'offline output drift'
    manifest['offline_exact_replay']=True
dump(out/'manifest.json',manifest)
print('NATIONAL_PARK_AREA_SUMMARY',json.dumps({k:v for k,v in summary.items() if k not in ('state_counts','state_holds')},sort_keys=True),flush=True)
