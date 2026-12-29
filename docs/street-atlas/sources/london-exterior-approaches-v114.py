#!/usr/bin/env python3
"""Reference-only exterior London structure approach evidence, exact OSM endpoint IDs."""
import csv,gzip,hashlib,json,math,pathlib,sys
from collections import Counter,defaultdict
from pyproj import Geod
from shapely.geometry import LineString,box
src,out=map(lambda p:pathlib.Path(p).resolve(),sys.argv[1:3]);offline='--offline' in sys.argv
assert src!=out and src not in out.parents and out not in src.parents
out.mkdir(parents=True,exist_ok=True)
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def js(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False)
m=json.loads((src/'manifest.json').read_text())
assert m['offline_exact_replay'] and m['source_sha256']=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
assert m['counts']['accepted_ways']==m['source_way_replay']==171703
assert m['offline_box']==[-0.1295,51.499,-0.073,51.514]
for n,d in m['output_sha256'].items():assert sha(src/n)==d
PLAY=box(*m['offline_box']);G=Geod(ellps='WGS84')
ROAD=set('motorway trunk primary secondary tertiary unclassified residential living_street motorway_link trunk_link primary_link secondary_link tertiary_link'.split())
def structure(tags):
    b=tags.get('bridge','no')!='no';t=tags.get('tunnel','no')!='no'
    if b and t:return 'conflict'
    return 'bridge' if b else 'tunnel' if t else 'ordinary'
def directions(t):
    d=t.get('oneway','').strip().casefold()
    if d in ('yes','true','1'):return (True,False)
    if d=='-1':return (False,True)
    if d in ('no','false','0'):return (True,True)
    return None
def at_endpoint_direction(t,pos,depart):
    d=directions(t)
    if d is None:return None
    return d[0] if (pos==0)==depart else d[1]
def diff(a,b):return abs((a-b+180)%360-180)
def heading(start,end):
    az,_,dist=G.inv(*start,*end)
    assert math.isfinite(az) and dist>0
    return az
# Anonymous fixtures: forward/reverse/unknown, cross-street angular contrast.
assert at_endpoint_direction({'oneway':'yes'},0,True) and not at_endpoint_direction({'oneway':'yes'},0,False)
assert at_endpoint_direction({'oneway':'-1'},1,True) and not at_endpoint_direction({'oneway':'-1'},0,True)
assert at_endpoint_direction({'oneway':'no'},0,False) and at_endpoint_direction({},0,True) is None
assert diff(359,1)==2 and diff(0,90)==90
assert structure({'bridge':'yes'})=='bridge' and structure({'bridge':'yes','tunnel':'yes'})=='conflict'
assert structure({})=='ordinary'
rows={};ends=defaultdict(list);counter=Counter();allnodes={}
with gzip.open(src/'ways.geojsonl.gz','rt') as f:
    for line in f:
        x=json.loads(line);i=x['id'];p=x['properties'];t=p['tags'];coords=x['geometry']['coordinates'];ns=p['node_ids']
        counter['source_rows']+=1
        assert p['reference_only'] is True and len(coords)==len(ns)>=2 and i not in allnodes
        allnodes[i]=True
        assert p['source_url']==f'https://www.openstreetmap.org/way/{i}'
        if t['highway'] not in ROAD:counter['excluded_nonroad_class']+=1;continue
        kind=structure(t)
        if kind=='conflict':counter['held_structure_tag_conflict']+=1;continue
        if ns[0]==ns[-1]:counter['held_closed_way']+=1;continue
        if not LineString(coords).is_valid or LineString(coords).intersects(PLAY):raise AssertionError('prior geometry drift')
        # Select first distinct neighboring vertex within the source polyline.
        near0=next((v for v in coords[1:] if v!=coords[0]),None)
        near1=next((v for v in reversed(coords[:-1]) if v!=coords[-1]),None)
        if near0 is None or near1 is None:counter['held_degenerate_end']+=1;continue
        rows[i]=(p,kind,ns[0],ns[-1],coords[0],coords[-1],near0,near1)
        ends[ns[0]].append((i,0));ends[ns[-1]].append((i,1));counter['road_ways']+=1;counter[kind+'_ways']+=1
