#!/usr/bin/env python3
"""Missouri statewide named-road reference screen (NOT playable identity ledger).
Pinned county archives and exact Census place/county boundary spatial overlay.
Run from workspace: /usr/bin/python3 v91/mo/build-benchmark.py
"""
import csv,gzip,hashlib,json,math,re,sys,time,unicodedata
from pathlib import Path
from collections import defaultdict,Counter
from osgeo import ogr,osr,gdal
ogr.UseExceptions()
root=Path('v91/mo');raw=root/'raw';out=root/'reference';out.mkdir(exist_ok=True)
manifest=json.load(open('repo/docs/street-atlas/us-regions/mo-county-roads-v1-manifest.json'))
county_path=Path('batch/source/tl_2026_us_county.zip'); place_path=raw/'tl_2026_29_place.zip'
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(county_path)==manifest['boundary_sha256']
place_source=sha(place_path)
def layer(path):
 d=ogr.Open('/vsizip/'+str(path.resolve()));assert d
 l=d.GetLayer(0);assert l.GetSpatialRef().GetAuthorityCode(None)=='4269';return d,l
def parts(g):
 if not g or g.IsEmpty():return
 if g.GetGeometryName()=='LINESTRING':
  if g.GetPointCount()>1 and g.Length()>0:yield g
 elif g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION'):
  for n in range(g.GetGeometryCount()):yield from parts(g.GetGeometryRef(n))
def metres(g):
 m=0
 for p in parts(g):
  pts=p.GetPoints()
  for a,b in zip(pts,pts[1:]):
   dx=(b[0]-a[0])*111320*math.cos(math.radians((a[1]+b[1])/2));dy=(b[1]-a[1])*111132
   m+=math.hypot(dx,dy)
 return m
def sample(g):
 p=max(parts(g),key=lambda z:z.Length());q=p.Value(p.Length()/2)
 # NAD83->WGS84 through actual source transform in traditional GIS order.
 x,y=q.GetX(),q.GetY()
 return tuple(round(t,7) for t in transform.TransformPoint(x,y)[:2])
s=osr.SpatialReference();s.ImportFromEPSG(4269);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
t=osr.SpatialReference();t.ImportFromEPSG(4326);t.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
transform=osr.CoordinateTransformation(s,t)
county={}
d,l=layer(county_path);l.SetAttributeFilter("STATEFP='29'")
for f in l:
 g=f.GetGeometryRef().Clone();assert g.IsValid(),f['GEOID'];county[f['GEOID']]=(f['NAMELSAD'],g,g.CreatePreparedGeometry())
assert set(county)==set(manifest['counties'])
# Spatial index: grid of 0.05 degree; candidate polygons undergo exact GEOS tests.
places={};grid=defaultdict(set);step=.05
def cells(e):
 for x in range(math.floor(e[0]/step),math.floor(e[1]/step)+1):
  for y in range(math.floor(e[2]/step),math.floor(e[3]/step)+1):yield x,y
d,l=layer(place_path)
repaired=[]
for f in l:
 g=f.GetGeometryRef().Clone()
 if not g.IsValid():g=g.MakeValid();repaired.append(f['GEOID'])
 assert g.IsValid()
 k=f['GEOID'];places[k]=(f['NAMELSAD'],f['NAME'],f['CLASSFP'],g,g.CreatePreparedGeometry())
 for c in cells(g.GetEnvelope()):grid[c].add(k)
print('places',len(places),'polygon repairs',repaired,flush=True)
suffix={'st':'street','rd':'road','ave':'avenue','av':'avenue','blvd':'boulevard','dr':'drive','ln':'lane','ct':'court','pl':'place','pkwy':'parkway','ter':'terrace','trl':'trail','cir':'circle','hwy':'highway','way':'way','sq':'square','aly':'alley','rte':'route','cr':'county road','cres':'crescent','expy':'expressway','fwy':'freeway','xing':'crossing'}
directions={'n':'north','s':'south','e':'east','w':'west','ne':'northeast','nw':'northwest','se':'southeast','sw':'southwest'}
def normalize(name):
 a=re.sub(r'[^\w\s]',' ',unicodedata.normalize('NFKC',name).casefold()).split()
 if not a:return ''
 if a[0] in directions:a[0]=directions[a[0]]
 if a[-1] in directions:a[-1]=directions[a[-1]];i=-2
 else:i=-1
 if len(a)>=abs(i):a[i]=suffix.get(a[i],a[i])
 return ' '.join(a)
