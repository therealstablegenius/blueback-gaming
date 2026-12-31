#!/usr/bin/python3
"""Census public rail centerline reference at existing Missouri I-70 scope.
No active rail operations, sensitive infrastructure, route, grade or crossing claims."""
import collections,gzip,hashlib,importlib.util,json,sys,zipfile
from pathlib import Path
from osgeo import ogr,osr
spec=importlib.util.spec_from_file_location('corridor',Path(__file__).with_name('build-i70-corridor-pack.py'));c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
source,boundary,corridor,route,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def key(p):v=tuple(map(tuple,p));return min(v,v[::-1])
ogr.UseExceptions();osr.UseExceptions()
w,n,m=map(c.projection,(4326,4269,26915));w2m=osr.CoordinateTransformation(w,m);n2m=osr.CoordinateTransformation(n,m);m2w=osr.CoordinateTransformation(m,w);m2n=osr.CoordinateTransformation(m,n)
_,route_line,routehash=c.route_spine(route);gate=json.load((corridor/'gate.json').open());assert routehash==gate['routeSHA256'] and gate['bufferMetres']==1000
spine=c.transformed(route_line,w2m);scope=spine.Buffer(1000);fips=sorted(x['file'].split('.')[0] for x in gate['chunks'])
raw=source/'tl_2026_us_rails.zip'
with zipfile.ZipFile(raw) as z:assert z.testzip() is None
ds=c.open_archive(raw);layer=ds.GetLayer();assert layer.GetFeatureCount()==111781
national=set();classes=collections.Counter()
for f in layer:
 id=f['LINEARID'];assert id not in national and id;national.add(id);classes[f['MTFCC']]+=1
assert classes=={'R1011':111781}
layer.ResetReading();layer.SetSpatialFilter(c.transformed(scope,m2n))
dsb=c.open_archive(boundary);bounds={}
for f in dsb.GetLayer():
 if f['GEOID'] in fips:bounds[f['GEOID']]=c.transformed(f.GetGeometryRef(),n2m).Intersection(scope)
assert set(bounds)==set(fips)
results={fp:[] for fp in fips};seen=set();ids=set();names=set();L=0.;observed=0;held=[]
for f in layer:
 id=f['LINEARID'];name=(f['FULLNAME'] or '').strip();rawline=c.transformed(f.GetGeometryRef(),n2m);observed+=1
 clipped=rawline.Intersection(scope)
 if clipped.IsEmpty():continue
 for fp in fips:
  for p in c.parts(clipped.Intersection(bounds[fp])):
   if p.Length()<=0:continue
   xy=[[round(x,7),round(y,7)] for x,y in c.transformed(p,m2w).GetPoints()]
   if len(set(map(tuple,xy)))<2:held.append([fp,id,'degenerate rounding']);continue
   k=(id,key(xy))
   if k in seen:continue
   seen.add(k);ids.add(id);L+=p.Length()
   if name:names.add(name)
   results[fp].append({'type':'Feature','geometry':{'type':'LineString','coordinates':xy},'properties':{'LINEARID':id,'FULLNAME':name,'MTFCC':f['MTFCC'],'county_fips':fp,'length_m':round(p.Length(),3),'source_dataset':'tl_2026_us_rails','source_release':'2026-10-14','reference_only':True}})
chunks=[]
for fp,features in sorted(results.items()):
 p=out/f'{fp}.geojson.gz';features.sort(key=lambda x:(x['properties']['LINEARID'],x['geometry']['coordinates']))
 with p.open('wb') as f,gzip.GzipFile(fileobj=f,filename='',mode='wb',mtime=0) as g:g.write(json.dumps(dict(type='FeatureCollection',features=features),separators=(',',':')).encode())
 chunks.append(dict(county_fips=fp,file=p.name,line_parts=len(features),sha256=sha(p)))
g=dict(version=1,status='reference-only public rail centerlines',source='https://www2.census.gov/geo/tiger/TIGER2026/RAILS/tl_2026_us_rails.zip',source_date='2026-10-14',index_modified='2026-10-06 21:45',retrieved='2026-12-26',source_sha256=sha(raw),index_sha256=sha(source/'index.html'),source_bytes=raw.stat().st_size,terms='https://www.census.gov/topics/research/research-transparency-public-access/open-data.html',source_crs='EPSG:4269',clip_crs='EPSG:26915',output_crs='EPSG:4326 longitude,latitude',credit='U.S. Census Bureau',national_source_records=len(national),national_source_classes=dict(classes),national_reference_catalog_only=True,route_sha256=routehash,county_boundary_sha256=sha(boundary),buffer_m=1000,route_miles=[0,250.06],spatial_filter_features=observed,distinct_corridor_source_ids=len(ids),line_parts=len(seen),name_labels=len(names),source_association_length_km=round(L/1000,6),chunks=chunks,held=held,runtime_mapped=0,gameplay_verified=0,new_playable_identities=0,limitations='Published Census rail centerlines, not current rail conditions, train traffic, grades, crossing permissions, operations, detailed transportation infrastructure, or independent surveying. No route, safe spawn or street identity counted.')
(out/'gate.json').write_text(json.dumps(g,indent=2)+'\n');print({k:v for k,v in g.items() if k!='chunks'})
