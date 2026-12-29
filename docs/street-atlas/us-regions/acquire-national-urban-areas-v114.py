#!/usr/bin/env python3
"""National urban area statistical polygons; no land-cover, access or gameplay claim."""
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
MAX_TOTAL=150_000_000;PART_CAP=100_000_000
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


from shapely.geometry import mapping
from shapely.strtree import STRtree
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
def same_geo(a,b):return a.normalize().equals_exact(b.normalize(),1e-8)
p0=Polygon([(0,0),(2,0),(2,2),(0,2)],holes=[[(.5,.5),(.5,1),(1,1),(1,.5)]])
p1=Polygon(list(p0.exterior.coords)[::-1],holes=[list(p0.interiors[0].coords)[::-1]])
assert qualify(p0) is None and same_geo(p0,p1) and not same_geo(p0,Polygon(p0.exterior))
assert qualify(Polygon([(179,1),(-179,1),(-179,2),(179,2)]))=='antimeridian_hold'
assert qualify(Polygon([(0,0),(2,2),(0,2),(2,0)]))=='invalid_polygon'
# A boundary touch without area is not state membership.
assert area_m2(p0.intersection(Polygon([(2,0),(3,0),(3,1),(2,1)])))==0
print('URBAN_AREA_SELFTEST ring reversal/hole/bowtie/antimeridian/touch PASS',flush=True)
meta=fetch('UAC20','tl_2026_us_uac20',100_000_000);assert meta['status']=='zip-ok',meta
assert meta['bytes']+pmeta['bytes']<=MAX_TOTAL
p=cache/meta['filename'];stem=p.stem;seq=cache/'urban.ogr.tmp';seq.unlink(missing_ok=True)
subprocess.run(['ogr2ogr','-f','GeoJSONSeq','-t_srs','EPSG:4326','-lco','COORDINATE_PRECISION=9',str(seq),'/vsizip/'+str(p)+'/'+stem+'.shp'],check=True,timeout=300)
state_tree=STRtree([g for _,g in boundaries]);state_ids=[s for s,_ in boundaries]
fields=('UACE20','GEOID20','NAME20','MTFCC20','ALAND20','AWATER20')
def attrs(a):return tuple(str(a.get(k) if a.get(k) is not None else '').strip() for k in fields)
stats=Counter();holds=Counter();by_state={s:Counter() for s in state_ids};rows=[];near_ids=set();mo_near=set();cross=0;held_rows=[]
try:
    with zipfile.ZipFile(p) as z,seq.open() as lines:
        reader,crs=readshape(z,stem);tr=Transformer.from_crs(crs,4326,always_xy=True).transform
        ids=Counter(str(r.as_dict().get('GEOID20') or '').strip() for r in reader.iterRecords())
        for row,r in enumerate(reader.iterShapeRecords()):
            f=json.loads(lines.readline().lstrip(chr(30)));a=r.record.as_dict();b=f['properties'];stats['raw']+=1
            code,gid,name,cls,land,water=attrs(a);reason=None
            assert attrs(a)==attrs(b)
            if code!=gid or not re.fullmatch(r'\d{5}',gid) or not name or cls!='G3500' or ids[gid]!=1 or not land.isdigit() or not water.isdigit():reason='source_identity_or_schema'
            if not reason:
                try:
                    g=shape(f['geometry']);direct=transform(tr,shape(r.shape.__geo_interface__))
                    reason=qualify(g) or qualify(direct)
                    if not reason and not same_geo(direct,g):reason='dual_reader_mismatch'
                except (ValueError,TypeError,AttributeError,KeyError):reason='invalid_geometry'
            memberships=[];near=False;i70_m2=0
            if not reason:
                for k in sorted(map(int,state_tree.query(g))):
                    s=state_ids[k];boundary=polys[s]
                    if not prepared[s].intersects(g):continue
                    intersect=g if prepared[s].covers(g) else g.intersection(boundary)
                    overlap=area_m2(intersect)
                    if math.isfinite(overlap) and overlap>0:
                        memberships.append((s,round(overlap,3)))
                if not memberships:reason='outside_50_states_dc_or_no_positive_overlap'
            if reason:
                holds[reason]+=1;held_rows.append(dict(source_gid=gid,source_row=row,reason=reason));continue
            total_area=area_m2(g)
            if not math.isfinite(total_area) or total_area<=0:holds['nonpositive_source_area']+=1;held_rows.append(dict(source_gid=gid,source_row=row,reason='nonpositive_source_area'));continue
            # Urban statistical polygons can include water, cross municipalities
            # and state borders. The exact geometry remains unchanged.
            if any(s in STATES for s,_ in memberships):
                gm=transform(to_metric,g)
                if band_prepared.intersects(gm):
                    i70_m2=gm.intersection(band).area
                    near=i70_m2>0
                    if near:near_ids.add(gid)
                    if near and any(s=='29' for s,_ in memberships):
                        # Missouri-specific overlap, not simply UA spans Missouri.
                        mo=g.intersection(polys['29'])
                        if transform(to_metric,mo).intersection(band).area>0:mo_near.add(gid)
            cross+=int(len(memberships)>1);vertices=sum(len(ring.coords) for ring in rings(g))
            for s,_ in memberships:
                by_state[s]['urban_area_associations']+=1
                if near:by_state[s]['associated_with_i70_near_urban_area']+=1
            rows.append(dict(type='Feature',id=gid,geometry=f['geometry'],properties=dict(UACE20=code,NAME20=name,MTFCC20=cls,ALAND20=int(land),AWATER20=int(water),source_row=row,source_area_m2=round(total_area,3),state_area_memberships=memberships,i70_1km_reference=near,i70_overlap_m2=round(i70_m2,3),reference_only=True)))
            stats['vertices']+=vertices
        assert not lines.readline().strip()
