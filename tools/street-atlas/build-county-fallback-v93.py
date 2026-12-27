#!/usr/bin/python3
"""Compile bounded incremental Texas TIGER2025 road shapes as offline reference only.
No addresses, personal data, routability, grades, direction or game activation."""
import csv,gzip,hashlib,json,math,re,sys,zipfile
from collections import Counter,defaultdict
from io import TextIOWrapper
from pathlib import Path
from osgeo import ogr,osr,gdal
src,boundary,prior_corridor,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert sha(boundary)=='9c6e9d9076abce2670d1de255de3710c35ecca00a7005d88e012dec52d95f763'
gdal.UseExceptions();osr.UseExceptions()
def ds(p):return ogr.Open('/vsizip/'+str(p.resolve()))
requested={n[8:13] for n in (src/"files.txt").read_text().splitlines()}
assert requested and all(len(fp)==5 and fp[:2] in ('06','13','32','37','40','48','51') for fp in requested)
d=ds(boundary);counties={f['GEOID']:(f['NAMELSAD'],f.GetGeometryRef().Clone()) for f in d.GetLayer() if f['GEOID'] in requested}
assert set(counties)==requested
missing={fp for fp in counties if not (src/f'tl_2025_{fp}_roads.zip').is_file()}
counties={fp:v for fp,v in counties.items() if fp not in missing}
assert counties
prior=json.loads((prior_corridor/'gate.json').read_text())
# Bound memory: intersect all previous membership streams with current source IDs.
# V83: prior nationwide union is deliberately held until all membership
# streams can be replayed; do not infer cross-pack deduplication.
prior_ids=set()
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
index_dates=dict(re.findall(r'href="(tl_2025_\d{5}_roads\.zip)"[^>]*>[^<]+</a></td><td align="right">(\d{4}-\d{2}-\d{2} \d{2}:\d{2})', (src/"index.html").read_text()))
membership=defaultdict(set);all_ids=set();stats={};held=[];byclass=Counter();excluded=Counter()
for fp in sorted(counties):
 name,g=counties[fp];path=src/f'tl_2025_{fp}_roads.zip';source_hash=sha(path)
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
   region_ok={'06':lambda x,y:32<=y<=43 and -125<=x<=-113,'13':lambda x,y:30<=y<=36 and -86<=x<=-80,'32':lambda x,y:35<=y<=43 and -121<=x<=-113,'40':lambda x,y:33<=y<=38 and -104<=x<=-94,'37':lambda x,y:33<=y<=38 and -85<=x<=-75,'48':lambda x,y:25<=y<=37 and -107<=x<=-92,'51':lambda x,y:36<=y<=40 and -84<=x<=-74}
   if not all(region_ok[fp[:2]](x,y) for p in lines for x,y in p):
    held.append([fp,oid,'outside coarse jurisdiction envelope']);continue
   membership[oid].add(fp);counts['associations']+=1;counts['line_parts']+=len(lines);counts['source_length_km']+=length;counts[cls]+=1;byclass[cls]+=1
   p={k:f[k] for k in ('LINEARID','FULLNAME','RTTYP','MTFCC')};p.update(county_fips=fp,source_release='2025-09-22',source_archive_index_modified=index_dates[path.name],dataset=path.stem,length_km=round(length,6),reference_only=True,access_verified=False)
   stream.write((json.dumps({'type':'Feature','geometry':{'type':'MultiLineString','coordinates':lines},'properties':p},sort_keys=True,separators=(',',':'))+'\n').encode())
 assert len(ids)==layer.GetFeatureCount()
 stats[fp]={**counts,'county':name,'source_features':len(ids),'excluded_by_class':dict(local_excluded),'source_sha256':source_hash,'source_bytes':path.stat().st_size,'source_archive_index_modified':index_dates[path.name],'source_url':f'https://www2.census.gov/geo/tiger/TIGER2025/ROADS/{path.name}','geometry_sha256':sha(out_file),'source_length_km':round(counts['source_length_km'],6),'runtimeMapped':0,'gameplayVerified':0}
 print(fp,name,len(ids),counts['associations'],flush=True)
with (out/'source-membership.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['LINEARID','county_overlap','status']);w.writerows((i,'|'.join(sorted(membership[i])),'reference only' if membership[i] else 'excluded or held') for i in sorted(all_ids))
eligible={i for i,s in membership.items() if s}
state_ids={fp:len({i for i,fs in membership.items() if any(f.startswith(fp) for f in fs)}) for fp in sorted({f[:2] for f in counties})}
gate={'version':93,'region':'2025 fallback only: Washington GA, Douglas NV, Jefferson OK','source_date':'2025-09-22','archive_index_sha256':sha(src/'index.html'),'archive_index_url':'https://www2.census.gov/geo/tiger/TIGER2025/ROADS/','retrieved':'2026-12-27','terms':'https://www.census.gov/topics/research/research-transparency-public-access/open-data.html','citation':'https://www.census.gov/about/policies/citation.html','classification':'https://www2.census.gov/geo/pdfs/reference/mtfccs2022.pdf','sourceCRS':'EPSG:4269','outputCRS':'EPSG:4326 longitude, latitude','boundary_url':'https://www2.census.gov/geo/tiger/TIGER2025/COUNTY/tl_2025_us_county.zip','boundary_sha256':sha(boundary),'prior_confirmed_national_count':11911234,'national_union_status':'held pending exact cross-package membership intersection','county_count':len(stats),'requested_county_count':len(requested),'requested_county_FIPS':sorted(requested),'requested_missing_counties':sorted(missing),'unique_source_ids':len(all_ids),'unique_geometry_ids':len(eligible),'per_state_batch_unique_ids':state_ids,'multi_county_ids':sum(len(s)>1 for s in membership.values()),'source_membership_sha256':sha(out/'source-membership.csv'),'held':held,'counties':stats,'included_classes':classes,'excluded_class_associations':dict(excluded),'mtfcc_associations':dict(byclass),'new_playable_identities':0,'runtime_mapped':0,'gameplay_verified':0,'source_date_qualification':'2025-09-22 is archive index modified date; fallback vintage not 2026.', 'limits_vintage':'No mixed-vintage ID union claimed; 2026 gaps remain.', 'limitations':'Batch-level deduplicated Census source IDs, not street names. Exact cross-batch union not yet verified; previous national count unchanged. No grade, access, routing or gameplay certification.'}
(out/'gate.json').write_text(json.dumps(gate,sort_keys=True,indent=2)+'\n')
print('total',len(all_ids),len(eligible),len(held),flush=True)
