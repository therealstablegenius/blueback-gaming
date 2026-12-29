"""Pin London source ways and test positive spatial/name matches, not identity promotion."""
import csv, json, pathlib, subprocess, sys, hashlib, time, re, unicodedata, math
from collections import defaultdict,Counter
import osmium
from shapely.geometry import LineString, box, mapping, Point
from shapely.ops import transform
from pyproj import Transformer
O=pathlib.Path(sys.argv[1]);O.mkdir(parents=True,exist_ok=True)
p=pathlib.Path(sys.argv[2]);p.parent.mkdir(parents=True,exist_ok=True)
URL='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf'
PIN='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
if not p.exists():
    assert '--offline' not in sys.argv
    for i in range(2):
        tmp=p.with_suffix('.partial');tmp.unlink(missing_ok=True)
        c=subprocess.run(['curl','-fLsS','--retry','1','--connect-timeout','15','--max-time','180','--max-filesize','250000000','-o',str(tmp),URL])
        if c.returncode==0 and tmp.exists() and sha(tmp)==PIN:tmp.rename(p);break
        tmp.unlink(missing_ok=True)
        time.sleep(2)
assert sha(p)==PIN
B=box(-.1300,51.4985,-.0725,51.5145)
T=Transformer.from_crs(4326,32630,always_xy=True).transform
def norm(s):
    v=re.sub(r'[^\w ]',' ',unicodedata.normalize('NFKC',s).casefold()).split()
    if v:v[-1]={'rd':'road','st':'street','ave':'avenue','ln':'lane','dr':'drive','pl':'place','ct':'court','sq':'square','gdns':'gardens','cl':'close'}.get(v[-1],v[-1])
    return ' '.join(v)
assert norm('North Example Rd.')=='north example road' and norm('South Example Rd.')!=norm('North Example Rd.')
def line(x):
    g=LineString(x);assert g.is_valid and not g.is_empty and g.length>0
    return g
C=defaultdict(set);direct=defaultdict(set)
for row in csv.DictReader(open('docs/street-atlas/ldn.csv')):
    for x in [row['street'],*row['source_spellings'].split(' | ')]:C[norm(x)].add(row['street_key'])
    for x in re.findall(r'\d+',row['all_source_ids']):direct[int(x)].add(row['street_key'])
P=json.load(open('maps/streets/eu-london.json'));wanted=defaultdict(list)
for w in P['ways']:
    g=line(w['line']).intersection(B)
    if g.length<=0:continue
    wanted[norm(w['name'])].append((w,transform(T,g)))
G=defaultdict(list)
class Roads(osmium.SimpleHandler):
    def way(self,w):
        t=w.tags;names=set(norm(x) for k in ('name','alt_name','official_name','loc_name') for x in (t.get(k) or '').split(';') if x.strip())
        if not names.intersection(wanted) or not t.get('highway'):return
        if t.get('access') in {'private','no','customers','permit','delivery','destination'} or t.get('service') in {'driveway','parking_aisle','emergency_access','drive-through'} or t.get('area')=='yes' or t.get('indoor')=='yes':return
        try:
            coords=[(n.lon,n.lat) for n in w.nodes];g=line(coords).intersection(B)
        except Exception:return
        if g.length<=0:return
        obj=(int(w.id),transform(T,g),{k:t.get(k) for k in ('name','highway','bridge','tunnel','layer','oneway','ref') if t.get(k) is not None},coords,str(w.timestamp))
        for name in sorted(names.intersection(wanted)):G[name].append(obj)
Roads().apply_file(str(p),locations=True,idx='flex_mem')
def fraction(a,b):
    # Portion of candidate geometry within independently sourced OSM centerline buffer.
    return max(0,min(1,a.intersection(b.buffer(8)).length/a.length))
assert fraction(LineString([(0,0),(100,0)]),LineString([(0,1),(100,1)]))>.99
assert fraction(LineString([(0,0),(100,0)]),LineString([(0,20),(100,20)]))==0
rows=[];stats=Counter();used={}
for name,ww in sorted(wanted.items()):
    for w,g in ww:
        candidates=[]
        for wid,h,tags,coords,ts in G[name]:
            overlap=fraction(g,h)
            if overlap<=0:continue
            candidates.append((wid,round(overlap,6),round(g.distance(h),3),tags,coords,ts))
        candidates.sort(key=lambda x:(-x[1],x[2],x[0]))
        near=[a for a in candidates if a[1]>=.8]
        best=near[0] if len(near)==1 else None
        status='unique_geometry_candidate' if best else 'ambiguous' if len(near)>1 else 'partial_or_unmatched'
        stats[status]+=1;stats['pack_ways']+=1
        stats['bridge_flagged_pack']+=int(bool(w.get('bridge')))
        stats['canonical_name_candidate']+=int(bool(C[name]))
        if best:stats['unique_candidate_source_id_in_canonical']+=int(bool(direct[best[0]]));used[best[0]]=best
        rows.append([w['id'],w['name'],bool(w.get('bridge')),round(g.length,3),status,','.join(map(str,sorted(C[name]))),';'.join(f'{a[0]}:{a[1]}:{a[2]}' for a in candidates),best[0] if best else '',best[5] if best else '', 'https://www.openstreetmap.org/way/'+str(best[0]) if best else '', ' | '.join(sorted(direct[best[0]])) if best else ''])
with (O/'london-pack-source-comparison.csv').open('w',newline='') as f:
    w=csv.writer(f);w.writerow(['pack_id','pack_name','pack_bridge_flag','clipped_m','status','canonical_name_review','osm_way_overlap_fraction_distance_m','unique_candidate_osm_way','osm_timestamp','osm_url','existing_canonical_source_keys']);w.writerows(rows)
with (O/'unique-source-candidates.geojsonl').open('w') as f:
    for wid,a in sorted(used.items()):
        f.write(json.dumps(dict(type='Feature',id=wid,geometry=dict(type='LineString',coordinates=a[4]),properties=dict(tags=a[3],timestamp=a[5],source_url='https://www.openstreetmap.org/way/'+str(wid),reference_only=True)),sort_keys=True)+'\n')
summary=dict(stats,source=URL,sha256=PIN,license='ODbL 1.0 © OpenStreetMap contributors',terms='https://www.openstreetmap.org/copyright',source_date='2026-12-24',crs='EPSG:4326',metric_crs='EPSG:32630',buffer_m=8,threshold=.8,new_playable=0,runtime_verified=0,gameplay_verified=0)
(O/'manifest.json').write_text(json.dumps(summary,sort_keys=True,indent=2)+'\n')
print('LONDON116 '+json.dumps(summary,sort_keys=True),flush=True)
assert stats['pack_ways']>0 and stats['pack_ways']==sum(stats[x] for x in ('unique_geometry_candidate','ambiguous','partial_or_unmatched'))
