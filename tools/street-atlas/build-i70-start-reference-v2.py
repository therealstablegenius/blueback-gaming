#!/usr/bin/python3
"""Reference-only candidate screen against cached public geometry; never certifies real or game safety."""
import collections,gzip,hashlib,json,math,re,sys
from pathlib import Path
from osgeo import osr
root=Path(__file__).resolve().parents[2];floor=root/'axiom0-casino/floor';road=root/'docs/street-atlas/us-regions/mo-i70-corridor-v1'
water,rail,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
g=json.loads((road/'gate.json').read_text());wg=json.loads((water/'gate.json').read_text());rg=json.loads((rail/'gate.json').read_text())
route=floor/'i70-route.js';exits=floor/'i70-exits.js';assert sha(route)==g['routeSHA256']==wg['route_sha256']==rg['route_sha256']
pts=json.loads(re.sub(r",\s*]","]",re.search(r'export const I70_ROUTE = Object.freeze\((\[.*?\])\);',route.read_text(),re.S)[1]));assert len(pts)==1002
ex=[float(x) for x in re.findall(r'\[(\d+(?:\.\d+)?),\s*[\'\"]',exits.read_text().split('export const EXITS = [',1)[1].split('];',1)[0])];assert len(ex)>60
src=osr.SpatialReference();src.ImportFromEPSG(4326);src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
dst=osr.SpatialReference();dst.ImportFromEPSG(26915);dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(src,dst)
def metric(p):return tx.TransformPoint(*p)[:2]
size=500.;limit=250.;grid=collections.defaultdict(list);segs=[];counts=collections.Counter()
def add(kind,ident,fp,line):
    coords=[metric(p) for p in line]
    for a,b in zip(coords,coords[1:]):
        if a==b:continue
        k=len(segs);segs.append((kind,ident,fp,a,b));counts[kind]+=1
        for x in range(math.floor(min(a[0],b[0])/size),math.floor(max(a[0],b[0])/size)+1):
            for y in range(math.floor(min(a[1],b[1])/size),math.floor(max(a[1],b[1])/size)+1):grid[x,y].append(k)
for directory,gate,kind in [(road,g,'road'),(water,wg,'water'),(rail,rg,'rail')]:
    for c in gate['chunks']:
        p=directory/c['file'];assert sha(p)==c.get('sha256',c.get('geometry_sha256')),p
        fp=c.get('countyFips',c.get('county_fips',p.name[:5]))
        for r in json.load(gzip.open(p,'rt'))['features']:
            prop=r['properties'];cls=prop['MTFCC'];name=re.sub(r'[^A-Z0-9]','',str(prop.get('FULLNAME','')).upper())
            target=kind if kind!='road' else 'mainline' if cls=='S1100' and name=='I70' else 'ramp' if cls=='S1630' else None
            if not target:continue
            geom=r['geometry'];lines=[geom['coordinates']] if geom['type']=='LineString' else geom['coordinates']
            for line in lines:add(target,prop['LINEARID'],fp,line)
assert set(counts)=={'mainline','ramp','water','rail'}
def distance(p,a,b):
    dx=b[0]-a[0];dy=b[1]-a[1];f=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(p[0]-a[0]-f*dx,p[1]-a[1]-f*dy)
records=[];held=collections.Counter();bins=collections.Counter()
for mile,lon,lat in pts:
    p=metric((lon,lat));ids=set()
    for x in range(math.floor((p[0]-limit)/size),math.floor((p[0]+limit)/size)+1):
        for y in range(math.floor((p[1]-limit)/size),math.floor((p[1]+limit)/size)+1):ids.update(grid[x,y])
    nearest={}
    for i in ids:
        kind,ident,fp,a,b=segs[i];d=distance(p,a,b)
        if d<=limit and (kind not in nearest or (d,ident,fp)<nearest[kind]):nearest[kind]=(d,ident,fp)
    offset=lambda k:nearest.get(k,(float('inf'),None,None))[0]
    exit_dist=min(abs(mile-x) for x in ex)
    reasons=[]
    if not 1<=mile<=249:reasons.append('route_end_margin')
    if offset('mainline')>15:reasons.append('mainline_offset_gt15m')
    if exit_dist<.55:reasons.append('listed_game_exit_lt0.55mi')
    if offset('ramp')<120:reasons.append('source_ramp_lt120m')
    if offset('water')<50:reasons.append('source_linearwater_lt50m')
    if offset('rail')<50:reasons.append('source_rail_lt50m')
    held.update(reasons)
    record=dict(id=f'mo-i70-reference-{round(mile*100):05d}',mile=mile,lon=lon,lat=lat,listed_game_exit_distance_mile=round(exit_dist,6),nearest={k:dict(distance_m=round(nearest[k][0],6),source_linearid=nearest[k][1],county_fips=nearest[k][2]) if k in nearest else None for k in counts},hold_reasons=reasons,screened_reference_candidate=not reasons,genine_runtime_mapped=False,gameplay_verified=False)
    if not reasons:bins[int(mile//10)*10]+=1
    records.append(record)
with (out/'checkpoints.jsonl').open('w') as f:
    for r in records:f.write(json.dumps(r,separators=(',',':'))+'\n')
candidates=[r for r in records if r['screened_reference_candidate']]
with (out/'reference-pool.json').open('w') as f:json.dump(candidates,f,separators=(',',':'));f.write('\n')
summary=dict(version=2,source='MoDOT route plus Census TIGER/Line 2026 public road, linear-water and rail reference',source_date=g['sourceRelease'],source_terms=g['sourceTerms'],route_sha256=sha(route),exit_sha256=sha(exits),road_gate_sha256=sha(road/'gate.json'),water_gate_sha256=sha(water/'gate.json'),rail_gate_sha256=sha(rail/'gate.json'),crs='EPSG:26915 metric nearest geometry; output EPSG:4326 WGS84',checkpoints=len(records),source_segments=dict(counts),search_radius_m=limit,candidate_count=len(candidates),candidate_bins=dict(sorted(bins.items())),hold_reason_counts=dict(held),runtime_mapped=0,gameplay_verified=0,new_playable_identities=0,limitations='Offline source reference screen only. Nearest named I-70 centerline may be either carriageway. Null means no source geometry within 250m in retained clipped layers, not absence. Thresholds are conservative review filters, not real-world safe stopping criteria, verified access, grade, lane, collision, or spawn certification. Not activated in Genine.')
summary['files_sha256']={k:sha(out/k) for k in ('checkpoints.jsonl','reference-pool.json')};(out/'gate.json').write_text(json.dumps(summary,indent=2,sort_keys=True)+'\n');print(summary)
