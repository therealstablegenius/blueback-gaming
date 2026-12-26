"""Recheck all seven counties intersecting the existing grid; include named S1200 secondary roads.
No count for a segment, lane, direction variant or connected municipal continuation.
Requires GDAL; uses seven road and two incorporated-place archives.
"""
import csv,json,math,re,sys
from collections import defaultdict,Counter
from pathlib import Path
from osgeo import ogr,osr
if len(sys.argv)!=4: raise SystemExit("usage: extract-kc-metro-v33.py INVENTORY_DIR SOURCE_CACHE_DIR OUTPUT_JSON")
base,cache,out=map(Path,sys.argv[1:])
wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
def transform(layer):
 s=layer.GetSpatialRef().Clone();s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return osr.CoordinateTransformation(s,wgs)
grid=ogr.CreateGeometryFromWkt('POLYGON ((-94.784 38.82,-94.344 38.82,-94.344 39.4,-94.784 39.4,-94.784 38.82))')
munis={};incorporated=None
for state in ('20','29'):
 ds=ogr.Open('/vsizip/'+str(cache/f'place-{state}.zip'));lyr=ds.GetLayer();tx=transform(lyr)
 for f in lyr:
  if f.GetField('LSAD') not in ('25','43','47'):continue
  p=f.GetGeometryRef().Clone();p.Transform(tx)
  if not p.IsValid():p=p.MakeValid()
  if not p.Intersects(grid):continue
  p=p.Intersection(grid)
  incorporated=p.Clone() if incorporated is None else incorporated.Union(p)
  p=p.Buffer(-.00005)
  if not p.IsEmpty():munis[f.GetField('GEOID')]=(f.GetField('NAME')+(', KS' if state=='20' else ', MO'),p,p.GetEnvelope())
uninc=grid.Difference(incorporated).Buffer(-.00005)
county_names={'29095':'Jackson County, MO','29047':'Clay County, MO','29165':'Platte County, MO','29037':'Cass County, MO','20209':'Wyandotte County, KS','20091':'Johnson County, KS','20103':'Leavenworth County, KS'}
suffix={'street':'st','avenue':'ave','boulevard':'blvd','road':'rd','drive':'dr','place':'pl','court':'ct','terrace':'ter','lane':'ln','parkway':'pkwy','trafficway':'trfy','circle':'cir','highway':'hwy','trail':'trl','north':'n','south':'s','east':'e','west':'w','northeast':'ne','northwest':'nw','southeast':'se','southwest':'sw','square':'sq','plaza':'plz','crescent':'cres','aven':'ave','av':'ave','blv':'blvd','ctr':'ct','terr':'ter'}
dirs={'n','s','e','w','ne','nw','se','sw'}
types={'st','ave','blvd','rd','dr','pl','ct','ter','ln','pkwy','trfy','cir','trl','way','sq','plz','cres'}
def norm(s):
 s=s.lower().replace('’','').replace("'","").replace('&',' and ')
 return ' '.join(suffix.get(w,re.sub(r'^(\d+)(st|nd|rd|th)$',r'\1',w)) for w in re.findall('[a-z0-9]+',s))
def low(k):return ' '.join(w for w in k.split() if w not in dirs)
def stem(k):
 a=[w for w in k.split() if w not in dirs]
 while len(a)>1 and a[-1] in types:a.pop()
 return ' '.join(a)
def lines(g):
 if g.GetGeometryName()=='LINESTRING':yield g
 elif g.GetGeometryCount():
  for i in range(g.GetGeometryCount()):yield from lines(g.GetGeometryRef(i))
def dist(a,b):return math.hypot((a[0]-b[0])*111195*math.cos(math.radians((a[1]+b[1])/2)),(a[1]-b[1])*111195)
def env_d(a,b):
 return math.hypot(max(a[0]-b[1],b[0]-a[1],0),max(a[2]-b[3],b[2]-a[3],0))
# Prior ledger is the authoritative hold: all source IDs, normalized names,
# existing municipality assignments, and reference coordinates are retained.
known_ids=set();known_place=set();known_refs=defaultdict(list);known_stems=set()
files=[base/'kc.csv',base/'i70.csv',*sorted((base/'kc-metro-v29').glob('identities-*.csv')),*sorted((base/'kc-metro-v30').glob('identities-*.csv'))]
for p in files:
 with p.open(newline='') as fh:
  for r in csv.DictReader(fh):
   keys={norm(n) for n in [r['street'],*r.get('source_spellings','').split('|')] if n.strip()}
   geo=r.get('jurisdiction_id') or r.get('municipality_geoid') or ('2938000' if p.name=='kc.csv' else '')
   known_ids.update(re.findall(r'\d{8,}',r['source_id']+'|'+r['all_source_ids']))
   for k in keys:
    if geo:known_place.add((geo,low(k)))
    known_stems.add(stem(k))
    try:
     x,y=float(r['longitude']),float(r['latitude'])
     pt=ogr.CreateGeometryFromWkt(f'POINT ({x} {y})')
     known_refs[stem(k)].append((r['street_key'],pt,pt.GetEnvelope()))
    except (TypeError,ValueError):pass
