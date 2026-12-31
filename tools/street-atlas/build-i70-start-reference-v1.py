#!/usr/bin/env python3
"""Select reference-only Missouri mainline game start candidates; not real-world safety advice."""
import gzip,hashlib,json,math,re,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2];floor=root/'axiom0-casino/floor';corr=root/'docs/street-atlas/us-regions/mo-i70-corridor-v1';out=Path(sys.argv[1])
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
g=json.loads((corr/'gate.json').read_text());route=(floor/'i70-route.js').read_text();m=re.search(r'export const I70_ROUTE = Object.freeze\((\[.*?\])\);',route,re.S);pts=json.loads(re.sub(r",\s*]", "]", m[1])); assert len(pts)==1002
exits=(floor/'i70-exits.js').read_text().split('export const EXITS = [',1)[1].split('];',1)[0];ex=[float(x) for x in re.findall(r'\[(\d+(?:\.\d+)?),\s*[\'\"]',exits)];assert len(ex)>60
segments=[]
for c in g['chunks']:
 f=corr/c['file'];assert sha(f)==c['sha256']
 for r in json.load(gzip.open(f,'rt'))['features']:
  p=r['properties'];n=re.sub(r'[^A-Z0-9]','',str(p.get('FULLNAME','')).upper())
  if p['MTFCC']!='S1100' or n!='I70':continue
  line=r['geometry']['coordinates'];segments.extend((a,b,p['LINEARID'],c['countyFips']) for a,b in zip(line,line[1:]))
assert segments

def nearest(lon,lat):
 E=111195;L=E*math.cos(math.radians(lat));best=(float('inf'),None,None)
 for a,b,i,fp in segments:
  x,y=(a[0]-lon)*L,(a[1]-lat)*E;u,v=(b[0]-lon)*L,(b[1]-lat)*E;dx,dy=u-x,v-y;t=min(1,max(0,-(x*dx+y*dy)/(dx*dx+dy*dy or 1)));d=math.hypot(x+dx*t,y+dy*t)
  if d<best[0]:best=(d,i,fp)
 return best
candidates=[];holds=[]
for lo in range(0,250,10):
 mid=lo+5;eligible=[]
 for mile,lon,lat in pts:
  if not lo<mile<lo+10 or mile<1 or mile>249:continue
  exit_dist=min(abs(mile-x) for x in ex)
  if exit_dist<.55:continue
  d,ident,fp=nearest(lon,lat)
  if d<=20:eligible.append((abs(mile-mid),d,mile,lon,lat,ident,fp,exit_dist))
 if not eligible:holds.append(dict(bin_mile=lo,reason='no 20m reference match at least 0.55 game route mile from listed exits'));continue
 _,d,mile,lon,lat,ident,fp,exit_dist=min(eligible)
 candidates.append(dict(id=f'mo-i70-reference-{int(mile*100):05d}',mile=mile,lon=lon,lat=lat,source_linearid=ident,county_fips=fp,nearest_tiger_named_mainline_offset_m=round(d,4),distance_to_nearest_listed_game_exit_mile=round(exit_dist,4),source_reference_only=True,genine_runtime_mapped=False,gameplay_verified=False))
assert len(candidates)>=20 and len(set(c['id'] for c in candidates))==len(candidates)
o=dict(version=1,route_source='Missouri Department of Transportation',route_module_sha256=sha(floor/'i70-route.js'),exit_module_sha256=sha(floor/'i70-exits.js'),corridor_gate_sha256=sha(corr/'gate.json'),source_date=g['sourceRelease'],source_terms=g['sourceTerms'],source_mainline_segments=len(segments),source_points=len(pts),candidates=candidates,held_bins=holds,runtime_mapped=0,gameplay_verified=0,new_playable_identities=0,limits='One representative per 10-mile bin, MoDOT centerline and TIGER named I-70 source comparison, not surveyed lane geometry or real-world safe stopping, not activated in Genine. The known exits are game data, not exhaustive intersections. Local game spawn validation separate.')
out.write_text(json.dumps(o,indent=2)+'\n');print(len(candidates),len(holds),max(c['nearest_tiger_named_mainline_offset_m'] for c in candidates),flush=True)
