#!/usr/bin/python3
"""Independently validate every reference point against original cached clipped line geometry."""
import collections,gzip,hashlib,json,math,re,sys
from pathlib import Path
from osgeo import osr
root=Path(__file__).resolve().parents[2];floor=root/'axiom0-casino/floor';road=root/'docs/street-atlas/us-regions/mo-i70-corridor-v1'
water,rail,pack=map(Path,sys.argv[1:]);g=json.loads((pack/'gate.json').read_text())
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert sha(floor/'i70-route.js')==g['route_sha256'] and sha(floor/'i70-exits.js')==g['exit_sha256']
for n,h in g['files_sha256'].items():assert sha(pack/n)==h
src=osr.SpatialReference();src.ImportFromEPSG(4326);src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);dst=osr.SpatialReference();dst.ImportFromEPSG(26915);dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(src,dst)
segments=collections.defaultdict(list)
for directory,kind in [(road,'road'),(water,'water'),(rail,'rail')]:
    gate=json.loads((directory/'gate.json').read_text())
    assert sha(directory/'gate.json')==g[f'{kind}_gate_sha256']
    for c in gate['chunks']:
        p=directory/c['file'];assert sha(p)==c.get('sha256',c.get('geometry_sha256'))
        for r in json.load(gzip.open(p,'rt'))['features']:
            prop=r['properties'];n=re.sub(r'[^A-Z0-9]','',str(prop.get('FULLNAME','')).upper());cls=prop['MTFCC']
            k=kind if kind!='road' else 'mainline' if cls=='S1100' and n=='I70' else 'ramp' if cls=='S1630' else None
            if not k:continue
            fp=c.get('countyFips',c.get('county_fips',p.name[:5]));ident=prop['LINEARID'];coords=r['geometry']['coordinates']
            for line in [coords] if r['geometry']['type']=='LineString' else coords:
                m=[tx.TransformPoint(*q)[:2] for q in line]
                for a,b in zip(m,m[1:]):
                    if a==b:continue
                    # Separate bounding envelope check, not builder's grid.
                    segments[k].append((min(a[0],b[0])-250,max(a[0],b[0])+250,min(a[1],b[1])-250,max(a[1],b[1])+250,a,b,ident,fp))
assert {k:len(v) for k,v in segments.items()}==g['source_segments']
rows=list(map(json.loads,(pack/'checkpoints.jsonl').open()));assert len(rows)==1002 and len({r['id'] for r in rows})==1002
route=json.loads(re.sub(r",\s*]","]",re.search(r'export const I70_ROUTE = Object.freeze\((\[.*?\])\);',(floor/'i70-route.js').read_text(),re.S)[1]));assert [[r['mile'],r['lon'],r['lat']] for r in rows]==route
ex=[float(x) for x in re.findall(r'\[(\d+(?:\.\d+)?),\s*[\'\"]',(floor/'i70-exits.js').read_text().split('export const EXITS = [',1)[1].split('];',1)[0])]
verified=0;candidates=[];bins=collections.Counter()
for r in rows:
    x,y=tx.TransformPoint(r['lon'],r['lat'])[:2]
    near={}
    for k,ss in segments.items():
        best=(float('inf'),None,None)
        for l,h,b,t,a,z,i,fp in ss:
            if not (l<=x<=h and b<=y<=t):continue
            dx=z[0]-a[0];dy=z[1]-a[1];t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));d=math.hypot(x-(a[0]+dx*t),y-(a[1]+dy*t))
            if d<=250 and (d,i,fp)<best:best=(d,i,fp)
        v=r['nearest'][k]
        if best[1] is None:assert v is None
        else:
            assert (v['source_linearid'],v['county_fips'])==best[1:]
            assert abs(v['distance_m']-best[0])<.0000011
        near[k]=best[0];verified+=1
    exit_dist=min(abs(r['mile']-m) for m in ex);assert abs(exit_dist-r['listed_game_exit_distance_mile'])<.000001
    eligible=1<=r['mile']<=249 and near['mainline']<=15 and exit_dist>=.55 and near['ramp']>=120 and near['water']>=50 and near['rail']>=50
    assert r['screened_reference_candidate']==eligible and r['gameplay_verified'] is False and r['genine_runtime_mapped'] is False
    if eligible:candidates.append(r);bins[int(r['mile']//10)*10]+=1
assert candidates==json.loads((pack/'reference-pool.json').read_text());assert len(candidates)==g['candidate_count'];assert {str(k):v for k,v in bins.items()}==g['candidate_bins']
v=dict(passed=True,source_checkpoint_count=len(rows),independent_layer_nearest_checks=verified,reference_candidate_count=len(candidates),ten_mile_bins=len(bins),held_checkpoint_count=len(rows)-len(candidates),runtime_mapped=0,gameplay_verified=0,new_playable_identities=0)
(pack/'validation.json').write_text(json.dumps(v,indent=2)+'\n');print(v)
