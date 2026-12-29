#!/usr/bin/env python3
"""I-70 public directional geometry reference screen for ALL 1,002 retained route samples.
No new source geometry from MoDOT is republished: public layer has no explicit
redistribution license. Persist only derived QA offsets and source IDs/checksums.
No spawn eligibility, road access, topology, legal routing or game activation.
"""
import collections,gzip,hashlib,json,math,pathlib,re,subprocess,sys,tempfile,urllib.parse
from pyproj import Transformer
from shapely.geometry import LineString,Point,shape
from shapely.ops import transform
from shapely.strtree import STRtree

out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
root=pathlib.Path('docs/street-atlas')
prior=json.loads((root/'us-regions/mo-i70-v75-coincident-direction.json').read_text())
prior_miles={r['mile'] for r in prior['rows']};assert len(prior_miles)==505
route=root/'sources/i70-v93-cross-source.json'
references=json.loads(route.read_text())['rows'];assert len(references)==1002 and len({r['mile'] for r in references})==1002
src=root/'us-regions/mo-i70-corridor-v1'
gate=json.loads((src/'gate.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
tr=Transformer.from_crs(4326,26915,always_xy=True)
def metric(p):
    x,y=tr.transform(*p[:2])
    if not math.isfinite(x) or not math.isfinite(y):raise ValueError('nonfinite projection')
    return (x,y)
def i70(n):
    return bool(re.fullmatch(r'(?:I|IS|INTERSTATE)[\s-]*0*70(?:[\s-]+(?:E|W|EAST|WEST|EB|WB))?',str(n).strip().upper()))
assert all(i70(n) for n in ['I-70','I 70','Interstate 70','IS 70 E']) and not any(i70(n) for n in ['I-170','I-470','I-70 Business','I-70 Ramp'])
def primary(p):
    p={k.lower():v for k,v in p.items()}
    nm=p.get('fullname',p.get('name',p.get('street','')))
    code=p.get('mtfcc',p.get('class',p.get('roadclass','')))
    id=str(p.get('linearid',p.get('source_id',p.get('sourceid',p.get('id','')))))
    return nm,code,id
def explode(f):
    g=shape(f['geometry'])
    if g.geom_type=='LineString': return [g]
    if g.geom_type=='MultiLineString': return list(g.geoms)
    return []
T=[];Tmeta=[]
for chunk in gate['chunks']:
    path=src/chunk['file'];raw=path.read_bytes();assert sha(raw)==chunk['sha256']
    decoded=gzip.decompress(raw);assert sha(decoded)==chunk['geojsonSha256']
    features=json.loads(decoded)['features']
    for f in features:
        nm,code,id=primary(f['properties'])
        if not (i70(nm) and code=='S1100'):continue
        if not re.fullmatch(r'\d+',id): raise ValueError('unusable source ID')
        for l in explode(f):
            coords=list(l.coords)
            for p,q in zip(coords,coords[1:]):
                a,b=metric(p),metric(q)
                if a==b:continue
                T.append(LineString([a,b]));Tmeta.append((id,chunk['countyFips']))
assert T, 'no named I-70 primary roads; inspect actual source schema'
print('I70_TIGER_SOURCE '+json.dumps({'segments':len(T),'distinct_source_ids':len({o[0] for o in Tmeta})}),flush=True)
treeT=STRtree(T)
def closest(tree,lines,p):
    # Multiple equal nearest candidates are counted; stable index breaks exact ties.
    indices=tree.query_nearest(p,all_matches=True)
    k=int(min(indices));g=lines[k]
    coords=list(g.coords)
    a,b=coords[0],coords[1]
    dx,dy=b[0]-a[0],b[1]-a[1];l2=dx*dx+dy*dy
    f=max(0.,min(1.,((p.x-a[0])*dx+(p.y-a[1])*dy)/l2))
    q=Point(a[0]+f*dx,a[1]+f*dy)
    d=p.distance(q)
    assert abs(d-p.distance(g))<1e-7
    return k,q,d,(dx,dy),len(indices)
coords=[Point(metric([r['lon'],r['lat']])) for r in references]
control=[]; id_matches=0
for r,p in zip(references,coords):
    i,_,d,_,_=closest(treeT,T,p)
    control.append(abs(d-r['nearest_offset_m']))
    id_matches+=Tmeta[i][0]==str(r['nearest_tiger_source_id'])
baseline={'reference_rows':len(control),'offset_matches_0_01m':sum(x<=.01 for x in control),'offset_holds_gt_0_01m':sum(x>.01 for x in control),'nearest_source_ids_equal':id_matches,'max_difference_m':max(control)}
print('I70_BASELINE '+json.dumps(baseline),flush=True)
# First exact-head gate measured 462/1002 previously rounded offsets inside 0.01m,
# maximum 0.052621180066m. Keep every failure visible; reproduce the observed
# disagreement instead of silently widening the previous tolerance. The current
# independent metric geometry screen can still run, but those rows stay held.
assert len(T)==8399 and len({o[0] for o in Tmeta})==31
assert baseline['offset_matches_0_01m']==462 and abs(max(control)-.05262118006628924)<1e-6,'baseline drift pattern changed'
(out/'baseline-diagnostic.json').write_text(json.dumps(baseline,indent=2)+'\n')

url='https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer/1'
query={'where':"NAME LIKE '%70%' AND DIRECTION IN ('E','W')",'outFields':'OBJECTID,NAME,DESG,DIRECTION,FULL_NAME','returnGeometry':'true','returnM':'false','returnZ':'false','outSR':'4326','f':'json'}
query_url=url+'/query?'+urllib.parse.urlencode(query)
with tempfile.TemporaryDirectory() as tmp:
    temp=pathlib.Path(tmp)/'modot.json'
    result=None
    for attempt in range(2):
        p=subprocess.run(['curl','-fLsS','--connect-timeout','10','--max-time','70','--max-filesize','20000000','-o',str(temp),query_url],capture_output=True,text=True)
        if p.returncode==0:
            try:
                raw=temp.read_bytes();d=json.loads(raw)
                if 'features' in d and not d.get('exceededTransferLimit') and not d.get('error'):
                    result=d;digest=sha(raw);break
            except (OSError,ValueError):pass
    if result is None:
        summary={'source_url':url,'query':query,'status':'provider-held','baseline_diagnostic':baseline,'reason':'bounded public response could not be validated','runtime_mapped':0,'gameplay_verified':0,'spawn_eligible':0,'new_playable_streets':0}
        (out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
        print('I70_SUMMARY '+json.dumps(summary),flush=True);sys.exit(2)
# No raw provider response is written to repo, artifacts or reusable runtime assets.
assert result.get('spatialReference',{}).get('wkid')==4326 or result.get('spatialReference',{}).get('latestWkid')==4326,'unexpected or missing output CRS'
M={d:[] for d in 'EW'};Mmeta={d:[] for d in 'EW'};kept=set();names=collections.Counter()
for f in result['features']:
    a=f.get('attributes',{});n=str(a.get('NAME','')).strip().upper();desg=str(a.get('DESG','')).strip().upper();direction=a.get('DIRECTION')
    if not (i70(n) or (n in {'70','070'} and desg in {'IS','I','INTERSTATE'})):continue
    if direction not in M:continue
    oid=a['OBJECTID'];assert oid not in kept;kept.add(oid);names[(n,desg,direction)]+=1
    for path in f.get('geometry',{}).get('paths',[]):
        for p,q in zip(path,path[1:]):
            u,v=metric(p),metric(q)
            if u==v:continue
            M[direction].append(LineString([u,v]));Mmeta[direction].append(oid)
assert all(M.values()),'no eligible directional mainline geometry'
print('I70_MODOT_SOURCE '+json.dumps({'eligible_objects':len(kept),'source_names':[list(k)+[v] for k,v in sorted(names.items())],'segments':{d:len(M[d]) for d in M},'sha256':digest}),flush=True)
trees={d:STRtree(M[d]) for d in M}
rows=[];counts=collections.Counter();band=collections.defaultdict(collections.Counter)
for r,p,drift in zip(references,coords,control):
    row={'baseline_offset_difference_m':round(drift,9),'mile':r['mile'],'prior_start_screen_reference':r['mile'] in prior_miles,'direction':{}}
    vectors=[];points=[]
    for d in 'EW':
        idx,q,off,v,ties=closest(trees[d],M[d],p)
        i,_,to_tiger,_,tt=closest(treeT,T,q)
        row['direction'][d]={'modot_object_id':Mmeta[d][idx],'reference_offset_m':round(off,6),'tiger_linearid':Tmeta[i][0],'tiger_county':Tmeta[i][1],'tiger_offset_m':round(to_tiger,6),'equidistant_modot_segments':ties,'equidistant_tiger_segments':tt}
        points.append(q);vectors.append(v)
    e,w=(row['direction'][x] for x in 'EW')
    sep=points[0].distance(points[1])
    # This is unoriented geometric alignment (not lane direction or clearance).
    dot=abs(sum(a*b for a,b in zip(*vectors))/(math.hypot(*vectors[0])*math.hypot(*vectors[1])))
    ang=math.degrees(math.acos(max(-1.,min(1.,dot))))
    row['pair_separation_m']=round(sep,6);row['unoriented_tangent_difference_deg']=round(ang,6)
    flags=[]
    if drift>.01:flags.append('prior_offset_replay_gt_0_01m')
    if max(e['reference_offset_m'],w['reference_offset_m'])>25: flags.append('reference_offset_gt25m')
    if sep>=50:flags.append('pair_separation_ge50m')
    if max(e['tiger_offset_m'],w['tiger_offset_m'])>15:flags.append('tiger_offset_gt15m')
    if e['tiger_linearid']==w['tiger_linearid']:flags.append('same_tiger_id')
    if ang>30:flags.append('tangent_difference_gt30deg')
    if e['equidistant_modot_segments']>1 or w['equidistant_modot_segments']>1 or e['equidistant_tiger_segments']>1 or w['equidistant_tiger_segments']>1:flags.append('nearest_tie')
    row['flags']=flags;row['reference_screen_only']=True
    k='prior_505' if row['prior_start_screen_reference'] else 'remaining_497'
    for group in (counts,band[int(r['mile']//25)*25]):
        group['rows']+=1;group[k]+=1
        for flag in flags:group[flag]+=1
        if not flags:group['no_review_flags']+=1;group[k+'_no_review_flags']+=1
    rows.append(row)
assert counts['rows']==1002 and counts['prior_505']==505 and counts['remaining_497']==497
summary={'version':105,'source_url':url,'query':query,'source_response_sha256':digest,'source_status':'public query reference only; redistribution terms not established; raw not republished','route_reference_sha256':sha(route.read_bytes()),'tiger_source_gate_sha256':sha((src/'gate.json').read_bytes()),'metric_crs':'EPSG:26915','source_crs':'EPSG:4326','directional_segment_counts':{d:len(M[d]) for d in M},'eligible_source_objects':len(kept),'counts':dict(counts),'bands':{str(k):dict(v) for k,v in sorted(band.items())},'baseline_diagnostic':baseline,'limits':'All rows are geometric QA references. Earlier exclusions are not revoked. Pair distance is not roadway width, tangent orientation is not lawful direction. No grade, access, navigation or safe spawn certification. Current public source is not the old pinned vintage.','runtime_mapped':0,'gameplay_verified':0,'spawn_eligible':0,'new_playable_streets':0}
(out/'summary.json').write_text(json.dumps(summary,indent=2,sort_keys=True)+'\n')
(out/'screen.json').write_text(json.dumps(rows,indent=2)+'\n')
print('I70_SUMMARY '+json.dumps(summary,sort_keys=True),flush=True)