def route(n):
 patterns=[('interstate',r'(?:i|interstate)(?: (?:highway|route))? (\d{1,3})(?: highway)?'),('us',r'(?:u s|us)(?: (?:highway|route))? (\d{1,3})(?: highway)?'),('mo',r'(?:m|mo|missouri|state)(?: (?:highway|route|road))? (\d{1,3})(?: highway)?')]
 for prefix,p in patterns:
  m=re.fullmatch(p,n)
  if m:return prefix+' '+str(int(m[1]))
 return None
# Conservative named motor-road / named alley screen. Ramp-like names held even if source class says local; all names and access unverified.
classes={'S1100','S1200','S1400','S1730'};allclasses=set(manifest['included_classes'])
held=Counter();percounty={};raw_ids=set();eligible_ids=set();named_ids=set();has_group=set();aliases=defaultdict(set)
groups={};parent={};by_id={}
def find(k):
 while parent[k]!=k:parent[k]=parent[parent[k]];k=parent[k]
 return k
def union(a,b):
 a,b=find(a),find(b)
 if a!=b:parent[max(a,b)]=min(a,b)
def assoc(name,norm,id,geoid,display,county_id,kind,g,src,wr):
 key=(norm, 'route:'+route(norm) if route(norm) else kind+':'+geoid)
 # route aliases use a normalized route reference; no automatic merge of state letter routes or business/spur variants.
 if route(norm):key=(route(norm),'route:'+route(norm))
 if key not in groups:groups[key]={'names':set(),'ids':set(),'scopes':set(),'counties':set(),'classes':set(),'row_count':0,'reference':None};parent[key]=key
 # A shared exact source LINEARID with matching normalized name links the same source road across jurisdictions.
 k=(key[0],id)
 if k in by_id:union(key,by_id[k])
 else:by_id[k]=key
 rec=groups[key];rec['names'].add(name);rec['ids'].add(id);rec['scopes'].add((kind,geoid,display));rec['counties'].add(county_id);rec['classes'].add(src);rec['row_count']+=1
 lon,lat=sample(g);rec['reference']=rec['reference'] or [lon,lat]
 wr.writerow([key[0],key[1],kind,geoid,display,county_id,id,name,src,lon,lat,round(metres(g),3)])
 has_group.add(id)
rows=0;accepted=0
with gzip.open(out/'associations.csv.gz','wt',newline='') as fh:
 wr=csv.writer(fh);wr.writerow(['normalized_name_or_route','scope_key','scope_type','scope_geoid','scope_name','county_fips','linearid','source_name','mtfcc','wgs84_lon','wgs84_lat','approx_clipped_length_m'])
 for k,c in sorted(manifest['counties'].items()):
  p=raw/c['source_url'].split('/')[-1]
  if not p.exists() or sha(p)!=c['source_sha256']:held['county_missing_or_checksum']+=1;continue
  nom,cg,cp=county[k];d,l=layer(p)
  cn=Counter();ids=set();eligible=set();count=l.GetFeatureCount()
  for f in l:
   rows+=1;id=f['LINEARID'];name=(f['FULLNAME'] or '').strip();cl=f['MTFCC']
   assert id;ids.add(id);raw_ids.add(id);cn['raw']+=1
   if cl not in allclasses:continue
   eligible.add(id);eligible_ids.add(id);cn['eligible_assocs']+=1
   if cl not in classes:held['non_named_motor_class']+=1;continue
   norm=normalize(name)
   if not norm or norm in ('unnamed','unknown','road','street','alley') or re.search(r'\b(rmp|ramp|connector|access road)\b',norm):
    held['blank_generic_or_ramp_name']+=1;continue
   named_ids.add(id)
   g=f.GetGeometryRef()
   if not g or not g.IsValid() or not cp.Intersects(g):held['invalid_or_outside_county']+=1;continue
   if cp.Contains(g):cgline=g.Clone()
   else:cgline=cg.Intersection(g)
   if metres(cgline)<1:held['county_overlap_under_1m']+=1;continue
   rem=cgline.Clone()
   candidates=set().union(*(grid.get(cel,set()) for cel in cells(cgline.GetEnvelope())))
   for place in sorted(candidates):
    disp,_,pf,pg,pp=places[place]
    if not pp.Intersects(cgline):continue
    if pp.Contains(cgline):part=cgline
    else:part=pg.Intersection(cgline)
    if metres(part)<1:continue
    # Incorporated places and CDPs kept explicitly separate.
    kind='incorporated_place' if pf.startswith('C') else 'census_designated_place'
    assoc(name,norm,id,place,disp,k,kind,part,cl,wr);cn['place_assocs']+=1;accepted+=1
    if not rem.IsEmpty() and pp.Intersects(rem):
     rem=ogr.Geometry(ogr.wkbLineString) if pp.Contains(rem) else rem.Difference(pg)
   if metres(rem)>=1:
    assoc(name,norm,id,k,nom,k,'outside_census_place',rem,cl,wr);cn['county_assocs']+=1;accepted+=1
  assert cn['raw']==count==c['source_features'],(k,cn,count,c['source_features'])
  assert cn['eligible_assocs']==c['associations'],(k,cn,c['associations'])
  percounty[k]={**cn,'raw_distinct_ids':len(ids),'eligible_distinct_ids':len(eligible),'source_sha256':c['source_sha256'],'county':nom}
  print(k,dict(cn),flush=True)