finally:seq.unlink(missing_ok=True)
assert stats['raw']==len(rows)+sum(holds.values()) and len({r['id'] for r in rows})==len(rows) and rows
dest=out/'urban-area-reference.geojsonl.gz';assoc=out/'state-associations.csv'
with dest.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as z,assoc.open('w',newline='') as f:
    w=csv.writer(f);w.writerow(['GEOID20','STATEFP','positive_overlap_m2','urban_area_near_i70'])
    for r in sorted(rows,key=lambda x:x['id']):
        z.write((json.dumps(r,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode())
        for s,n in r['properties']['state_area_memberships']:w.writerow([r['id'],s,n,r['properties']['i70_1km_reference']])
dump(out/'held-source-ids.json',held_rows)
summary=dict(raw=stats['raw'],distinct_urban_area_ids=len(rows),vertices=stats['vertices'],state_associations=sum(c['urban_area_associations'] for c in by_state.values()),cross_state_urban_ids=cross,states_with_geometry=sum(c['urban_area_associations']>0 for c in by_state.values()),missouri_urban_area_associations=by_state['29']['urban_area_associations'],missouri_positive_i70_overlap=len(mo_near),i70_1km_distinct_urban_ids=len(near_ids),held_by_reason=dict(holds),state_counts={s:dict(c) for s,c in by_state.items()},new_playable_streets=0,runtime_mapped=0,gameplay_verified=0,civic_menu_integrated=0)
manifest=dict(source='U.S. Census Bureau 2026 TIGER/Line UAC20 (2020 Census urban classification)',source_release='2026-10-14',source_index=ROOT+'UAC20/',source_archive_index_date='2026-10-06',terms=TERMS,urban_definition='https://www.census.gov/programs-surveys/geography/guidance/geo-areas/urban-rural.html',trademark='TIGER/Line is a registered trademark of the U.S. Census Bureau',source_crs='EPSG:4269',output_crs='EPSG:4326',corridor_crs='EPSG:5070',corridor_buffer_m=1000,admin_artifact_run=52471418221,fetch=[pmeta,meta],summary=summary,output_sha256={n:sha(out/n) for n in ('urban-area-reference.geojsonl.gz','state-associations.csv','held-source-ids.json')},scope='Statistical urban footprint only, not current satellite land cover, cadastral limits, individual addresses, legal access, roadway, route, spawn or gameplay. Positive state overlap, dedup by national GEOID20. Source areas may cross states; associations not distinct IDs. No personal information or raw source archives shared.')
if offline:
    assert prior['summary']==summary and prior['output_sha256']==manifest['output_sha256'],'offline output drift'
    manifest['offline_exact_replay']=True
dump(out/'manifest.json',manifest)
print('NATIONAL_UAC_SUMMARY',json.dumps({k:v for k,v in summary.items() if k!='state_counts'},sort_keys=True),flush=True)
assert summary['states_with_geometry']==51 and summary['missouri_urban_area_associations']>0
