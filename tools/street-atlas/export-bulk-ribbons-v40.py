"""Offline preview export for v40. Never replaces gameplay geometry automatically."""
import csv,hashlib,json,math,re,sqlite3,sys
from pathlib import Path
from collections import Counter

ROOT=Path(__file__).resolve().parents[2]
ATLAS=ROOT/'docs/street-atlas'
BASE='158d57112818144cc281f2eac1a25b007aabe1a9'
FRAMES={'london':{'anchor':{'lon':-.1278,'lat':51.5074,'alt':20.0},'bbox':[-.1300,51.4985,-.0725,51.5145]},
        'kc':{'anchor':{'lon':-94.5558,'lat':39.1068,'alt':268.4},'bbox':[-94.784,38.82,-94.344,39.4]}}
def packed(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def save(p,x):p.write_bytes(packed(x)+b'\n')
def rows(p):
    with p.open(newline='') as f:return list(csv.DictReader(f))
def project(lon,lat,anchor):
    a=6378137.;f=1/298.257223563;e2=f*(2-f);phi=math.radians(anchor['lat'])
    d=math.sqrt(1-e2*math.sin(phi)**2);N=a/d;M=a*(1-e2)/d**3
    return math.radians(lon-anchor['lon'])*N*math.cos(phi),-math.radians(lat-anchor['lat'])*M
def runtime_frame(metro):
    city=(ROOT/'axiom0-casino/floor/truth-ave-city.js').read_text()
    core=(ROOT/'axiom0-casino/floor/truth-ave-core.js').read_text()
    if metro=='london':
        city=city.split('const LDN = makeCity({',1)[1]
        a=re.search(r'anchor: Object.freeze\(\{ lat: ([\d.]+), lon: ([-\d.]+), alt: ([\d.]+) \}\)',city)
        box=re.search(r"osmBbox: '([^']+)'",city).group(1)
        s,w,n,e=map(float,box.split(','));bbox=[w,s,e,n]
    else:
        a=re.search(r'KCMO_GEODESIC_ANCHOR = Object.freeze\(\{ lat: ([\d.]+), lon: ([-\d.]+), alt: ([\d.]+) \}\)',core)
        grid=(ROOT/'axiom0-casino/floor/kc-grid.js').read_text()
        match=re.search(r'GRID = Object.freeze\(\{ lat0: ([\d.]+), lon0: ([-\d.]+), dLat: ([\d.]+), dLon: ([\d.]+), rows: (\d+), cols: (\d+) \}\)',grid)
        s,w,dy,dx,nr,nc=map(float,match.groups());bbox=[w,s,round(w+dx*nc,7),round(s+dy*nr,7)]
    lat,lon,alt=map(float,a.groups())
    return {'anchor':{'lon':lon,'lat':lat,'alt':alt},'bbox':bbox}
def safe(metro,s):
    if metro=='kc':return True # source has no grade/elevation metadata: preview only
    tags=s['tags']
    return s['highway'] in ('unclassified','residential','living_street') and not any(
        tags.get(k) not in (None,'no','0') for k in ('bridge','tunnel','covered','layer','indoor','area','ford','junction','access','motor_vehicle','vehicle','service','oneway'))
def ribbon(line,anchor,half_width=4.5):
    # Independent straight quads, rather than forcing sharp bends to a miter.
    # The existing renderer joins bends and terrain; these flat previews do not.
    pts=[project(*p,anchor) for p in line];pos=[];norm=[];uv=[];indices=[];dist=0.
    for (x,z),(u,v) in zip(pts,pts[1:]):
        dx,dz=u-x,v-z;length=math.hypot(dx,dz)
        if length<.05:continue
        nx,nz=dz/length*half_width,-dx/length*half_width
        start=len(pos)//3
        pos.extend((x+nx,0,z+nz,x-nx,0,z-nz,u+nx,0,v+nz,u-nx,0,v-nz))
        norm.extend((0,1,0)*4)
        uv.extend((0,dist,1,dist,0,dist+length,1,dist+length))
        indices.extend((start,start+1,start+2,start+1,start+3,start+2))
        dist+=length
    return pos,norm,uv,indices

def main(cache,out,canonical):
    out.mkdir(exist_ok=True,parents=True)
    runtime={}
    for metro in FRAMES:
        actual=runtime_frame(metro);expected=FRAMES[metro]
        assert actual==expected,(actual,expected)
        runtime[metro]=dict(actual=sha(packed(actual)),expected=sha(packed(expected)),frame=actual)
    metro_rows=[r for v in (29,30) for p in sorted((ATLAS/f'kc-metro-v{v}').glob('identities-*.csv')) for r in rows(p)]
    old={r['street_key']:r for r in [*rows(canonical),*metro_rows,*[r for a in 'ldn stl como jc i70 anc cpt dxb tyo'.split() for r in rows(ATLAS/(a+'.csv')) if 'hold' not in r['mapping'].casefold()]]}
    assert len(old)==9581
    cached={metro:json.loads((cache/f'{metro}-source-backfill.json').read_text()) for metro in FRAMES}
    backfill={r['street_key']:r for a in cached.values() for r in a}
    assert len(backfill)==3014 and set(backfill)<=set(old)
    updates={r['street_key']:r for v in range(30,40) for r in rows(ATLAS/f'kc-metro-v{v}/mapping-updates.csv')}
    db=sqlite3.connect(out/'street-atlas-v40.sqlite')
    db.executescript('''CREATE TABLE streets(identity_key TEXT PRIMARY KEY, canonical_name TEXT, municipality TEXT,
        metro TEXT, game_spaces TEXT, status TEXT, runtime_mapping TEXT, verification TEXT,
        source_id TEXT,source_url TEXT,source_date TEXT, all_source_ids TEXT, source_spellings TEXT,
        reference_lon REAL, reference_lat REAL,min_lon REAL,min_lat REAL,max_lon REAL,max_lat REAL,
        geom_hash TEXT,geometry_json TEXT);
        CREATE TABLE segments(identity_key TEXT,ordinal INTEGER,source_id TEXT,source_url TEXT,source_date TEXT,
        source_name TEXT,tags_json TEXT,geometry_json TEXT,PRIMARY KEY(identity_key,ordinal));
        CREATE TABLE review_holds(metro TEXT,normalized_name TEXT,reason TEXT);''')
    for k,r in sorted(old.items()):
        status='source_geometry_cached_not_runtime' if k in backfill else 'baseline_v39'
        s=backfill.get(k);geom=None;gh=None;bounds=[None]*4
        if s:
            parts=[line for z in s['segments'] for line in z['geometry']['coordinates']]
            geom={'type':'MultiLineString','coordinates':parts};gh=sha(packed(geom))
            pts=[p for line in parts for p in line];bounds=[min(x[0] for x in pts),min(x[1] for x in pts),max(x[0] for x in pts),max(x[1] for x in pts)]
            for i,z in enumerate(s['segments']):
                db.execute('INSERT INTO segments VALUES (?,?,?,?,?,?,?,?)',(k,i,z['source_id'],z['source_url'],z['source_date'],z['source_name'],packed(z.get('tags',{})).decode(),packed(z['geometry']).decode()))
        db.execute('INSERT INTO streets VALUES ('+','.join(['?']*21)+')',(k,r['street'],r['municipality'], 'kc' if k.startswith(('kc-','metro-')) else 'london' if k.startswith('ldn-') else r['frame'],
            r['game_spaces'],status,updates.get(k,r)['mapping'],updates.get(k,r)['verification'],r['source_id'],r['source_url'],r['source_date'],r['all_source_ids'],r['source_spellings'],float(r['longitude']),float(r['latitude']),*bounds,gh,packed(geom).decode() if geom else None))
    held=json.loads((cache/'london-new-name-holds.json').read_text())
    for r in held:db.execute('INSERT INTO review_holds VALUES (?,?,?)',('london',r['normalized_name'],'unreviewed new name; not counted'))
    db.commit()
    # Stable catalog with all identity keys, not a list of individual line segments.
    for metro,group in cached.items():
        folder=out/metro;folder.mkdir(exist_ok=True)
        group=sorted(group,key=lambda r:r['street_key']);catalog=[];chunks=[]
        stats=Counter()
        for chunk_start in range(0,len(group),128):
            payload=dict(anchor=FRAMES[metro]['anchor'],up='Y',preview_only=True,positions=[],normals=[],uvs=[],indices=[],street_ids=[],source_ranges=[])
            for idx,rec in enumerate(group[chunk_start:chunk_start+128],chunk_start):
                rec_segments=rec['segments'];parts=[l for s in rec_segments for l in s['geometry']['coordinates']]
                gh=sha(packed({'type':'MultiLineString','coordinates':parts}))
                cat=dict(idx=idx,id=rec['street_key'],name=rec['street'],municipality=rec['municipality'],game_spaces=rec['game_spaces'],geom_hash=gh,reference=rec['reference'],source_segments=len(rec_segments),preview_segments=0,status='source_geometry_cached_not_runtime')
                for s in rec_segments:
                    if not safe(metro,s):stats['held_segments']+=1;continue
                    for line in s['geometry']['coordinates']:
                        p,n,u,t=ribbon(line,FRAMES[metro]['anchor'])
                        if not t:continue
                        offset=len(payload['positions'])//3;iv=len(payload['indices']);vc=len(p)//3
                        payload['positions'].extend(p);payload['normals'].extend(n);payload['uvs'].extend(u);payload['indices'].extend(i+offset for i in t);payload['street_ids'].extend([idx]*vc)
                        payload['source_ranges'].append([idx,s['source_id'],iv,len(t)])
                        stats['meshed_lines']+=1;cat['preview_segments']+=1
                catalog.append(cat)
                if cat['preview_segments']:stats['preview_identities']+=1
            name=f'ribbons-{chunk_start//128:03}.json';save(folder/name,payload)
            chunks.append(dict(file=name,sha256=sha((folder/name).read_bytes()),vertices=len(payload['positions'])//3,triangles=len(payload['indices'])//3))
        save(folder/'catalog.json',catalog)
        gate=dict(version=40,source_main=BASE,metro=metro,preview_only=True,
                counts=dict(identified=len(old) if metro=='all' else (976 if metro=='london' else 7673),cache_backfilled=len(group),new_identities=0,**stats),
                boundary=runtime[metro],playable_boundary_verified=runtime[metro]['expected']==runtime[metro]['actual'],
                width_m=9,terrain='flat approximation; not collision/navigation geometry',
                new_name_holds=len(held) if metro=='london' else 0,source_name_conflicts=71 if metro=='kc' else 0,chunks=chunks)
        save(folder/'gate.json',gate)
    with (out/'inventory.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow([d[0] for d in db.execute('SELECT * FROM streets LIMIT 0').description]);w.writerows(db.execute('SELECT * FROM streets ORDER BY identity_key'))
    db.close()
if __name__=='__main__':main(*map(Path,sys.argv[1:4]))