# Full county geometries, including roads outside the clipping polygon,
# guard against extending a single road across a city line and re-counting it.
raw={}; index=defaultdict(set); groups=defaultdict(list);edges=defaultdict(set);edges_ids=defaultdict(set)
raw_munis=defaultdict(set)
counties=('29095','29047','29165','29037','20209','20091','20103')
for c in counties:
 ds=ogr.Open('/vsizip/'+str(cache/f'{c}.zip'));lyr=ds.GetLayer();tx=transform(lyr)
 for f in lyr:
  n=f.GetField('FULLNAME') or '';k=norm(n)
  if not k:continue
  g=f.GetGeometryRef().Clone();g.Transform(tx);b=g.GetEnvelope();rid=str(f.GetField('LINEARID'))
  # Retain duplicate-county instances separately to catch divergent geometry.
  ident=(c,rid);raw[ident]=(k,g,b);index[stem(k)].add(ident)
  if not g.Intersects(grid):continue
  for ln in lines(g):
   pts=[(round(p[0],6),round(p[1],6)) for p in ln.GetPoints()]
   for a,z in zip(pts,pts[1:]):
    if dist(a,z)>=10:
     e=tuple(sorted((a,z)));edges[e].add(k);edges_ids[e].add(ident)
  if f.GetField('MTFCC') not in ('S1400','S1200') or not any(w in types for w in k.split()) or re.search(r'\b(ramp|rmp|access|private|unnamed|service|hwy|highway|interstate|route|alley|parking|driveway|connector)\b',k):continue
  for geo,(city,p,pb) in [*munis.items(),('uninc-'+c,('Unincorporated '+county_names[c],uninc,uninc.GetEnvelope()))]:
   if env_d(b,pb)>0 or not g.Intersects(p):continue
   hit=g.Intersection(p)
   for ln in lines(hit):
    pts=[[round(x,7),round(y,7)] for x,y,*_ in ln.GetPoints()]
    if len(pts)<2:continue
    length=sum(dist(a,z) for a,z in zip(pts,pts[1:]))
    if length<20:continue
    raw_munis[ident].add(geo)
    i=max(range(len(pts)-1),key=lambda i:dist(pts[i],pts[i+1]));ref=[round((pts[i][j]+pts[i+1][j])/2,7) for j in (0,1)]
    groups[(geo,k)].append(dict(name=n,municipality=city,geoid=geo,county=c,linearId=rid,length=round(length,2),point=ref,geometry=pts))
 print('county',c,'groups',len(groups),flush=True)
aliases=set()
for e,ks in edges.items():
 if len(ks)>1:aliases.update(edges_ids[e])
# Require 750m conservative lower-bound separation (85km per angular
# degree; actual study-area minimum longitude scale is greater).
# If any same-stem feature not in this normalized municipality group
# lies closer, retain the hold rather than infer a separate street.
SEP=750; SCALE=85000.;holds=Counter();kept=[]
def geom_gap(ag,ab,bg,bb):
 lower=env_d(ab,bb)*SCALE
 return lower if lower>=SEP else ag.Distance(bg)*SCALE
for (geo,k),rr in sorted(groups.items()):
 ids={(r['county'],r['linearId']) for r in rr}
 if geo=='2938000':holds['existing_KCMO_municipality']+=1;continue
 if (geo,low(k)) in known_place:holds['existing_place_name_or_direction']+=1;continue
 if any(rid in known_ids for _,rid in ids):holds['established_source_id']+=1;continue
 if any(r in aliases for r in ids):holds['shared_named_edge']+=1;continue
 if any(len(raw_munis[id])>1 for id in ids):holds['municipal_continuation']+=1;continue
 own=[raw[id] for id in ids];sep=1e99;near=''
 for other in index[stem(k)]-ids:
  ok,og,ob=raw[other]
  for _,g,b in own:
   d=geom_gap(g,b,og,ob)
   if d<sep:sep=d;near=':'.join(other)
   if sep<SEP:break
  if sep<SEP:break
 if sep<SEP:holds['possible_connected_or_directional_alias']+=1;continue
 for refkey,p,pb in known_refs[stem(k)]:
  for _,g,b in own:
   d=geom_gap(g,b,p,pb)
   if d<sep:sep=d;near=refkey
   if sep<SEP:break
  if sep<SEP:break
 if sep<SEP:holds['existing_reference_nearby']+=1;continue
 best=max(rr,key=lambda r:r['length'])
 kept.append(dict(best,key=k,all_ids=sorted(ids),all_names=sorted({r['name'] for r in rr}),separation_lower_bound_m=round(sep,2) if sep<1e98 else None,closest_guard=near))
# Even physically separated direction variants within a jurisdiction may
# represent a single interrupted street. Hold all of these pending evidence.
direction_groups=Counter((r['geoid'],low(r['key'])) for r in kept)
deduped=[r for r in kept if direction_groups[(r['geoid'],low(r['key']))]==1]
holds['same_jurisdiction_direction_variant']+=len(kept)-len(deduped)
kept=deduped
print('total groups',len(groups),'new',len(kept),'holds',holds,flush=True)
print('municipalities',Counter(r['municipality'] for r in kept),flush=True)
out.write_text(json.dumps({'rows':kept,'holds':holds,'groups_total':len(groups),'separation_threshold_m':SEP},separators=(',',':'))+'\n')
