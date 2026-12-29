"""v115 checked-in world-pack geometry screening; not gameplay validation."""
import csv, hashlib, json, math, pathlib, re, subprocess, sys, unicodedata
from collections import Counter, defaultdict
O=pathlib.Path(sys.argv[1]);O.mkdir(parents=True,exist_ok=True)
def norm(x): return ' '.join(unicodedata.normalize('NFKC',x).casefold().split())
def valid(p): return isinstance(p,list) and len(p)==2 and all(isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x) for x in p) and abs(p[0])<=180 and abs(p[1])<=90
def distance(a,b,lat): return math.hypot((b[0]-a[0])*111320*math.cos(math.radians(lat)),(b[1]-a[1])*110990)
def clip(a,b,box):
    # Liang-Barsky exact intersection in geographic coordinate space; local approximation for length.
    w,s,e,n=box;dx=b[0]-a[0];dy=b[1]-a[1];u,v=0.,1.
    for p,q in [(-dx,a[0]-w),(dx,e-a[0]),(-dy,a[1]-s),(dy,n-a[1])]:
        if p==0:
            if q<0:return None
        elif p<0:u=max(u,q/p)
        else:v=min(v,q/p)
        if u>v:return None
    return ([a[0]+u*dx,a[1]+u*dy],[a[0]+v*dx,a[1]+v*dy])
def length(line,box,lat):
    return sum(distance(*q,lat) for a,b in zip(line,line[1:]) if (q:=clip(a,b,box)))
assert round(length([[-2,0],[2,0]],[-1,-1,1,1],0))==222640
assert length([[0,0],[0,0]],[-1,-1,1,1],0)==0
assert length([[-2,2],[-1,1]],[-1,-1,1,1],0)==0
assert length([[-2,2],[2,2]],[-1,-1,1,1],0)==0
assert norm(' North  Road ')!='south road'
places={p[0]:p for p in json.load(open('maps/places.json'))}
london=list(csv.DictReader(open('docs/street-atlas/ldn.csv')))
names=defaultdict(set);ids=defaultdict(set)
for row in london:
    for name in [row['street'],*row.get('source_spellings','').split(' | ')]:names[norm(name)].add(row['street_key'])
    for sid in [row['source_id'],*row.get('all_source_ids','').split(' | ')]:ids[sid.strip()].add(row['street_key'])
def csvout(path,header,rows):
    with path.open('w',newline='',encoding='utf-8') as f:
        w=csv.writer(f);w.writerow(header);w.writerows(rows)
rows=[];ledger=[];londonrows=[];id_places=defaultdict(set);allnames=set();c=Counter();sources=Counter()
for path in sorted(pathlib.Path('maps/streets').glob('*.json'),key=lambda p:(p.stem!='eu-london',p.stem)):
    raw=path.read_bytes();m=json.loads(raw);p=places[m['id']];assert path.stem==p[0] and valid(m['center']) and m['center']==[p[4],p[3]]
    lon,lat=m['center'];half=m['half'];assert half==900
    box=[round(lon-half/(111320*math.cos(math.radians(lat))),6),round(lat-half/110990,6),round(lon+half/(111320*math.cos(math.radians(lat))),6),round(lat+half/110990,6)]
    a=Counter();g=set();raw_names=set();wayids=set()
    for w in m['ways']:
        sid=str(w.get('id',''));name=str(w.get('name',''));line=w.get('line',[]);key=norm(name)
        a['raw_ways']+=1;raw_names.add(name)
        if not sid or not key or len(line)<2 or not all(map(valid,line)):a['invalid']+=1;continue
        source='osm-numeric-candidate' if sid.isdigit() else 'overture-id-candidate'
        sources[source]+=1
        # Existing packs do not preserve provider, extract vintage or upstream ID mapping.
        meters=length(line,box,lat)
        if meters<=1e-6:a['outside_or_touch_only']+=1;continue
        a['positive_overlap']+=1;a['meters']+=meters;g.add(key);wayids.add((source,sid));id_places[(source,sid)].add(m['id']);allnames.add((m['city'],key))
        ref=next(q for x,y in zip(line,line[1:]) if (q:=clip(x,y,box)) and distance(*q,lat)>1e-6)[0]
        ledger.append([m['id'],m['city'],name,key,sid,source,m.get('source'),m.get('fetched'),m.get('license'), 'https://www.openstreetmap.org/way/'+sid if sid.isdigit() else 'https://docs.overturemaps.org/schema/reference/transportation/segment/',round(ref[1],7),round(ref[0],7),round(meters,3),'catalog-only','unverified'])
        if m['id']=='eu-london':
            lm=length(line,[-.1300,51.4985,-.0725,51.5145],lat)
            if lm>1e-6:
                match=ids[sid] if sid.isdigit() else set();byname=names[key]
                londonrows.append([sid,name,w.get('bridge',False),round(lm,3),' | '.join(sorted(match)),' | '.join(sorted(byname)), 'source ID matched' if match else 'name candidate only' if byname else 'unmatched'])
    c.update(a)
    rows.append([m['id'],m['name'],m['city'],m['fetched'],len(raw_names),len(g),len(wayids),a['raw_ways'],a['positive_overlap'],a['outside_or_touch_only'],a['invalid'],round(a['meters']/1000,3),hashlib.sha256(raw).hexdigest(),bool(m.get('credit') and 'ODbL' in m.get('license','')),len(m['ways'])>=1500])
