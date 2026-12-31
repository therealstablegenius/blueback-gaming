"""Inventory Census county portions by congressional district. No game geometry imports."""
import collections, hashlib, json, sys, zipfile
from pathlib import Path
from osgeo import ogr, osr

ogr.UseExceptions()
archive = Path(sys.argv[1]).resolve()
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert 'cb_2025_us_county_within_cd119_500k.shp' in z.namelist()
ds = ogr.Open('/vsizip/' + str(archive))
layer = ds.GetLayer()
src = layer.GetSpatialRef()
assert src.GetAuthorityCode(None) == '4269'
out = osr.SpatialReference()
out.ImportFromEPSG(4326)
for crs in (src, out):
    crs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
transform = osr.CoordinateTransformation(src, out)
regions = collections.defaultdict(list)
jackson = []
seen = set()
for row in layer:
    key = row['GEOID']
    state = row['STATEFP']
    assert key == state + row['CD119FP'] + row['COUNTYFP'] and key not in seen
    seen.add(key)
    geometry = row.GetGeometryRef().Clone()
    assert geometry.GetGeometryName() in ('POLYGON', 'MULTIPOLYGON')
    assert not geometry.IsEmpty() and geometry.IsValid()
    assert geometry.Transform(transform) == 0 and geometry.IsValid()
    w,e,s,n = geometry.GetEnvelope()
    assert -180 <= w < e <= 180 and -90 <= s < n <= 90
    regions[state].append(key)
    if state == '29' and row['COUNTYFP'] == '095':
        jackson.append(key)
assert len(seen) == layer.GetFeatureCount() and jackson
with archive.open('rb') as stream:
    digest = hashlib.file_digest(stream,'sha256').hexdigest()
print(json.dumps(dict(
    version=1, sourceID=archive.stem, agency='U.S. Census Bureau',
    url='https://www2.census.gov/geo/tiger/GENZ2025/shp/'+archive.name,
    terms='https://www.census.gov/topics/research/research-transparency-public-access/open-data.html',
    use='Public statistical reference. Only coverage counts and identifiers distributed.',
    vintage='2025, 119th Congress, generalized 1:500,000', publishedIndexDate='2026-04-23',
    reviewDate='2026-12-26', sha256=digest, sourceCRS='EPSG:4269', checkCRS='EPSG:4326',
    coverage='US and included territories by state FIPS. No district assignment for addresses.',
    validatedCountyDistrictParts=len(seen), jacksonCountyMO=sorted(jackson),
    catalogOnly=True, runtimeIntegrated=0, gameplayVerified=0,
    byState={k:dict(parts=len(v),counties=len({i[-3:] for i in v})) for k,v in sorted(regions.items())}
), indent=2))
