#!/usr/bin/env python3
from contextlib import contextmanager
import csv, hashlib, gzip, json, math, pathlib, re, subprocess, sys, unicodedata, time
from collections import Counter,defaultdict
import osmium
from shapely import wkb
from shapely.geometry import LineString,box,mapping
from shapely.strtree import STRtree
from pyproj import Geod
BASE=pathlib.Path(__file__).resolve().parents[1]
URL='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf'
PIN='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
RELATIONS=[51800,51781,51902,51793,51827,51806,184484,51821,184710,184724,8450265,51805,51906,185483,51831,51903,75767,152126,51907,181321,51841,51814,181292,185478,183779,51848,51909,51905,185505,65598,151795,17529,65595]
PLAY_BOX=(-0.1295,51.499,-0.073,51.514)
PLAY=box(*PLAY_BOX); GEO=Geod(ellps='WGS84')
CLASSES=set('motorway trunk primary secondary tertiary unclassified residential living_street motorway_link trunk_link primary_link secondary_link tertiary_link service pedestrian footway cycleway path track steps'.split())
ALIASES={'rd':'road','st':'street','ave':'avenue','av':'avenue','ln':'lane','dr':'drive','ct':'court','pl':'place','sq':'square','cres':'crescent','cl':'close','ter':'terrace','gdns':'gardens','hwy':'highway','blvd':'boulevard'}
def norm(s):
    s=unicodedata.normalize('NFKC',s).casefold()
    s=re.sub(r"['’]",'',s);s=re.sub(r'[^\w]+',' ',s).strip()
    bits=s.split()
    if bits: bits[-1]=ALIASES.get(bits[-1],bits[-1])
    return ' '.join(bits)
