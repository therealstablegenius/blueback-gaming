#!/usr/bin/python3
"""Independent source coverage, geometry bounds, primary sample and integrity gate."""
import csv,gzip,hashlib,json,math,re,sys
from collections import Counter,defaultdict
from pathlib import Path
from osgeo import ogr,osr
root=Path(__file__).resolve().parents[2]/'docs/street-atlas';out=Path(sys.argv[1]);cache=Path(sys.argv[2])
gate=json.loads((out/'gate.json').read_text())
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert sha(out/'geometry.geojsonl.gz')==gate['geometry_sha256'] and sha(out/'membership.csv')==gate['membership_sha256']
base={}
for v in (29,30):
 for f in (root/f'kc-metro-v{v}').glob('identities-*.csv'):
  for r in csv.DictReader(f.open()):assert r['street_key'] not in base;base[r['street_key']]=r
assert len(base)==gate['historical_identity_rows']==4235
mem={r['street_key']:r for r in csv.DictReader((out/'membership.csv').open())}
assert len(mem)==gate['recovered_historical_rows']==4235
assert len({r['canonical_street_key'] for r in mem.values()})==gate['canonical_identity_count']==4234
assert gate['known_alias_rows']==1
wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
grid=ogr.CreateGeometryFromWkt('POLYGON ((-94.784 38.82,-94.344 38.82,-94.344 39.4,-94.784 39.4,-94.784 38.82))')
places={};inc=None
for s in ('20','29'):
 p=cache/f'place-{s}.zip';assert sha(p)==next(r['sha256'] for r in gate['source_archives'] if r['id']=='place-'+s)
 d=ogr.Open('/vsizip/'+str(p.resolve()));l=d.GetLayer();src=l.GetSpatialRef().Clone();src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(src,wgs)
 for f in l:
  if f['LSAD'] not in ('25','43','47'):continue
  g=f.GetGeometryRef().Clone();g.Transform(tx)
  if not g.IsValid():g=g.MakeValid()
  if not g.Intersects(grid):continue
  g=g.Intersection(grid);inc=g.Clone() if inc is None else inc.Union(g)
  # 1e-7 degree numerical allowance for rounded coordinates.
  g=g.Buffer(-.0000498)
  if not g.IsEmpty():places[f['GEOID']]=g
uninc=grid.Difference(inc).Buffer(-.0000498);preps={k:p.CreatePreparedGeometry() for k,p in places.items()};unprep=uninc.CreatePreparedGeometry()
seen=defaultdict(set);unique=set();primary=set();parts=0;length=0.;maxoff=0.
with gzip.open(out/'geometry.geojsonl.gz','rt') as f:
 for line in f:
  o=json.loads(line);p=o['properties'];k=p['street_key'];r=base[k];key=p['county_fips']+':'+p['source_id']
  assert key in re.split(r'\s*\|\s*',r['all_source_ids']) and key not in seen[k] and key not in unique
  seen[k].add(key);unique.add(key)
  assert p['canonical_street_key']==gate['canonical_aliases'].get(k,k)==mem[k]['canonical_street_key']
  assert p['reference_only'] and not p['access_verified'] and p['game_spaces']==r['game_spaces'] and p['municipality']==r['municipality']
  geo=r.get('jurisdiction_id') or r['municipality_geoid'];assert p['jurisdiction_id']==geo
  prep=unprep if geo.startswith('uninc-') else preps[geo]
  ref=[float(r['longitude']),float(r['latitude'])]
  loc=ogr.CreateGeometryFromWkt(f'POINT ({ref[0]} {ref[1]})')
  geom=ogr.CreateGeometryFromJson(json.dumps(o['geometry']))
  assert geom.GetGeometryName()=='MULTILINESTRING' and geom.GetGeometryCount()>0
  assert prep.Contains(geom) or prep.Intersects(geom) and geom.Difference(uninc if geo.startswith('uninc-') else places[geo]).Length()<1e-8
  for ln in o['geometry']['coordinates']:
   assert len(set(map(tuple,ln)))>=2;parts+=1
   for x,y in ln:assert math.isfinite(x) and math.isfinite(y) and -94.784<=x<=-94.344 and 38.82<=y<=39.4
  if p['source_id']==r['source_id'] and p['source_url']==r['source_url']:
   offset=geom.Distance(loc)*111195
   assert offset<.02,(k,offset)
   primary.add(k);maxoff=max(maxoff,offset)
  length+=p['clipped_length_m']
assert len(primary)==len(base)==len(seen)
assert len(unique)==gate['unique_county_source_associations']==gate['unique_source_linearids']==6342 and parts==gate['line_parts']
assert all(seen[k]==set(re.split(r'\s*\|\s*',r['source_ids'])) and len(seen[k])==int(r['source_associations']) for k,r in mem.items())
assert abs(length/1000-gate['source_association_length_km'])<.00001
v=dict(passed=True,validated_historical_rows=len(primary),canonical_identities=len({mem[k]['canonical_street_key'] for k in primary}),known_alias_rows=1,county_source_associations=len(unique),line_parts=parts,source_association_length_km=round(length/1000,6),max_conservative_primary_offset_m=round(maxoff,6),jurisdiction_containment_checked=True,original_grid_checked=True,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
(out/'validation.json').write_text(json.dumps(v,indent=2)+'\n');print(v)
