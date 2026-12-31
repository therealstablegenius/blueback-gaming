#!/usr/bin/python3
"""Compile pinned TIGER/Line 2026 primary/secondary road archives for the 50 states and Washington, DC.
Separate reference geometry only: no gameplay, grade, directions or lane inference."""
import csv,gzip,hashlib,json,math,sys
from pathlib import Path
from collections import Counter,defaultdict
from osgeo import ogr,osr,gdal
source,boundary,national,out,prior_path=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(boundary)=='2e17ea40dff3e00163eec87a26efa0b0ff7e8fe364a191bf1a7754dcb49ea326'
assert sha(national)=='ed7c8e47344d45ecf73694e92d5d105fe6955983733e3a57317c318f80a159ef'
gdal.UseExceptions();osr.UseExceptions()
def ds(p): return ogr.Open('/vsizip/'+str(p.resolve()))
states=ds(boundary); nroads=ds(national); national_ids={f['LINEARID'] for f in nroads.GetLayer()}
wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
nad=osr.SpatialReference();nad.ImportFromEPSG(4269);nad.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tx=osr.CoordinateTransformation(nad,wgs)
jurisdictions={f['STATEFP']:f['STUSPS'] for f in states.GetLayer() if f['STUSPS'] not in ('AS','GU','MP','PR','VI')}
assert len(jurisdictions)==51 and jurisdictions['11']=='DC'
states.GetLayer().ResetReading()
prior=json.loads(prior_path.read_text())
shape={f['STATEFP']:f.GetGeometryRef().Clone() for f in states.GetLayer() if f['STATEFP'] in jurisdictions}
def parts(g):
 if g is None or g.IsEmpty():return []
 if g.GetGeometryName()=='LINESTRING':
  pts=[list(p)[:2] for p in g.GetPoints()]
  return [pts] if len(set(map(tuple,pts)))>1 else []
 if g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION'):
  return [p for j in range(g.GetGeometryCount()) for p in parts(g.GetGeometryRef(j))]
 return []
def km(coords):
 length=0
 for (a,b),(c,d) in zip(coords,coords[1:]):
  q,p=math.radians(b),math.radians(d);h=math.sin((p-q)/2)**2+math.cos(p)*math.cos(q)*math.sin(math.radians(c-a)/2)**2
  length+=2*6371.0088*math.asin(min(1,math.sqrt(h)))
 return length
membership=defaultdict(set);all_src=set();stats={};held=[];by_mtfcc=Counter()
for fp,st in jurisdictions.items():
 path=source/f'tl_2026_{fp}_prisecroads.zip';
 if st in prior['states']:assert sha(path)==prior['states'][st]['source_sha256']
 d=ds(path);layer=d.GetLayer();assert layer.GetSpatialRef().GetAuthorityCode(None)=='4269'
 g=shape[fp]
 if not g.IsValid():g=g.MakeValid()
 prep=g.CreatePreparedGeometry()
 archive_ids=set();counts=Counter();out_file=out/f'{st}.geojsonl.gz'
 with out_file.open('wb') as raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0,compresslevel=6) as stream:
  for f in layer:
   oid=f['LINEARID'];assert oid and oid not in archive_ids;archive_ids.add(oid);all_src.add(oid)
   geom=f.GetGeometryRef()
   if prep.Contains(geom):clipped=geom.Clone()
   elif prep.Intersects(geom):clipped=geom.Intersection(g)
   else:held.append([st,oid,'no positive state overlap']);continue
   clipped.Transform(tx);lines=parts(clipped);length=sum(km(p) for p in lines)
   if length<=0:held.append([st,oid,'no positive line length']);continue
   assert all(math.isfinite(x) and math.isfinite(y) and -180<=x<=180 and -90<=y<=90 for p in lines for x,y in p)
   membership[oid].add(st);counts['associations']+=1; counts['line_parts']+=len(lines);counts['source_length_km']+=length; counts['already_in_primary_archive']+=oid in national_ids
   counts['additional_vs_primary_ids']+=oid not in national_ids; counts[f['MTFCC']]+=1;by_mtfcc[f['MTFCC']]+=1
   p={k:f[k] for k in ('LINEARID','FULLNAME','RTTYP','MTFCC')};p.update(state=st,state_fips=fp,source_release='2026-10-14',dataset=f'tl_2026_{fp}_prisecroads',length_km=round(length,6),reference_only=True)
   stream.write((json.dumps({'type':'Feature','geometry':{'type':'MultiLineString','coordinates':lines},'properties':p},sort_keys=True,separators=(',',':'))+'\n').encode())
 assert len(archive_ids)==layer.GetFeatureCount()
 stats[st]={**counts,'source_features':len(archive_ids),'source_sha256':sha(path),'source_bytes':path.stat().st_size,'source_url':f'https://www2.census.gov/geo/tiger/TIGER2026/PRISECROADS/{path.name}','geometry_sha256':sha(out_file),'source_length_km':round(counts['source_length_km'],3),'runtimeMapped':0,'gameplayVerified':0}
 print(st,stats[st]['source_features'],counts['associations'],counts['additional_vs_primary_ids'],flush=True)
with (out/'source-membership.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['LINEARID','state_overlap','in_national_primary_archive','status']);w.writerows((i,'|'.join(sorted(membership[i])),i in national_ids,'reference only' if membership[i] else 'hold') for i in sorted(all_src))
gate={'version':3,'source_date':'2026-10-14','retrieved':'2026-12-25','terms':'https://www.census.gov/about/policies/open-gov/open-data.html','sourceCRS':'EPSG:4269','outputCRS':'EPSG:4326 longitude, latitude','boundary_sha256':sha(boundary),'national_primary_sha256':sha(national),'unique_source_ids':len(all_src),'unique_geometry_ids':sum(bool(s) for s in membership.values()),'unique_additional_vs_primary_ids':sum(bool(s) and i not in national_ids for i,s in membership.items()),'multi_state_ids':sum(len(s)>1 for s in membership.values()),'source_membership_sha256':sha(out/'source-membership.csv'),'held':held,'states':stats,'mtfcc_associations':by_mtfcc,'new_playable_identities':0,'runtime_mapped':0,'gameplay_verified':0,'limitations':'State-specific primary and secondary roads clipped to official Census state boundaries. Source identity counts are not distinct named streets; parallel carriageways and aliases may overlap. No grade, width, direction, routing, completeness, game activation, or spawn proof.'}
(out/'gate.json').write_text(json.dumps(gate,sort_keys=True,indent=2)+'\n')
print('total',gate['unique_source_ids'],gate['unique_geometry_ids'],gate['unique_additional_vs_primary_ids'],len(held),flush=True)
