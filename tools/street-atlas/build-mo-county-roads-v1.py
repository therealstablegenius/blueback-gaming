#!/usr/bin/python3
"""Compile Missouri county TIGER2026 road shapes as offline reference only.
No addresses, personal data, routability, grades, direction or game activation."""
import csv,gzip,hashlib,json,math,sys,zipfile
from collections import Counter,defaultdict
from pathlib import Path
from osgeo import ogr,osr,gdal
src,boundary,prior_state,prior_corridor,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert sha(boundary)=='b527c9ba7aeb8f17ef118f026eae5e5a938aa1d00b873bc32342d0dce59321c0'
gdal.UseExceptions();osr.UseExceptions()
def ds(p):return ogr.Open('/vsizip/'+str(p.resolve()))
d=ds(boundary);counties={f['GEOID']:(f['NAMELSAD'],f.GetGeometryRef().Clone()) for f in d.GetLayer() if f['STATEFP']=='29'}
assert len(counties)==115
prior=json.loads((prior_corridor/'gate.json').read_text())
prior_shas={c['countyFips']:c['sourceSHA256'] for c in prior['chunks']}
prior_roadids={json.loads(l)['properties']['LINEARID'] for l in gzip.open(prior_state,'rt')}
assert len(prior_roadids)==5990
corridor_ids={f['properties']['LINEARID'] for c in prior['chunks'] for f in json.load(gzip.open(prior_corridor/c['file'],'rt'))['features']}
assert len(corridor_ids)==11213
nad=osr.SpatialReference();nad.ImportFromEPSG(4269);nad.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tx=osr.CoordinateTransformation(nad,wgs)
classes={**prior['roadClasses'],'S1820':'bike path or trail, access unverified'}
def parts(g):
 if not g or g.IsEmpty():return []
 if g.GetGeometryName()=='LINESTRING':
  pts=[list(p)[:2] for p in g.GetPoints()]
  return [pts] if len(set(map(tuple,pts)))>1 else []
 return [p for j in range(g.GetGeometryCount()) for p in parts(g.GetGeometryRef(j))] if g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION') else []
def km(coords):
 total=0
 for (a,b),(c,d) in zip(coords,coords[1:]):
  q,p=map(math.radians,(b,d));h=math.sin((p-q)/2)**2+math.cos(p)*math.cos(q)*math.sin(math.radians(c-a)/2)**2
  total+=2*6371.0088*math.asin(min(1,math.sqrt(h)))
 return total