assert norm('North Example Rd.')=='north example road' and norm('South Example Rd')!='north example road'
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def encoded(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n').encode()
def write_json(p,x):p.write_bytes(encoded(x))
@contextmanager
def gz_open(p):
    with p.open('wb') as raw:
        with gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as z:
            yield z
out,cache=map(lambda s:pathlib.Path(s).resolve(),sys.argv[1:3]);offline='--offline' in sys.argv
assert out!=cache and out not in cache.parents and cache not in out.parents
out.mkdir(parents=True,exist_ok=True);cache.mkdir(parents=True,exist_ok=True);p=cache/'greater-london-261224.osm.pbf'
if not p.is_file() or sha(p)!=PIN:
    assert not offline,'offline exact source missing'
    p.unlink(missing_ok=True)
    for attempt in range(2):
        tmp=p.with_suffix('.partial');tmp.unlink(missing_ok=True)
        proc=subprocess.run(['curl','-fLsS','--connect-timeout','15','--max-time','240','--max-filesize','250000000','-o',str(tmp),URL])
        if not proc.returncode and tmp.is_file() and sha(tmp)==PIN:tmp.replace(p);break
        tmp.unlink(missing_ok=True);time.sleep(3)
assert p.exists() and sha(p)==PIN,'pinned extract unavailable or changed'
class Boroughs(osmium.SimpleHandler):
    def __init__(self):super().__init__();self.polys={};self.hold={};self.factory=osmium.geom.WKBFactory()
    def area(self,a):
        if a.from_way() or a.orig_id() not in RELATIONS:return
        rid=a.orig_id();t=a.tags
        try:
            assert t.get('boundary')=='administrative' and t.get('name') and t.get('admin_level')==('6' if rid==51800 else '8')
            g=wkb.loads(self.factory.create_multipolygon(a),hex=True)
            assert not g.is_empty and g.is_valid and g.area>0
            assert g.bounds[0]>=-1 and g.bounds[2]<=1 and g.bounds[1]>=50 and g.bounds[3]<=53
            assert rid not in self.polys
            self.polys[rid]=(t.get('name'),g)
        except Exception as e:self.hold[rid]=type(e).__name__
b=Boroughs();b.apply_file(str(p),locations=True,idx='flex_mem')
assert b.polys,'none of the 33 pinned borough relation polygons assembled'
ids=sorted(b.polys);polys=[b.polys[i][1] for i in ids];tree=STRtree(polys)
print('BOROUGH_ASSEMBLY',json.dumps({'accepted':len(ids),'missing':sorted(set(RELATIONS)-set(ids)),'held':b.hold}),flush=True)
with gz_open(out/'boroughs.geojsonl.gz') as f:
    for rid in ids:
        name,g=b.polys[rid];f.write(encoded(dict(type='Feature',id=rid,properties={'name':name,'source_url':f'https://www.openstreetmap.org/relation/{rid}'},geometry=mapping(g))))
with (BASE/'ldn.csv').open() as f: existing={norm(r['street']) for r in csv.DictReader(f)}
count=Counter();classes=Counter();groups=defaultdict(lambda:dict(ways=set(),spellings=set(),nodes={},length_mm=0));name_groups=defaultdict(set);accepted={};bybor=defaultdict(Counter)
tags_keep=['highway','name','alt_name','official_name','loc_name','ref','bridge','tunnel','layer','oneway','access','foot','bicycle','motor_vehicle','motorcar','service','surface','maxspeed','junction']
def way_data(w):
    t=w.tags;name=(t.get('name') or '').strip();kind=t.get('highway')
    if not name or kind not in CLASSES:return None
    if t.get('access') in {'private','no','customers','permit','delivery','destination'} or t.get('service') in {'driveway','parking_aisle','emergency_access','drive-through'} or t.get('area')=='yes' or t.get('indoor')=='yes':return 'policy'
    if re.search(r'\b(?:military|detention|prison|nuclear|refinery)\b',name,re.I):return 'policy'
    try:
        coords=[(n.lon,n.lat) for n in w.nodes];nodes=[n.ref for n in w.nodes]
        if len(coords)<2 or not all(math.isfinite(v) and -180<=q[0]<=180 and -90<=q[1]<=90 for q in coords for v in q):return 'geometry'
        line=LineString(coords)
        if line.is_empty or not line.is_valid or line.length==0:return 'geometry'
    except Exception:return 'geometry'
    return name,kind,coords,nodes,line,{k:t.get(k) for k in tags_keep if t.get(k) is not None}
def length(line):
    if line.geom_type in ('LineString','LinearRing'):return abs(GEO.geometry_length(line))
    if hasattr(line,'geoms'):return sum(length(g) for g in line.geoms)
    return 0.0
class Roads(osmium.SimpleHandler):
    def __init__(self,f):super().__init__();self.f=f
    def way(self,w):
        d=way_data(w)
        if d is None:return
        count['named_class_records']+=1
        if isinstance(d,str):count['held_'+d]+=1;return
        name,kind,coords,nodes,line,t=d
        if line.intersects(PLAY):count['held_existing_box_touch']+=1;return
        ident=norm(name)
        if not ident:count['held_empty_name']+=1;return
        memberships=[]
        for k in sorted(map(int,tree.query(line))):
            clip=line.intersection(polys[k])
            if clip.is_empty or clip.length<=1e-12:continue
            m=length(clip)
            if m>0:memberships.append((ids[k],round(m*1000)))
        if not memberships:count['held_no_positive_borough_overlap']+=1;return
        assert w.id not in accepted
        geom=dict(type='LineString',coordinates=coords)
        r=dict(type='Feature',id=w.id,geometry=geom,properties=dict(source_url=f'https://www.openstreetmap.org/way/{w.id}',source_date='2026-12-24',timestamp=str(w.timestamp),tags=t,node_ids=nodes,borough_relations=[x[0] for x in memberships],normalized_name=ident,existing_name_review=ident in existing,reference_only=True))
        line_bytes=encoded(r);self.f.write(line_bytes);accepted[w.id]=hashlib.sha256(line_bytes).hexdigest()
        count['accepted_ways']+=1;count['vertices']+=len(coords);count['source_way_length_mm']+=round(length(line)*1000);count['bridge_tagged']+=int(bool(t.get('bridge') and t['bridge']!='no'));count['tunnel_tagged']+=int(bool(t.get('tunnel') and t['tunnel']!='no'))
        classes[kind]+=1;name_groups[ident].add(w.id)
        if len(memberships)>1:count['multi_borough_ways']+=1
        for rid,mm in memberships:
            c=bybor[rid];c['ways']+=1;c['overlap_mm']+=mm
            gr=groups[(rid,ident)];gr['ways'].add(w.id);gr['spellings'].add(name);gr['nodes'][w.id]=nodes;gr['length_mm']+=mm
with gz_open(out/'ways.geojsonl.gz') as f:Roads(f).apply_file(str(p),locations=True,idx='flex_mem')
assert accepted and count['named_class_records']==count['accepted_ways']+sum(v for k,v in count.items() if k.startswith('held_'))
# All retained node references/coordinates and way attributes re-read from original pinned PBF.
# Exact row hash checks prove node order and geometry survived serialization; no independent survey.
class Replay(osmium.SimpleHandler):
    def __init__(self):super().__init__();self.seen=set()
    def way(self,w):
        if w.id not in accepted:return
        d=way_data(w);assert isinstance(d,tuple)
        name,kind,coords,nodes,line,t=d
        assert not line.intersects(PLAY)
        memberships=[]
        for k in sorted(map(int,tree.query(line))):
            clip=line.intersection(polys[k])
            if not clip.is_empty and clip.length>1e-12 and length(clip)>0:memberships.append(ids[k])
        r=dict(type='Feature',id=w.id,geometry=dict(type='LineString',coordinates=coords),properties=dict(source_url=f'https://www.openstreetmap.org/way/{w.id}',source_date='2026-12-24',timestamp=str(w.timestamp),tags=t,node_ids=nodes,borough_relations=memberships,normalized_name=norm(name),existing_name_review=norm(name) in existing,reference_only=True))
        assert hashlib.sha256(encoded(r)).hexdigest()==accepted[w.id];self.seen.add(w.id)
replay=Replay();replay.apply_file(str(p),locations=True,idx='flex_mem');assert replay.seen==set(accepted)
# Connectivity is exact shared node evidence, not grade, lane, route or access validation.
def components(gr):
    parent={w:w for w in gr['ways']};seen={}
    def root(w):
        while parent[w]!=w:parent[w]=parent[parent[w]];w=parent[w]
        return w
    for wid,ns in gr['nodes'].items():
        for nd in ns:
            if nd in seen:parent[root(wid)]=root(seen[nd])
            else:seen[nd]=wid
    return len({root(w) for w in parent})
group_counts=Counter()
with (out/'borough-name-candidates.csv').open('w',newline='') as f:
    writer=csv.writer(f);writer.writerow(['borough_relation','borough','normalized_name','source_spellings','way_ids','exact_node_components','borough_overlap_mm','existing_name_review','candidate_only'])
    for (rid,ident),gr in sorted(groups.items()):
        comp=components(gr);group_counts['disconnected_groups']+=int(comp>1);group_counts['single_component_groups']+=int(comp==1);group_counts['existing_name_review_groups']+=int(ident in existing);group_counts['spelling_variant_groups']+=int(len(gr['spellings'])>1)
        bybor[rid]['name_groups']+=1;bybor[rid]['disconnected_groups']+=int(comp>1)
        writer.writerow([rid,b.polys[rid][0],ident,' | '.join(sorted(gr['spellings'])),';'.join(map(str,sorted(gr['ways']))),comp,gr['length_mm'],ident in existing,True])
result=dict(source=URL,source_sha256=PIN,source_date='2026-12-24',source_bytes=p.stat().st_size,source_crs='EPSG:4326 longitude,latitude',license='ODbL 1.0 © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',borough_reference='https://wiki.openstreetmap.org/wiki/London_borough_boundaries',offline_box=PLAY_BOX,missing_boroughs=sorted(set(RELATIONS)-set(ids)),borough_holds=b.hold,boroughs=[dict(relation=rid,name=b.polys[rid][0],counts=dict(bybor[rid])) for rid in ids],counts=dict(count),classes=classes,name_group_count=len(name_groups),borough_name_group_count=len(groups),group_review=group_counts,prior_candidate_count=34047,prior_zip_not_materialized=True,comparison='screening differs; no group equivalence claimed',source_way_replay=len(replay.seen),new_playable_street_identities=0,runtime_mapped=0,gameplay_verified=0,output_sha256={n:sha(out/n) for n in ('ways.geojsonl.gz','boroughs.geojsonl.gz','borough-name-candidates.csv')})
prior=json.loads((out/'manifest.json').read_text()) if offline else None
if prior:
    prior.pop('offline_exact_replay',None);assert json.loads(encoded(result))==prior,'offline reproduction changed'
    result['offline_exact_replay']=True
write_json(out/'manifest.json',result)
(out/'README.md').write_text('© OpenStreetMap contributors; derived database licensed under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ ; source and terms in manifest. Reference only; no live map change or legal route/access/grade/identity certification.\n')
print('LONDON_OUTER_SUMMARY',json.dumps({k:v for k,v in result.items() if k not in ('boroughs','output_sha256')},sort_keys=True),flush=True)
