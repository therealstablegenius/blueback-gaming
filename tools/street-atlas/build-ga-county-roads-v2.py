#!/usr/bin/python3
"""Compile incremental remaining Georgia county TIGER2026 road shapes as offline reference only.
No addresses, personal data, routability, grades, direction or game activation."""
import csv,gzip,hashlib,json,math,re,sys,zipfile
from collections import Counter,defaultdict
from io import TextIOWrapper
from pathlib import Path
from osgeo import ogr,osr,gdal
src,boundary,prior_archives,prior_corridor,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert sha(boundary)=='b527c9ba7aeb8f17ef118f026eae5e5a938aa1d00b873bc32342d0dce59321c0'
gdal.UseExceptions();osr.UseExceptions()
def ds(p):return ogr.Open('/vsizip/'+str(p.resolve()))
d=ds(boundary);counties={f['GEOID']:(f['NAMELSAD'],f.GetGeometryRef().Clone()) for f in d.GetLayer() if f['STATEFP'] in ('13',)}
assert len(counties)==159
missing={fp for fp in counties if not (src/f'tl_2026_{fp}_roads.zip').is_file()}
requested={n[8:13] for n in (src/"files.txt").read_text().splitlines()}
assert requested<=set(counties) and requested
assert (set(counties)-missing)<=requested
assert len(missing)<159,missing
counties={fp:v for fp,v in counties.items() if fp not in missing}
prior=json.loads((prior_corridor/'gate.json').read_text())
# Bound memory: intersect all previous membership streams with current source IDs.
target_ids=set()
for fp in counties:
 d0=ds(src/f'tl_2026_{fp}_roads.zip');l0=d0.GetLayer()
 for f in l0:target_ids.add(f['LINEARID'])
 d0=None
prior_ids=set();prior_hashes={};extra_only=set();prior_ga=set()
previous_pack=prior_archives/'Blueback-Georgia-County-Road-Reference-v1.zip'
assert sha(previous_pack)=='db393913cd5cf43c6df78ba57edc3a508f60373ef4ab8d7790f39a47af046ddb'
with zipfile.ZipFile(previous_pack) as z:
 previous_gate=json.loads(z.read('data/gate.json'))
assert previous_gate['cumulative_county_geometry_ids']==11218225
previous_hashes=previous_gate['prior_reference_package_sha256'];assert set(previous_gate['counties']).isdisjoint(requested) and requested==set(previous_gate['missing_counties'])

county_names=('Missouri','Kansas-Illinois','Indiana-Ohio','I70-Remaining-States','Iowa-Nebraska','Arkansas-Oklahoma','Kentucky-Tennessee','Alabama-Mississippi','Wisconsin-Minnesota','Michigan-North-Dakota','Northeast-Six-State','Atlantic-Five-Jurisdiction','Florida-South-Carolina','Arizona-Nevada-New-Mexico-South-Dakota','Alaska-Hawaii-Wyoming','Idaho-Montana','Louisiana-Washington','Oregon','Georgia')
for region in county_names:
 file=prior_archives/f'Blueback-{region}-County-Road-Reference-v1.zip'
 with zipfile.ZipFile(file) as z:
  names=[n for n in z.namelist() if n.endswith('source-membership.csv')];assert len(names)==1
  with z.open(names[0]) as raw,TextIOWrapper(raw,encoding='utf-8') as f:
   for r in csv.DictReader(f):
    if r['status'].startswith('reference') and r['LINEARID'] in target_ids:
     prior_ids.add(r['LINEARID'])
     if region=='Georgia':prior_ga.add(r['LINEARID'])
 prior_hashes[file.name]=sha(file)
 if file.name in previous_hashes:assert prior_hashes[file.name]==previous_hashes[file.name]
prior_county_count=previous_gate['cumulative_county_geometry_ids'];prior_county_overlap=len(prior_ids)
for name,key in (('US-Primary-Secondary-Highways-v3','LINEARID'),('I70-Ten-State-Highway-Reference-v2','LINEARID'),('US-Primary-Roads-State-Reference-v1','linearid')):
 file=prior_archives/f'Blueback-{name}.zip'
 with zipfile.ZipFile(file) as z:
  names=[n for n in z.namelist() if n.endswith('membership.csv')];assert len(names)==1
  with z.open(names[0]) as raw,TextIOWrapper(raw,encoding='utf-8') as f:
   for r in csv.DictReader(f):
    if r['status'].startswith('reference') and r[key] in target_ids and r[key] not in prior_ids:extra_only.add(r[key])
 prior_hashes[file.name]=sha(file)