membership=defaultdict(set);all_ids=set();stats={};held=[];byclass=Counter();excluded=Counter()
for fp in sorted(counties,key=lambda fp:(fp not in prior_shas,fp)):
 name,g=counties[fp];path=src/f'tl_2026_{fp}_roads.zip';source_hash=sha(path)
 if fp in prior_shas:assert source_hash==prior_shas[fp]
 with zipfile.ZipFile(path) as archive:assert archive.testzip() is None
 if not g.IsValid():g=g.MakeValid()
 prep=g.CreatePreparedGeometry();d=ds(path);layer=d.GetLayer()
 assert layer.GetSpatialRef().GetAuthorityCode(None)=='4269'
 ids=set();counts=Counter();local_excluded=Counter();out_file=out/f'{fp}.geojsonl.gz'
 with out_file.open('wb') as raw,gzip.GzipFile(filename='',fileobj=raw,mode='wb',mtime=0,compresslevel=5) as stream:
  for f in layer:
   oid=f['LINEARID'];assert oid and oid not in ids;ids.add(oid);all_ids.add(oid)
   cls=f['MTFCC']
   if cls not in classes:local_excluded[cls]+=1;excluded[cls]+=1;continue
   geom=f.GetGeometryRef()
   if prep.Contains(geom):clipped=geom.Clone()
   elif prep.Intersects(geom):clipped=geom.Intersection(g)
   else:held.append([fp,oid,'no county overlap']);continue
   clipped.Transform(tx);lines=parts(clipped);length=sum(km(p) for p in lines)
   if length<=0:held.append([fp,oid,'no positive line length']);continue
   assert all(math.isfinite(x) and math.isfinite(y) and -96<=x<=-88 and 35<=y<=41 for p in lines for x,y in p)
   membership[oid].add(fp);counts['associations']+=1;counts['line_parts']+=len(lines);counts['source_length_km']+=length;counts['in_prior_state_ids']+=oid in prior_roadids;counts['in_prior_corridor_ids']+=oid in corridor_ids;counts[cls]+=1;byclass[cls]+=1
   p={k:f[k] for k in ('LINEARID','FULLNAME','RTTYP','MTFCC')};p.update(county_fips=fp,source_release='2026-10-14',dataset=path.stem,length_km=round(length,6),reference_only=True,access_verified=False)
   stream.write((json.dumps({'type':'Feature','geometry':{'type':'MultiLineString','coordinates':lines},'properties':p},sort_keys=True,separators=(',',':'))+'\n').encode())
 assert len(ids)==layer.GetFeatureCount()
 stats[fp]={**counts,'county':name,'source_features':len(ids),'excluded_by_class':dict(local_excluded),'source_sha256':source_hash,'source_bytes':path.stat().st_size,'source_url':f'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/{path.name}','geometry_sha256':sha(out_file),'source_length_km':round(counts['source_length_km'],6),'runtimeMapped':0,'gameplayVerified':0}
 print(fp,name,len(ids),counts['associations'],flush=True)
with (out/'source-membership.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['LINEARID','county_overlap','in_prior_mo_state_highway','in_prior_i70_corridor','status']);w.writerows((i,'|'.join(sorted(membership[i])),i in prior_roadids,i in corridor_ids,'reference only' if membership[i] else 'excluded or held') for i in sorted(all_ids))
eligible={i for i,s in membership.items() if s}
gate={'version':1,'region':'Missouri county-equivalent road reference','source_date':'2026-10-14','retrieved':'2026-12-25','terms':'https://www.census.gov/topics/research/research-transparency-public-access/open-data.html','citation':'https://www.census.gov/about/policies/citation.html','classification':'https://www2.census.gov/geo/pdfs/reference/mtfccs2022.pdf','sourceCRS':'EPSG:4269','outputCRS':'EPSG:4326 longitude, latitude','boundary_url':'https://www2.census.gov/geo/tiger/TIGER2026/COUNTY/tl_2026_us_county.zip','boundary_sha256':sha(boundary),'prior_state_geometry_sha256':sha(prior_state),'prior_corridor_gate_sha256':sha(prior_corridor/'gate.json'),'county_count':len(stats),'unique_source_ids':len(all_ids),'unique_geometry_ids':len(eligible),'unique_additional_vs_prior_mo_state_and_corridor':len(eligible-prior_roadids-corridor_ids),'prior_mo_state_ids_present':len(eligible&prior_roadids),'prior_i70_corridor_ids_present':len(eligible&corridor_ids),'multi_county_ids':sum(len(s)>1 for s in membership.values()),'source_membership_sha256':sha(out/'source-membership.csv'),'held':held,'counties':stats,'included_classes':classes,'excluded_class_associations':dict(excluded),'mtfcc_associations':dict(byclass),'new_playable_identities':0,'runtime_mapped':0,'gameplay_verified':0,'limitations':'All 115 Missouri county-equivalent source archives processed; not a complete or access-verified road network. Explicit private service, parking and unsupported classes excluded; paths, alleys and trails still access unverified. Counts are source LINEARIDs, not unique street names, and lengths are summed source associations; no grade, direction, routing, spawn or runtime coverage established.'}
(out/'gate.json').write_text(json.dumps(gate,sort_keys=True,indent=2)+'\n')
print('total',gate['unique_source_ids'],len(eligible),gate['unique_additional_vs_prior_mo_state_and_corridor'],len(held),flush=True)