# Resolve exact shared source IDs. Output distinct groups with inventory evidence, not verified road identities.
agg={}
for key,r in groups.items():
 rootkey=find(key)
 a=agg.setdefault(rootkey,{'names':set(),'ids':set(),'scopes':set(),'counties':set(),'classes':set(),'scope_keys':[],'row_count':0,'reference':r['reference']})
 for field in ['names','ids','scopes','counties','classes']:a[field].update(r[field])
 a['scope_keys'].append(key[1]);a['row_count']+=r['row_count']
with gzip.open(out/'candidate-groups.jsonl.gz','wt') as f:
 for key,r in sorted(agg.items()):
  scopes=sorted(r['scopes']);ks=sorted(set(r['scope_keys']))
  candidate_id='mo-ref-'+hashlib.sha256(json.dumps([key[0],ks],separators=(',',':')).encode()).hexdigest()[:24]
  obj=dict(candidate_id=candidate_id,normalized_name_or_route=key[0],scope_keys=ks,names=sorted(r['names']),source_linearids=sorted(r['ids']),scopes=scopes,counties=sorted(r['counties']),mtfcc=sorted(r['classes']),reference_wgs84=r['reference'],association_rows=r['row_count'],source_date=manifest['source_date'],runtime_mapped=False,gameplay_verified=False,eligible_playable_identity=False)
  f.write(json.dumps(obj,separators=(',',':'))+'\n')
result={'source':'Census TIGER/Line 2026','source_date':manifest['source_date'],'county_boundary_sha256':sha(county_path),'place_boundary_sha256':place_source,'sourceCRS':'EPSG:4269','referenceCRS':'EPSG:4326','place_features':len(places),'place_geometry_repaired':repaired,'county_archives_processed':len(percounty),'expected_county_archives':115,'raw_feature_associations':rows,'raw_distinct_source_ids':len(raw_ids),'eligible_geometry_distinct_source_ids':len(eligible_ids),'screened_named_source_ids':len(named_ids),'source_ids_with_named_spatial_association':len(has_group),'named_spatial_associations':accepted,'normalized_jurisdiction_groups_pre_shared_source_union':len(groups),'screened_candidate_groups_after_shared_source_union':len(agg),'held':dict(held),'runtime_additions':0,'gameplay_verified_additions':0,'playable_identity_additions':0,'per_county':percounty,'limitations':'Conservative normalized name+jurisdiction groups merged only on same exact LINEARID/name or explicit numeric I/US/MO route aliases; same-name disconnected streets may be collapsed; aliases or nonidentical source IDs across jurisdictions may remain duplicated; no route, access, lane, grade, or playable boundary validation. CDP not municipality. Approximate lengths are per association, not unique statewide lengths.'}
result['output_sha256']={x.name:sha(x) for x in (out/'candidate-groups.jsonl.gz',out/'associations.csv.gz')}
(out/'manifest.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k!='per_county'},indent=2),flush=True)