corridor_ids={f['properties']['LINEARID'] for c in prior['chunks'] for f in json.load(gzip.open(prior_corridor/c['file'],'rt'))['features']}
extra_only.update((corridor_ids & target_ids)-prior_ids);prior_ids.update(extra_only)
print('verified prior county total',prior_county_count,'target overlap county',prior_county_overlap,'all target reference intersections',len(prior_ids),'current source IDs',len(target_ids),flush=True)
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
index_dates=dict(re.findall(r'href="(tl_2026_\d{5}_roads\.zip)"[^>]*>[^<]+</a></td><td align="right">(\d{4}-\d{2}-\d{2} \d{2}:\d{2})', (src/"index.html").read_text()))
membership=defaultdict(set);all_ids=set();stats={};held=[];byclass=Counter();excluded=Counter()
for fp in sorted(counties):
 name,g=counties[fp];path=src/f'tl_2026_{fp}_roads.zip';source_hash=sha(path)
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
   # Validate WGS84 finite coordinates and jurisdiction envelopes.
   if not all(math.isfinite(x) and math.isfinite(y) and -180<=x<=180 and -90<=y<=90 for p in lines for x,y in p):
    held.append([fp,oid,'invalid WGS84 coordinate']);continue
   if any(abs(a[0]-b[0])>180 for p in lines for a,b in zip(p,p[1:])):
    held.append([fp,oid,'antimeridian crossing requires explicit geometry split']);continue
   region_ok={'13':lambda x,y:30<=y<=36 and -86<=x<=-80}
   if not all(region_ok[fp[:2]](x,y) for p in lines for x,y in p):
    held.append([fp,oid,'outside coarse jurisdiction envelope']);continue
   membership[oid].add(fp);counts['associations']+=1;counts['line_parts']+=len(lines);counts['source_length_km']+=length;counts['in_prior_reference_ids']+=oid in prior_ids;counts[cls]+=1;byclass[cls]+=1
   p={k:f[k] for k in ('LINEARID','FULLNAME','RTTYP','MTFCC')};p.update(county_fips=fp,source_release='2026-10-14',source_archive_index_modified=index_dates[path.name],dataset=path.stem,length_km=round(length,6),reference_only=True,access_verified=False)
   stream.write((json.dumps({'type':'Feature','geometry':{'type':'MultiLineString','coordinates':lines},'properties':p},sort_keys=True,separators=(',',':'))+'\n').encode())
 assert len(ids)==layer.GetFeatureCount()
 stats[fp]={**counts,'county':name,'source_features':len(ids),'excluded_by_class':dict(local_excluded),'source_sha256':source_hash,'source_bytes':path.stat().st_size,'source_archive_index_modified':index_dates[path.name],'source_url':f'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/{path.name}','geometry_sha256':sha(out_file),'source_length_km':round(counts['source_length_km'],6),'runtimeMapped':0,'gameplayVerified':0}
 print(fp,name,len(ids),counts['associations'],flush=True)
with (out/'source-membership.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['LINEARID','county_overlap','in_prior_reference','status']);w.writerows((i,'|'.join(sorted(membership[i])),i in prior_ids,'reference only' if membership[i] else 'excluded or held') for i in sorted(all_ids))
eligible={i for i,s in membership.items() if s}
gate={'version':2,'region':'Georgia remaining county road reference','source_date':'2026-10-14','archive_index_sha256':sha(src/'index.html'),'archive_index_url':'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/','retrieved':'2026-12-26','terms':'https://www.census.gov/topics/research/research-transparency-public-access/open-data.html','citation':'https://www.census.gov/about/policies/citation.html','classification':'https://www2.census.gov/geo/pdfs/reference/mtfccs2022.pdf','sourceCRS':'EPSG:4269','outputCRS':'EPSG:4326 longitude, latitude','boundary_url':'https://www2.census.gov/geo/tiger/TIGER2026/COUNTY/tl_2026_us_county.zip','boundary_sha256':sha(boundary),'prior_reference_package_sha256':prior_hashes,'prior_unique_county_geometry_ids':prior_county_count,'prior_count_method':'Verified prior cumulative total, exact streamed membership intersection with current source IDs; no full-union set needed','prior_target_county_overlap':prior_county_overlap,'prior_ga_target_overlap':len(eligible&prior_ga),'cumulative_ga_unique_geometry_ids':previous_gate['unique_geometry_ids']+len(eligible-prior_ga),'cumulative_ga_county_archives':previous_gate['county_count']+len(stats),'prior_ga_county_FIPS':sorted(previous_gate['counties']),'state_remaining_missing_counties':sorted(missing-set(previous_gate['counties'])),'cumulative_county_geometry_ids':prior_county_count+len(eligible-prior_ids)+len(eligible&extra_only),'prior_corridor_gate_sha256':sha(prior_corridor/'gate.json'),'county_count':len(stats),'expected_county_count':159,'requested_county_count':len(requested),'requested_county_FIPS':sorted(requested),'requested_missing_counties':sorted(requested&missing),'not_requested_counties':sorted(missing-requested),'missing_counties':sorted(missing),'unique_source_ids':len(all_ids),'unique_geometry_ids':len(eligible),'unique_additional_vs_prior_reference':len(eligible-prior_ids),'prior_reference_ids_present':len(eligible&prior_ids),'multi_county_ids':sum(len(s)>1 for s in membership.values()),'source_membership_sha256':sha(out/'source-membership.csv'),'held':held,'counties':stats,'included_classes':classes,'excluded_class_associations':dict(excluded),'mtfcc_associations':dict(byclass),'new_playable_identities':0,'runtime_mapped':0,'gameplay_verified':0,'limitations':'Only successfully retrieved county source archives are processed. Missing counties are recorded explicitly; not a complete or access-verified road network. Explicit private service, parking and unsupported classes excluded; paths, alleys and trails still access unverified. Counts are source LINEARIDs, not unique street names, and lengths are summed source associations; no grade, direction, routing, spawn or runtime coverage established.'}
(out/'gate.json').write_text(json.dumps(gate,sort_keys=True,indent=2)+'\n')
print('total',gate['unique_source_ids'],len(eligible),gate['unique_additional_vs_prior_reference'],len(held),flush=True)