assert counter['source_rows']==171703
def endpoint(row,pos):return row[4+pos]
def neighbor(row,pos):return row[6+pos]
def record(node,s,sp,a,ap,fan):
    sr,ar=rows[s],rows[a];p,q=sr[0],ar[0];sc,ac=endpoint(sr,sp),endpoint(ar,ap)
    assert sc==ac and node==sr[2+sp]==ar[2+ap]
    st,at=p['tags'],q['tags'];deflect=diff(heading(neighbor(ar,ap),ac),heading(sc,neighbor(sr,sp)))
    out_angle=diff(heading(neighbor(sr,sp),sc),heading(ac,neighbor(ar,ap)))
    ins=(at_endpoint_direction(at,ap,False),at_endpoint_direction(st,sp,True))
    outs=(at_endpoint_direction(st,sp,False),at_endpoint_direction(at,ap,True))
    flags=[]
    if fan>2:flags.append('branching_endpoint')
    if min(deflect,out_angle)>30:flags.append('deflection')
    if None in (*ins,*outs):flags.append('direction_unknown')
    elif not(all(ins) or all(outs)):flags.append('direction_conflict')
    # Missing access is unresolved, not evidence of access. Explicit restrictions held.
    if any(t.get(k,'').casefold() not in ('','yes','permissive','designated') for t in (st,at) for k in ('access','motorcar','motor_vehicle')):flags.append('access_tag_review')
    if st.get('junction') or at.get('junction'):flags.append('junction_review')
    return dict(node_id=node,structure_way_id=s,approach_way_id=a,structure_kind=sr[1],lon=sc[0],lat=sc[1],structure_name=st['name'],approach_name=at['name'],structure_normalized=p['normalized_name'],approach_normalized=q['normalized_name'],name_change=p['normalized_name']!=q['normalized_name'],structure_boroughs=p['borough_relations'],approach_boroughs=q['borough_relations'],structure_oneway=st.get('oneway'),approach_oneway=at.get('oneway'),structure_layer=st.get('layer'),approach_layer=at.get('layer'),direction_in_tagged=all(ins) if None not in ins else None,direction_out_tagged=all(outs) if None not in outs else None,in_deflection_deg=round(deflect,6),out_deflection_deg=round(out_angle,6),endpoint_fan=fan,review_flags=flags,reference_only=True)
pairs=[];keys=set()
for n,items in sorted(ends.items()):
    struct=[(i,p) for i,p in items if rows[i][1]!='ordinary']
    ordinary=[(i,p) for i,p in items if rows[i][1]=='ordinary']
    if not struct or not ordinary:continue
    if len(items)>16:counter['held_large_endpoint_fan']+=1;continue
    for s,sp in struct:
        for a,ap in ordinary:
            if endpoint(rows[s],sp)!=endpoint(rows[a],ap):counter['held_node_coordinate_conflict']+=1;continue
            key=(n,s,a);assert key not in keys;keys.add(key)
            pairs.append(record(n,s,sp,a,ap,len(items)))
# Independent set-join replay: structure endpoint IDs intersect ordinary endpoint
# IDs; no coordinate-only conflation or interior crossing is promoted.
struct_at=defaultdict(set);ordinary_at=defaultdict(set)
for i,r in rows.items():
    for n in r[2:4]:(ordinary_at if r[1]=='ordinary' else struct_at)[n].add(i)
replay=set()
for n in struct_at.keys() & ordinary_at.keys():
    if len(struct_at[n])+len(ordinary_at[n])>16:continue
    for s in struct_at[n]:
        for a in ordinary_at[n]:
            sr,ar=rows[s],rows[a];sp=sr[2:4].index(n);ap=ar[2:4].index(n)
            if endpoint(sr,sp)==endpoint(ar,ap):replay.add((n,s,a))
assert replay==keys and pairs
dest=out/'exterior-structure-endpoint-pairs.jsonl.gz';by_kind=Counter();flagged=Counter();bor=Counter();names=set()
with dest.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as z:
    for x in sorted(pairs,key=lambda q:(q['node_id'],q['structure_way_id'],q['approach_way_id'])):
        z.write((js(x)+'\n').encode());by_kind[x['structure_kind']]+=1;flagged.update(x['review_flags']);names.add(x['structure_normalized'])
        for b in set(x['structure_boroughs'])|set(x['approach_boroughs']):bor[b]+=1
s=dict(source_rows=counter['source_rows'],road_ways=counter['road_ways'],pairs=len(pairs),distinct_endpoint_nodes=len({p['node_id'] for p in pairs}),distinct_structure_ways=len({p['structure_way_id'] for p in pairs}),distinct_structure_names=len(names),normalized_name_changes=sum(p['name_change'] for p in pairs),conservative_tag_geometry_review=sum(not p['review_flags'] for p in pairs),paired_by_kind=dict(by_kind),flags=dict(flagged),ways_and_holds=dict(counter),borough_pair_associations=dict(bor),new_playable_streets=0,runtime_mapped=0,gameplay_verified=0)
manifest=dict(source_manifest_sha256=sha(src/'manifest.json'),prior_source_run=52499449640,source=m['source'],source_sha256=m['source_sha256'],license=m['license'],terms=m['terms'],offline_box=m['offline_box'],deflection_review_deg=30,candidate_only=True,summary=s,output_sha256=sha(dest),limitations='Exact shared endpoint in screened named exterior road subset only; no internal crossing, unnamed approaches, route, turn legality, grade, lane, access, spawn, verified street identity or runtime claim.')
if offline:
    old=json.loads((out/'manifest.json').read_text());old.pop('offline_exact_replay',None);assert json.loads(js(manifest))==old
    manifest['offline_exact_replay']=True
(out/'manifest.json').write_text(js(manifest)+'\n')
(out/'README.md').write_text('© OpenStreetMap contributors; derived database licensed under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/. Exterior reference only. No route/access/grade or gameplay claims.\n')
print('LONDON_EXTERIOR_APPROACH_SUMMARY',js(s),flush=True)