csvout(O/'place-coverage.csv',['place_id','place','city_label_not_verified_municipality','fetched_not_vintage','raw_name_labels','normalized_positive_place_name_groups','distinct_candidate_source_ids','raw_ways','positive_ways','outside_touch_only','invalid','approx_clipped_km','sha256','credit_present','at_cap'],rows)
csvout(O/'global-way-reference.csv',['place_id','city_label','name','normalized_label','candidate_source_id','inferred_provider','pack_source','fetched_not_vintage','license','candidate_reference_url','lat','lon','approx_clipped_m','mapping','verification'],ledger)
csvout(O/'london-offline-overlap.csv',['candidate_source_id','name','bridge_flag_not_grade_validation','approx_clipped_m','canonical_source_id_match','canonical_exact_name_match','status'],londonrows)
# Inspect actual tracked runtime path references without assuming that a catalog file is used.
p=subprocess.run(['git','grep','-n','-E','maps/streets|maps/places.json','--','*.js','*.mjs','*.ts','*.html'],capture_output=True,text=True)
(O/'runtime-reference-search.txt').write_text(p.stdout)
summary=dict(places_declared=len(places),packs=len(rows),missing_places=sorted(set(places)-{r[0] for r in rows}),raw_ways=c['raw_ways'],positive_ways=c['positive_overlap'],invalid=c['invalid'],outside_touch_only=c['outside_or_touch_only'],approx_clipped_km=round(c['meters']/1000,2),raw_place_name_labels=sum(r[4] for r in rows),normalized_place_name_groups=sum(r[5] for r in rows),city_label_name_groups_not_identities=len(allnames),distinct_candidate_source_ids=len(id_places),multi_place_ids=sum(len(v)>1 for v in id_places.values()),at_cap=sum(r[-1] for r in rows),source_type_inferred=dict(sources),london_box_positive_ways=len(londonrows),london_id_matched_ways=sum(bool(r[4]) for r in londonrows),london_name_matched_ways=sum(bool(r[5]) for r in londonrows),london_unmatched_ways=sum(not (r[4] or r[5]) for r in londonrows),london_bridge_flagged=sum(bool(r[2]) for r in londonrows),new_playable=0,runtime_verified=0,gameplay_verified=0,notes='Provider and source vintage unresolved; city label is not verified municipality. Name matches are candidates only. Local footprint not approved gameplay bounds.')
(O/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
print('GLOBAL115 '+json.dumps(summary),flush=True)
assert len(rows)>0 and len({r[0] for r in rows})==len(rows)
