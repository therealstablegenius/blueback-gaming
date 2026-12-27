#!/usr/bin/python3
"""Independent source-association replay: validate every reference point and group linkage."""
import csv,gzip,json,hashlib,collections,math
from pathlib import Path
from osgeo import ogr,osr
ogr.UseExceptions()
r=Path('v91/mo'); m=json.load(open(r/'reference/manifest.json'))
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def layer(p):
 d=ogr.Open('/vsizip/'+str(p.resolve()));assert d;return d,d.GetLayer(0)
def point(lon,lat):
 p=ogr.Geometry(ogr.wkbPoint);p.AddPoint_2D(lon,lat);return p
s=osr.SpatialReference();s.ImportFromEPSG(4326);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
t=osr.SpatialReference();t.ImportFromEPSG(4269);t.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tr=osr.CoordinateTransformation(s,t)
county_path=Path('batch/source/tl_2026_us_county.zip')
assert sha(county_path)==m['county_boundary_sha256']
p=r/'raw/tl_2026_29_place.zip';assert sha(p)==m['place_boundary_sha256']
d,l=layer(county_path);l.SetAttributeFilter("STATEFP='29'"); counties={f['GEOID']:f.GetGeometryRef().Clone() for f in l}
d,l=layer(p);places={f['GEOID']:f.GetGeometryRef().Clone() for f in l}
assert len(counties)==115 and len(places)==1081
bycounty=collections.defaultdict(list)
with gzip.open(r/'reference/associations.csv.gz','rt') as f:
 for a in csv.DictReader(f):bycounty[a['county_fips']].append(a)
group_keys=collections.defaultdict(set);group_rowcounts=collections.Counter()
groups=0;idset=set();linked=set()
with gzip.open(r/'reference/candidate-groups.jsonl.gz','rt') as f:
 for ln in f:
  g=json.loads(ln);groups+=1;assert g['candidate_id'] not in idset; idset.add(g['candidate_id'])
  assert not g['eligible_playable_identity'] and not g['runtime_mapped'] and not g['gameplay_verified']
  for scope in g['scope_keys']:
   group_keys[(g['normalized_name_or_route'],scope)].add(g['candidate_id'])
  for i in g['source_linearids']:
   linked.add((g['normalized_name_or_route'],i,g['candidate_id']))
  group_rowcounts[g['candidate_id']]=g['association_rows']
count=0;maxdist=0;maxcounty=0;maxplace=0;observed=collections.Counter();i70=collections.defaultdict(set)
with gzip.open('v90/i70/source-parts.jsonl.gz','rt') as f:
 for ln in f:
  a=json.loads(ln);i70[a[0]].add(a[2])
corridor_sources=set();corridor_groups=set()
for k,rows in sorted(bycounty.items()):
 path=r/'raw'/('tl_2026_'+k+'_roads.zip')
 assert sha(path)==m['per_county'][k]['source_sha256']
 d,l=layer(path)
 geom=collections.defaultdict(list)
 for f in l:
  key=(f['LINEARID'],(f['FULLNAME'] or '').strip(),f['MTFCC'])
  if f.GetGeometryRef() is not None:geom[key].append(f.GetGeometryRef().Clone())
 for a in rows:
  assert 0<float(a['approx_clipped_length_m']) and math.isfinite(float(a['approx_clipped_length_m']))
  p=point(*tr.TransformPoint(float(a['wgs84_lon']),float(a['wgs84_lat']))[:2])
  key=(a['linearid'],a['source_name'],a['mtfcc']);assert key in geom,(k,key)
  dist=min(g.Distance(p) for g in geom[key]);cd=counties[k].Distance(p)
  assert 0<=dist<=1e-6,(k,key,dist)
  assert 0<=cd<=1e-6,(k,key,cd)
  maxdist=max(dist,maxdist);maxcounty=max(cd,maxcounty)
  if a['scope_type']!='outside_census_place':
   pd=places[a['scope_geoid']].Distance(p);assert 0<=pd<=1e-6,(k,key,pd);maxplace=max(pd,maxplace)
  g=group_keys[(a['normalized_name_or_route'],a['scope_key'])]
  assert len(g)==1,(a,g);gid=next(iter(g))
  assert (a['normalized_name_or_route'],key[0],gid) in linked
  observed[gid]+=1;count+=1
  if key[0] in i70[k]:corridor_sources.add(key[0]);corridor_groups.add(gid)
 print(k,len(rows),flush=True)
assert count==m['named_spatial_associations'] and groups==m['screened_candidate_groups_after_shared_source_union']
assert observed==group_rowcounts
v={'passed':True,'county_archives':len(bycounty),'every_association_checked':count,'candidate_groups_checked':groups,'maximum_source_distance_degrees':maxdist,'maximum_county_outside_degrees':maxcounty,'maximum_census_place_outside_degrees':maxplace,'i70_graph_source_ids_crossmatched':len(corridor_sources),'i70_graph_linked_candidate_groups':len(corridor_groups),'i70_graph_source_ids':len(set.union(*i70.values())),'limitations':'Reference-point and candidate linkage validation, not whole clipped line validation or independent survey. County-residual scopes do not assert municipal status, navigability, or verified route topology. I-70 IDs crossmatch existing bounded graph; groups can include geometry outside corridor. Candidate counts are not playable identities.'}
json.dump(v,open(r/'reference/validation.json','w'),indent=2);print(json.dumps(v,indent=2))
